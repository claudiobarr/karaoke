import { useEffect, useRef, useState } from 'react';
import { Mic, AlertCircle } from 'lucide-react';
import { PitchPoint, LeaderboardEntry } from '../types';
import { autoCorrelate, frequencyToMidi, midiToNoteName } from '../utils/pitchDetector';

interface PitchTrackerProps {
  isPlaying: boolean;
  currentTime: number;
  pitchGuide: PitchPoint[];
  onScoreUpdate: (accuracy: number) => void;
  competitor?: LeaderboardEntry | null;
  isCompetitorSinging?: boolean;
  onCompetitorScoreUpdate?: (accuracy: number) => void;
}

export default function PitchTracker({
  isPlaying,
  currentTime,
  pitchGuide,
  onScoreUpdate,
  competitor = null,
  isCompetitorSinging = false,
  onCompetitorScoreUpdate
}: PitchTrackerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [hasMic, setHasMic] = useState<boolean | null>(null);
  const [currentNoteName, setCurrentNoteName] = useState<string>('Aguardando...');
  const [pitchAccuracy, setPitchAccuracy] = useState<number>(0);
  const [isTapMode, setIsTapMode] = useState<boolean>(false);

  // Buffer for raw PCM audio data
  const dataBufferRef = useRef<Float32Array | null>(null);

  // Store user's historical pitch points to plot trails
  const userPitchTrail = useRef<{ time: number; pitch: number; match: boolean }[]>([]);

  // Store competitor's historical pitch points to plot trails
  const competitorPitchTrail = useRef<{ time: number; pitch: number; match: boolean }[]>([]);

  // Toggle fallback keyboard tap trigger
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isCompetitorSinging) return;
      if (e.code === 'Space' && isPlaying) {
        e.preventDefault();
        onScoreUpdate(100);
        setPitchAccuracy(100);
        setCurrentNoteName('Voz Perfeita!');
        // Trigger visual tap point
        const targetPoint = pitchGuide.find(p => Math.abs(p.time - currentTime) < 1);
        if (targetPoint) {
          userPitchTrail.current.push({
            time: currentTime,
            pitch: targetPoint.pitch,
            match: true
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentTime, pitchGuide]);

  // Request Mic on mount
  useEffect(() => {
    if (isCompetitorSinging) {
      setHasMic(false);
      setIsTapMode(false);
      return;
    }

    async function setupMicrophone() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        streamRef.current = stream;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        sourceRef.current = source;

        dataBufferRef.current = new Float32Array(analyser.fftSize);
        setHasMic(true);
        setIsTapMode(false);
      } catch (err) {
        console.warn("Could not get microphone input, enabling tap mode:", err);
        setHasMic(false);
        setIsTapMode(true);
      }
    }

    if (isPlaying) {
      setupMicrophone();
    }

    return () => {
      // Cleanup Audio
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, [isPlaying]);

  // Main game loop (calculates pitch accuracy and draws pitch canvas)
  useEffect(() => {
    if (!isPlaying) return;

    function renderLoop() {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;

      // Clear canvas with subtle grid lines
      ctx.fillStyle = '#111422';
      ctx.fillRect(0, 0, width, height);

      // Draw grid lines
      ctx.strokeStyle = 'rgba(255, 180, 168, 0.04)';
      ctx.lineWidth = 1;
      for (let i = 0; i < height; i += 30) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
      }

      // Time range to show in the canvas (e.g., 5 seconds of the song)
      const visibleTimeWindow = 5; // seconds
      const minTime = Math.max(0, currentTime - visibleTimeWindow / 2);
      const maxTime = minTime + visibleTimeWindow;

      // Pitch range to show (MIDI note 55 to 77)
      const minMidi = 55;
      const maxMidi = 77;

      const getX = (t: number) => ((t - minTime) / visibleTimeWindow) * width;
      const getY = (p: number) => height - ((p - minMidi) / (maxMidi - minMidi)) * height;

      // Draw Timeline Spot / Playhead bar
      ctx.strokeStyle = 'rgba(0, 227, 253, 0.2)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(getX(currentTime), 0);
      ctx.lineTo(getX(currentTime), height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw the Target Note Guides
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      
      const visibleGuidePoints = pitchGuide.filter(p => p.time >= minTime - 1 && p.time <= maxTime + 1);
      
      // Plot target notes as segments
      for (let i = 0; i < visibleGuidePoints.length - 1; i++) {
        const pt1 = visibleGuidePoints[i];
        const pt2 = visibleGuidePoints[i + 1];

        // If time difference between guides is small, connect them as a syllable note block
        if (pt2.time - pt1.time < 1.2 && pt1.pitch === pt2.pitch) {
          ctx.strokeStyle = 'rgba(230, 0, 0, 0.25)';
          ctx.beginPath();
          ctx.moveTo(getX(pt1.time), getY(pt1.pitch));
          ctx.lineTo(getX(pt2.time), getY(pt2.pitch));
          ctx.stroke();

          // Outer glowing edge
          ctx.strokeStyle = 'rgba(230, 0, 0, 0.08)';
          ctx.lineWidth = 20;
          ctx.beginPath();
          ctx.moveTo(getX(pt1.time), getY(pt1.pitch));
          ctx.lineTo(getX(pt2.time), getY(pt2.pitch));
          ctx.stroke();
          ctx.lineWidth = 12;
        }
      }

      // Calculate Pitch Detection if Mic is active and player is singing
      let detectedMidi = -1;
      if (!isCompetitorSinging && analyserRef.current && dataBufferRef.current && audioContextRef.current) {
        const analyser = analyserRef.current;
        const buffer = dataBufferRef.current;
        analyser.getFloatTimeDomainData(buffer);

        const freq = autoCorrelate(buffer, audioContextRef.current.sampleRate);
        if (freq !== -1) {
          detectedMidi = frequencyToMidi(freq);
          setCurrentNoteName(midiToNoteName(detectedMidi));

          // Find the active target note
          const targetPoint = pitchGuide.find(p => Math.abs(p.time - currentTime) < 0.2);
          
          let isMatch = false;
          let calculatedAccuracy = 0;

          if (targetPoint) {
            const diff = Math.abs(targetPoint.pitch - detectedMidi);
            if (diff <= 1.8) {
              isMatch = true;
              calculatedAccuracy = 100;
            } else if (diff <= 3.2) {
              isMatch = true;
              calculatedAccuracy = 75;
            } else if (diff <= 4.8) {
              isMatch = false;
              calculatedAccuracy = 50;
            } else {
              isMatch = false;
              calculatedAccuracy = 35;
            }
          }

          // Push into player pitch trail
          userPitchTrail.current.push({
            time: currentTime,
            pitch: detectedMidi,
            match: isMatch
          });

          // Limit trail size to keep rendering fast
          if (userPitchTrail.current.length > 300) {
            userPitchTrail.current.shift();
          }

          if (targetPoint) {
            setPitchAccuracy(calculatedAccuracy);
            onScoreUpdate(calculatedAccuracy);
          }
        } else {
          setPitchAccuracy(0);
        }
      }

      // Calculate Competitor Pitch (for Duel Mode or when Competitor is Singing)
      let compMidi = -1;
      const activeCompetitor = competitor || (isCompetitorSinging ? { username: 'AI Singer', tier: 'Grandmaster' } : null);

      if (activeCompetitor) {
        // Find the active target note
        const targetPoint = pitchGuide.find(p => Math.abs(p.time - currentTime) < 0.2);
        if (targetPoint) {
          // Calculate realistic error and vibrato based on their Tier
          const tier = (activeCompetitor.tier || "Bronze Tier").toLowerCase();
          let maxError = 1.8; // Bronze error margin in MIDI notes
          let vibratoAmp = 0.4;
          let vibratoFreq = 4; // Hz

          if (tier.includes("grandmaster") || tier.includes("desafiante") || tier.includes("challenger") || tier.includes("god")) {
            maxError = 0.25;
            vibratoAmp = 0.15;
            vibratoFreq = 6;
          } else if (tier.includes("platinum") || tier.includes("platina") || tier.includes("diamond") || tier.includes("diamante")) {
            maxError = 0.55;
            vibratoAmp = 0.22;
            vibratoFreq = 5.5;
          } else if (tier.includes("gold") || tier.includes("ouro")) {
            maxError = 0.95;
            vibratoAmp = 0.3;
            vibratoFreq = 5;
          } else if (tier.includes("silver") || tier.includes("prata")) {
            maxError = 1.35;
            vibratoAmp = 0.35;
            vibratoFreq = 4.5;
          }

          // Random walk offset per syllable segment
          const segmentId = Math.round(targetPoint.time * 2) + targetPoint.pitch;
          const sinSeed = Math.sin(segmentId) * 1000;
          const offsetSeed = sinSeed - Math.floor(sinSeed);
          const midiOffset = (offsetSeed * 2 - 1) * maxError;

          // Vibrato effect using sine wave over time
          const vibrato = Math.sin(currentTime * Math.PI * 2 * vibratoFreq) * vibratoAmp;

          compMidi = targetPoint.pitch + midiOffset + vibrato;
          const isCompMatch = Math.abs(targetPoint.pitch - compMidi) <= 1.5;

          competitorPitchTrail.current.push({
            time: currentTime,
            pitch: compMidi,
            match: isCompMatch
          });

          if (competitorPitchTrail.current.length > 300) {
            competitorPitchTrail.current.shift();
          }

          // If competitor is the singer, trigger score update
          if (isCompetitorSinging) {
            if (isCompMatch) {
              setPitchAccuracy(100);
              onScoreUpdate(100);
              setCurrentNoteName(midiToNoteName(Math.round(compMidi)) + " (AI)");
            } else {
              setPitchAccuracy(40);
              onScoreUpdate(10);
              setCurrentNoteName(midiToNoteName(Math.round(compMidi)) + " (AI)");
            }
          } else if (onCompetitorScoreUpdate) {
            onCompetitorScoreUpdate(isCompMatch ? 100 : 10);
          }
        } else {
          if (isCompetitorSinging) {
            setPitchAccuracy(0);
          } else if (onCompetitorScoreUpdate) {
            onCompetitorScoreUpdate(0);
          }
        }
      }

      // Draw Player Pitch Trail
      if (!isCompetitorSinging) {
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        
        const trail = userPitchTrail.current.filter(p => p.time >= minTime && p.time <= maxTime);
        for (let i = 0; i < trail.length; i++) {
          const p = trail[i];
          const px = getX(p.time);
          const py = getY(p.pitch);

          if (p.match) {
            // Glow effect for matching notes
            ctx.fillStyle = '#00e3fd';
            ctx.shadowColor = '#00e3fd';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            ctx.fillStyle = '#ff91a4';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
        ctx.shadowBlur = 0; // Reset shadow
      }

      // Draw Competitor Pitch Trail
      if (activeCompetitor) {
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        
        const compTrail = competitorPitchTrail.current.filter(p => p.time >= minTime && p.time <= maxTime);
        for (let i = 0; i < compTrail.length; i++) {
          const p = compTrail[i];
          const px = getX(p.time);
          const py = getY(p.pitch);

          if (p.match) {
            ctx.fillStyle = '#ff5c5c';
            ctx.shadowColor = '#ff5c5c';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            ctx.fillStyle = '#ffb4a8';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
        ctx.shadowBlur = 0; // Reset shadow
      }

      // Draw a target cursor on current playback
      const currentTarget = pitchGuide.find(p => Math.abs(p.time - currentTime) < 0.25);
      if (currentTarget) {
        const cx = getX(currentTime);
        const cy = getY(currentTarget.pitch);
        
        if (!isCompetitorSinging) {
          ctx.strokeStyle = '#00e3fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
          ctx.stroke();

          ctx.fillStyle = 'rgba(0, 227, 253, 0.4)';
          ctx.beginPath();
          ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Draw competitor target cursor in Duel Mode or when Competitor is Singing
        if (activeCompetitor) {
          const compCurrentPoint = competitorPitchTrail.current[competitorPitchTrail.current.length - 1];
          if (compCurrentPoint && Math.abs(compCurrentPoint.time - currentTime) < 0.25) {
            const ccy = getY(compCurrentPoint.pitch);
            ctx.strokeStyle = '#ff5c5c';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, ccy, 9, 0, 2 * Math.PI);
            ctx.stroke();

            ctx.fillStyle = 'rgba(255, 92, 92, 0.4)';
            ctx.beginPath();
            ctx.arc(cx, ccy, 4, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(renderLoop);
    }

    renderLoop();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, currentTime, pitchGuide]);

  return (
    <div className="w-full bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 rounded-2xl p-4 flex flex-col shadow-inner">
      {/* Pitch Tracker Info Header */}
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2">
          <Mic className={`w-4 h-4 ${hasMic ? 'text-[#00e3fd] animate-pulse' : 'text-[#e9bcb5]/40'}`} />
          <span className="text-xs font-bold text-[#dfe2f3] uppercase tracking-wider font-mono">
            {isTapMode ? 'MODO RÍTMICO ATIVADO' : 'SISTEMA DE AFINAÇÃO'}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono">
          <div className="text-right">
            <span className="text-[10px] text-[#e9bcb5]/40 block leading-none">NOTA ATUAL</span>
            <span className="text-sm font-bold text-[#00e3fd]">{currentNoteName}</span>
          </div>
          <div className="w-px h-6 bg-[#ffb4a8]/10"></div>
          <div className="text-right">
            <span className="text-[10px] text-[#e9bcb5]/40 block leading-none">ACCURACY</span>
            <span className="text-sm font-bold text-white">{pitchAccuracy}%</span>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full h-44 rounded-xl overflow-hidden border border-[#ffb4a8]/5">
        <canvas 
          ref={canvasRef} 
          width={650} 
          height={176} 
          className="w-full h-full object-cover"
        />

        {/* Fallback info when tap mode is on */}
        {isTapMode && (
          <div className="absolute inset-0 bg-[#111422]/90 flex flex-col items-center justify-center p-4 text-center">
            <AlertCircle className="w-8 h-8 text-[#00e3fd] mb-2 animate-bounce" />
            <h4 className="font-bold text-sm text-[#00e3fd] uppercase tracking-wider">Modo Rítmico Ativado!</h4>
            <p className="text-xs text-[#e9bcb5] max-w-sm mt-1 leading-relaxed">
              Pressione a <span className="bg-[#00e3fd] text-[#111422] px-1.5 py-0.5 rounded font-black">BARRA DE ESPAÇO</span> em sincronia com as notas que surgem no gráfico para cantar!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

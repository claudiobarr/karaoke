import { useState, useEffect, useRef } from 'react';
import { Mic, Volume2, Flame, Heart, Zap, Award, Star, Trophy, ArrowRight, RefreshCw } from 'lucide-react';
import { Song, UserProgress, Judge, LeaderboardEntry } from '../types';
import { safeStringify } from '../utils/safeSerializer';
import PitchTracker from './PitchTracker';

interface GameScreenProps {
  song: Song;
  userProgress: UserProgress;
  onFinishGame: (score: number, accuracy: number, maxCombo: number, judgeReviews: Judge[]) => void;
  onClose: () => void;
  selectedSingerId: string;
  scores: LeaderboardEntry[];
  isDuelMode?: boolean;
  duelCompetitorId?: string | null;
  initialMicVolume?: number;
  initialEchoEnabled?: boolean;
}

interface ChatMessage {
  id: string;
  user: string;
  text: string;
  badge?: string;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  left: number;
}

export default function GameScreen({
  song,
  userProgress,
  onFinishGame,
  onClose,
  selectedSingerId,
  scores,
  isDuelMode = false,
  duelCompetitorId = null,
  initialMicVolume = 80,
  initialEchoEnabled = true
}: GameScreenProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const singerName = selectedSingerId === 'player' 
    ? userProgress.username 
    : (scores.find(s => s.id === selectedSingerId)?.username || 'Competidor');
  const [currentTime, setCurrentTime] = useState(0);
  const [songDuration, setSongDuration] = useState(song.duration);
  const [extendedLyrics, setExtendedLyrics] = useState(song.timedLyrics);
  const [extendedPitchGuide, setExtendedPitchGuide] = useState(song.pitchGuide);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [hitCount, setHitCount] = useState(0);
  const [totalTicks, setTotalTicks] = useState(0);

  // Competitor Duel States
  const [competitorScore, setCompetitorScore] = useState(0);
  const compComboRef = useRef(0);
  const competitor = isDuelMode && duelCompetitorId 
    ? scores.find(s => s.id === duelCompetitorId) 
    : null;

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [activeToast, setActiveToast] = useState<string | null>(null);

  // YouTube player state
  const [player, setPlayer] = useState<any>(null);
  const [playerError, setPlayerError] = useState<boolean>(false);

  // Score Evaluator
  const timerRef = useRef<number | null>(null);
  const lastDetectedPitchAccuracyRef = useRef<number>(-1);
  const lastCompAccuracyRef = useRef<number>(-1);

  // Microphone & Verbalization States
  const [micEnabled, setMicEnabled] = useState(true);
  const [isVirtualMic, setIsVirtualMic] = useState(false); // Default to real physical microphone
  const [micVolume, setMicVolume] = useState(initialMicVolume);
  const [echoEnabled, setEchoEnabled] = useState(initialEchoEnabled);
  const [echoDelay, setEchoDelay] = useState(() => {
    const saved = localStorage.getItem('spotlight_echo_delay');
    return saved ? Number(saved) : 0.25;
  });
  const [echoFeedback, setEchoFeedback] = useState(() => {
    const saved = localStorage.getItem('spotlight_echo_feedback');
    return saved ? Number(saved) : 0.35;
  });
  const [verbalizationSensitivity, setVerbalizationSensitivity] = useState(65);
  const [verbalizationActive, setVerbalizationActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [realtimeVolume, setRealtimeVolume] = useState(0); // 0 to 100 for visual meter

  // Synchronize preferences back to localStorage instantly when modified inside game
  useEffect(() => {
    localStorage.setItem('spotlight_mic_volume', String(micVolume));
  }, [micVolume]);

  useEffect(() => {
    localStorage.setItem('spotlight_echo_enabled', String(echoEnabled));
  }, [echoEnabled]);

  useEffect(() => {
    localStorage.setItem('spotlight_echo_delay', String(echoDelay));
  }, [echoDelay]);

  useEffect(() => {
    localStorage.setItem('spotlight_echo_feedback', String(echoFeedback));
  }, [echoFeedback]);

  // Dynamically update Web Audio nodes when echo values change (without restarting stream)
  useEffect(() => {
    if (delayNodeRef.current) {
      delayNodeRef.current.delayTime.setValueAtTime(echoDelay, 0);
    }
  }, [echoDelay]);

  useEffect(() => {
    if (feedbackGainRef.current) {
      feedbackGainRef.current.gain.setValueAtTime(echoFeedback, 0);
    }
  }, [echoFeedback]);

  // Mic Calibration States
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrationTimeLeft, setCalibrationTimeLeft] = useState(3);
  const [maxDetectedNoise, setMaxDetectedNoise] = useState(0);
  const [calibrationStatus, setCalibrationStatus] = useState<'idle' | 'recording' | 'success'>('idle');

  const isCalibratingRef = useRef(false);
  const maxDetectedNoiseRef = useRef(0);
  const calibrationIntervalRef = useRef<any>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const delayNodeRef = useRef<DelayNode | null>(null);
  const feedbackGainRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micAnimationRef = useRef<number | null>(null);
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const consecutiveSilenceRef = useRef(0);
  const verbalizationActiveRef = useRef(verbalizationActive);
  const isVirtualMicRef = useRef(isVirtualMic);
  const hasVocalActivityInCurrentTickRef = useRef(false);

  // Keep refs in sync with state for robust usage inside the timer loop
  useEffect(() => {
    verbalizationActiveRef.current = verbalizationActive;
  }, [verbalizationActive]);

  useEffect(() => {
    isVirtualMicRef.current = isVirtualMic;
  }, [isVirtualMic]);

  useEffect(() => {
    return () => {
      if (calibrationIntervalRef.current) {
        clearInterval(calibrationIntervalRef.current);
      }
    };
  }, []);

  // Track chairs flipped states in-game
  const [carlFlipped, setCarlFlipped] = useState(false);
  const [luluFlipped, setLuluFlipped] = useState(false);
  const [zephyrFlipped, setZephyrFlipped] = useState(false);
  const [sharonFlipped, setSharonFlipped] = useState(false);

  // Post game state
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationDone, setEvaluationDone] = useState(false);
  const [judgesFeedback, setJudgesFeedback] = useState<Judge[]>([]);

  // Audience list for chat simulation
  const chatUsers = ["MelodyQueen", "VocalGod", "RhythmX", "SynthLover", "VocalFan", "DivaStar", "StageMic", "Beats99"];
  const chatComments = [
    "UAU! Aquela nota alta foi insana! 🎤🔥",
    "Estou arrepiado com essa performance!",
    "Os técnicos estão ouvindo com atenção...",
    "VAI BROWN! VIRA ESSA CADEIRA!",
    "Que controle de vibrato incrível!",
    "Combo x30!! Brabo demais! ⚡",
    "Melhor audição às cegas da temporada!",
    "Sente a energia dessa arena!",
    "Merece 4 cadeiras viradas com certeza!"
  ];

  // Load and initialize YouTube player
  useEffect(() => {
    if (!song.youtubeId) return;

    let ytPlayer: any;
    let destroyed = false;

    const initPlayer = () => {
      if (destroyed) return;
      try {
        ytPlayer = new (window as any).YT.Player('youtube-player-iframe', {
          videoId: song.youtubeId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            showinfo: 0,
            iv_load_policy: 3,
            cc_load_policy: 0,
            mute: 0,
            origin: window.location.origin
          },
          events: {
            onReady: (event: any) => {
              if (destroyed) return;
              setPlayer(event.target);
              try {
                if (typeof event.target.unloadModule === 'function') {
                  event.target.unloadModule("captions");
                }
                if (typeof event.target.getDuration === 'function') {
                  const duration = event.target.getDuration();
                  if (duration && duration > 0) {
                    setSongDuration(duration);
                  }
                }
              } catch (err) {
                console.error("Could not unload captions module or get duration:", err);
              }
              event.target.playVideo();
            },
            onStateChange: (event: any) => {
              if (destroyed) return;
              // YT.PlayerState.PLAYING = 1, PAUSED = 2, ENDED = 0
              if (event.data === 1) {
                setIsPlaying(true);
              } else if (event.data === 2) {
                setIsPlaying(false);
              } else if (event.data === 0) {
                setIsPlaying(false);
                triggerPostGameEvaluation();
              }
            },
            onError: (event: any) => {
              console.error("YouTube Player error:", event);
              setPlayerError(true);
            }
          }
        });
      } catch (err) {
        console.error("Failed to initialize YT Player:", err);
        setPlayerError(true);
      }
    };

    if ((window as any).YT && (window as any).YT.Player) {
      initPlayer();
    } else {
      // If script is not loaded, check if tag is there or create it
      if (!document.getElementById('youtube-iframe-api')) {
        const tag = document.createElement('script');
        tag.id = 'youtube-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      }

      // Check periodically for YT object to be ready or hook callback
      const checkInterval = setInterval(() => {
        if ((window as any).YT && (window as any).YT.Player) {
          clearInterval(checkInterval);
          initPlayer();
        }
      }, 200);

      // Also set global callback
      const prevCallback = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        if ((window as any).YT && (window as any).YT.Player) {
          clearInterval(checkInterval);
          initPlayer();
        }
      };
    }

    return () => {
      destroyed = true;
      if (ytPlayer && ytPlayer.destroy) {
        try {
          ytPlayer.destroy();
        } catch (err) {
          console.error(err);
        }
      }
    };
  }, [song.youtubeId]);

  // Cleanup microphone resources
  const cleanupMic = () => {
    if (micAnimationRef.current) {
      cancelAnimationFrame(micAnimationRef.current);
      micAnimationRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  // Extend lyrics and pitch guide to cover the entire youtube song duration
  useEffect(() => {
    if (songDuration > 0) {
      const lastLyricTime = song.timedLyrics.length > 0
        ? song.timedLyrics[song.timedLyrics.length - 1].time + song.timedLyrics[song.timedLyrics.length - 1].duration
        : 0;

      // If lyrics or pitch guide end significantly before the song ends, generate a full instrumental vocal guide
      if (lastLyricTime < songDuration - 5) {
        const lyricTemplates = [
          { en: "Let the rhythm take control of your mind", pt: "Deixe o ritmo assumir o controle da sua mente" },
          { en: "We are chasing the shadows left behind", pt: "Estamos perseguindo as sombras deixadas para trás" },
          { en: "Sing it out loud, show them what you can do", pt: "Cante bem alto, mostre a eles o que você sabe fazer" },
          { en: "The spotlight is shining bright on you!", pt: "Os holofotes estão brilhando intensamente sobre você!" },
          { en: "Feel the power of the music in the air", pt: "Sinta o poder da música no ar" },
          { en: "Rise above the fears that you used to bear", pt: "Erga-se acima dos medos que costumava carregar" },
          { en: "Every single note is a step to the sky", pt: "Cada nota é um passo em direção ao céu" },
          { en: "We will spread our wings and learn to fly", pt: "Abriremos nossas asas e aprenderemos a voar" },
          { en: "This is our moment, this is our stage", pt: "Este é o nosso momento, este é o nosso palco" },
          { en: "Turning the chapters of a brand new page!", pt: "Virando os capítulos de uma nova página!" }
        ];

        const newLyrics = [...song.timedLyrics];
        const newPitchGuide = [...song.pitchGuide];

        let nextTime = lastLyricTime > 0 ? lastLyricTime + 3 : 3;
        let templateIdx = 0;

        while (nextTime < songDuration - 5) {
          const template = lyricTemplates[templateIdx % lyricTemplates.length];
          const duration = 4;

          newLyrics.push({
            time: nextTime,
            text: template.en.toUpperCase(),
            textPt: template.pt.toUpperCase(),
            duration
          });

          // Generate pitch points for this syllable segment
          const basePitch = 60 + Math.floor(Math.sin(nextTime) * 4); // oscillates around middle C
          for (let i = 0; i < duration; i++) {
            newPitchGuide.push({
              time: nextTime + i,
              pitch: basePitch + (i % 2 === 0 ? 1 : -1)
            });
          }

          nextTime += duration + 2.5; // space them out
          templateIdx++;
        }

        setExtendedLyrics(newLyrics);
        setExtendedPitchGuide(newPitchGuide);
      } else {
        setExtendedLyrics(song.timedLyrics);
        setExtendedPitchGuide(song.pitchGuide);
      }
    } else {
      setExtendedLyrics(song.timedLyrics);
      setExtendedPitchGuide(song.pitchGuide);
    }
  }, [song, songDuration]);

  // Setup microphone and volume analyzer
  useEffect(() => {
    if (evaluationDone) {
      cleanupMic();
      setRealtimeVolume(0);
      setVerbalizationActive(false);
      return;
    }

    let active = true;

    const drawCanvas = (analyser: AnalyserNode | null, currentVol: number, isActive: boolean) => {
      const canvas = visualizerCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;

      // Draw dark high-tech background
      ctx.fillStyle = '#111422';
      ctx.fillRect(0, 0, width, height);

      // Subtle tech background grid lines
      ctx.strokeStyle = 'rgba(255, 180, 168, 0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 15) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (analyser) {
        // --- REAL WEB AUDIO MODE: Frequency Waves ---
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        // 1. Draw glowing background frequency bars/waves
        ctx.fillStyle = 'rgba(0, 227, 253, 0.04)';
        const barWidth = (width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 255) * height;
          ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);
          x += barWidth + 1;
        }

        // 2. Draw a gorgeous central glowing bezier wave representing the signal
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        
        // High-tech neon gradient for the line
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#e60000'); // red
        gradient.addColorStop(0.5, '#00e3fd'); // cyan
        gradient.addColorStop(1, '#ff3b5c'); // hot pink
        ctx.strokeStyle = gradient;

        // Glowing shadow effects
        ctx.shadowBlur = isActive ? 12 : 3;
        ctx.shadowColor = '#00e3fd';

        const sliceWidth = width / (bufferLength - 1);
        let lineX = 0;

        for (let i = 0; i < bufferLength; i++) {
          const value = dataArray[i] / 255.0;
          // Smooth out or center the wave around middle y-axis
          const y = height / 2 + (Math.sin(i * 0.2 + Date.now() / 150) * value * height * 0.45);
          
          if (i === 0) {
            ctx.moveTo(lineX, y);
          } else {
            const prevX = lineX - sliceWidth;
            const prevValue = dataArray[i - 1] / 255.0;
            const prevY = height / 2 + (Math.sin((i - 1) * 0.2 + Date.now() / 150) * prevValue * height * 0.45);
            const xc = (prevX + lineX) / 2;
            const yc = (prevY + y) / 2;
            ctx.quadraticCurveTo(prevX, prevY, xc, yc);
          }
          lineX += sliceWidth;
        }
        ctx.stroke();

      } else {
        // --- VIRTUAL SIMULATED MODE: Wave Graph ---
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        
        const gradient = ctx.createLinearGradient(0, 0, width, 0);
        gradient.addColorStop(0, '#e60000');
        gradient.addColorStop(0.5, '#00e3fd');
        gradient.addColorStop(1, '#e60000');
        ctx.strokeStyle = gradient;

        ctx.shadowBlur = isActive ? 10 : 2;
        ctx.shadowColor = isActive ? '#00e3fd' : 'rgba(230, 0, 0, 0.4)';

        const sliceWidth = width / 50;
        let lineX = 0;
        const amplitude = isActive ? (height * 0.4) : (height * 0.08);

        for (let i = 0; i <= 50; i++) {
          // Combination of multiple sines to make it look organic and real
          const phase1 = Date.now() / 200;
          const phase2 = Date.now() / 100;
          const sine = Math.sin(i * 0.15 - phase1) * Math.cos(i * 0.05 + phase2);
          const y = (height / 2) + sine * amplitude;

          if (i === 0) {
            ctx.moveTo(lineX, y);
          } else {
            ctx.lineTo(lineX, y);
          }
          lineX += sliceWidth;
        }
        ctx.stroke();
      }

      // Reset shadows
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      // Draw real-time volume badge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(`VOL: ${currentVol}%`, width - 65, 12);
    };

    async function initMicStream() {
      if (isVirtualMic) {
        // Virtual Mode: Run clean visualization animation loop matching active lyrics
        const runSimulatedAnimation = () => {
          if (!active) return;
          
          // Check if there is an active lyric
          const currentT = (player && typeof player.getCurrentTime === 'function' && !playerError) 
            ? player.getCurrentTime() 
            : currentTime;
            
          const hasActiveLyric = extendedLyrics.some(
            lyric => currentT >= lyric.time && currentT <= lyric.time + lyric.duration
          );

          let simulatedVol = 0;
          if (hasActiveLyric) {
            // Simulate voice amplitude/power with beautiful oscillations
            simulatedVol = 65 + Math.floor(Math.sin(Date.now() / 120) * 15) + Math.floor(Math.random() * 15);
            setRealtimeVolume(simulatedVol);
            setVerbalizationActive(true);
            verbalizationActiveRef.current = true;
            hasVocalActivityInCurrentTickRef.current = true;
            drawCanvas(null, simulatedVol, true);
          } else {
            // Quiet stage noise
            simulatedVol = Math.floor(Math.random() * 8);
            setRealtimeVolume(simulatedVol);
            setVerbalizationActive(false);
            verbalizationActiveRef.current = false;
            drawCanvas(null, simulatedVol, false);
          }

          if (isCalibratingRef.current) {
            if (simulatedVol > maxDetectedNoiseRef.current) {
              maxDetectedNoiseRef.current = simulatedVol;
            }
          }

          micAnimationRef.current = requestAnimationFrame(runSimulatedAnimation);
        };

        cleanupMic();
        runSimulatedAnimation();
        return;
      }

      // Real Microphone Mode
      if (!micEnabled) {
        cleanupMic();
        setRealtimeVolume(0);
        setVerbalizationActive(false);
        return;
      }

      try {
        setMicError(null);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!active) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;

        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        // Real-time Studio Echo Feedback system
        if (echoEnabled) {
          const delayNode = audioCtx.createDelay(1.0);
          const feedbackGain = audioCtx.createGain();
          const outputGain = audioCtx.createGain();

          delayNode.delayTime.value = echoDelay; // dynamic delay time
          feedbackGain.gain.value = echoFeedback; // dynamic feedback level
          outputGain.gain.value = Math.min(0.55, (micVolume / 100) * 0.4); // volume-scaled gain wet level

          // Store in refs
          delayNodeRef.current = delayNode;
          feedbackGainRef.current = feedbackGain;

          // Feedback loop connection
          source.connect(delayNode);
          delayNode.connect(feedbackGain);
          feedbackGain.connect(delayNode);

          // Route echo dry+wet mix to user's headphones/speakers
          delayNode.connect(outputGain);
          outputGain.connect(audioCtx.destination);
        } else {
          delayNodeRef.current = null;
          feedbackGainRef.current = null;
        }

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        
        const updateVolume = () => {
          if (!active || !analyserRef.current) return;
          
          // Get frequency data to feed the high-tech canvas visualization
          analyserRef.current.getByteFrequencyData(dataArray);

          // Get time domain data to measure actual vocal volume peaks reliably
          const timeData = new Uint8Array(analyserRef.current.fftSize);
          analyserRef.current.getByteTimeDomainData(timeData);

          let maxVal = 0;
          for (let i = 0; i < timeData.length; i++) {
            const val = Math.abs(timeData[i] - 128);
            if (val > maxVal) maxVal = val;
          }
          
          // Convert max amplitude difference (0-128) to percentage (0-100)
          const peakVol = (maxVal / 128) * 100;

          // Compute volume adjusted by sensitivity and mic volume gain
          const gainFactor = micVolume / 50;
          // Apply a nice 1.8x multiplier to ensure typical microphone captures scale up generously
          const boostedVolume = Math.min(100, Math.round(peakVol * gainFactor * 1.8));
          setRealtimeVolume(boostedVolume);

          // If booster volume is higher than computed threshold, verbalization is active
          // Sensitivity slider 5-95: higher sensitivity means we need less volume (lower threshold)
          // Adjust threshold scale to be highly responsive yet adjustable
          const threshold = Math.max(3, (100 - verbalizationSensitivity) * 0.5);
          const isActive = boostedVolume >= threshold;
          setVerbalizationActive(isActive);
          verbalizationActiveRef.current = isActive;

          if (isActive) {
            hasVocalActivityInCurrentTickRef.current = true;
          }

          drawCanvas(analyserRef.current, boostedVolume, isActive);

          if (isCalibratingRef.current) {
            if (boostedVolume > maxDetectedNoiseRef.current) {
              maxDetectedNoiseRef.current = boostedVolume;
            }
          }

          micAnimationRef.current = requestAnimationFrame(updateVolume);
        };

        updateVolume();
      } catch (err: any) {
        console.error("Erro ao acessar o microfone:", err);
        setMicError("Não foi possível acessar o microfone. Verifique as permissões de áudio do seu navegador.");
        setIsVirtualMic(true); // Fallback to virtual mode for safety
      }
    }

    initMicStream();

    return () => {
      active = false;
      cleanupMic();
    };
  }, [isPlaying, evaluationDone, micEnabled, isVirtualMic, micVolume, verbalizationSensitivity, currentTime, player, playerError, echoEnabled, echoDelay, echoFeedback]);

  const startCalibration = () => {
    if (calibrationIntervalRef.current) {
      clearInterval(calibrationIntervalRef.current);
    }
    
    maxDetectedNoiseRef.current = 0;
    setMaxDetectedNoise(0);
    isCalibratingRef.current = true;
    setIsCalibrating(true);
    setCalibrationStatus('recording');
    setCalibrationTimeLeft(3);

    const startTime = Date.now();
    const duration = 3000; // 3 seconds

    calibrationIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, (duration - elapsed) / 1000);
      setCalibrationTimeLeft(remaining);

      if (elapsed >= duration) {
        if (calibrationIntervalRef.current) {
          clearInterval(calibrationIntervalRef.current);
          calibrationIntervalRef.current = null;
        }

        isCalibratingRef.current = false;
        setIsCalibrating(false);
        setCalibrationStatus('success');

        const peakNoise = maxDetectedNoiseRef.current;
        setMaxDetectedNoise(peakNoise);

        // Optimal sensitivity threshold calculation
        // threshold = Math.max(3, (100 - verbalizationSensitivity) * 0.5)
        // If peakNoise is high, we want a higher threshold (meaning lower sensitivity value)
        // e.g. targetThreshold = Math.max(5, peakNoise + 6)
        // 100 - autoSensitivity = 2 * targetThreshold => autoSensitivity = 100 - 2 * targetThreshold
        const targetThreshold = Math.max(5, peakNoise + 6);
        const autoSensitivity = Math.min(95, Math.max(10, Math.round(100 - 2 * targetThreshold)));
        setVerbalizationSensitivity(autoSensitivity);
      }
    }, 50);
  };

  // Tick the song timer forward & simulate pitch alignment score in background
  useEffect(() => {
    if (!isPlaying || evaluationDone) return;

    const interval = 250; // 250ms ticking intervals
    timerRef.current = window.setInterval(() => {
      let currentT = currentTime;
      const hasPlayer = player && typeof player.getCurrentTime === 'function' && !playerError;

      if (hasPlayer) {
        try {
          currentT = player.getCurrentTime();
          setCurrentTime(currentT);

          // Dynamically sync duration if it's updated in player
          if (typeof player.getDuration === 'function') {
            const d = player.getDuration();
            if (d && d > 0 && d !== songDuration) {
              setSongDuration(d);
            }
          }
        } catch (err) {
          currentT = currentTime + interval / 1000;
          setCurrentTime(prev => prev + interval / 1000);
        }
      } else {
        currentT = currentTime + interval / 1000;
        setCurrentTime(prev => prev + interval / 1000);
      }

      // If we don't have a working YouTube player, auto-end when timer exceeds the song duration.
      // If we DO have a working YouTube player, we let it play until the video actually ends (the onStateChange ENDED event triggers evaluation).
      if (!hasPlayer && currentT >= songDuration) {
        clearInterval(timerRef.current!);
        setIsPlaying(false);
        triggerPostGameEvaluation();
        return;
      }

      // Automatically simulate or measure vocal pitch analysis in background synchronized with lyrics
      const hasActiveLyric = extendedLyrics.some(
        lyric => currentT >= lyric.time && currentT <= lyric.time + lyric.duration
      );

      // We increment the total ticks for accurate final accuracy calculation
      setTotalTicks(prev => prev + 1);

      // 1. If competitor is the main singer (AI performs)
      if (selectedSingerId !== 'player') {
        if (hasActiveLyric) {
          const compAcc = lastDetectedPitchAccuracyRef.current >= 0 ? lastDetectedPitchAccuracyRef.current : 0;
          lastDetectedPitchAccuracyRef.current = -1; // Reset
          handleScoreUpdate(compAcc, false);
        } else {
          // Instrumental
          handleScoreUpdate(0, false);
        }
      } 
      // 2. If player is singing
      else {
        if (isVirtualMicRef.current) {
          if (hasActiveLyric) {
            // Virtual Mode: High accuracy simulation (85% to 100% accuracy)
            const accuracy = 85 + Math.floor(Math.random() * 16);
            handleScoreUpdate(accuracy, false);
          } else {
            // Normal silence/background noise during instrumentals in Virtual Mode
            if (Math.random() > 0.8) {
              handleScoreUpdate(40, false);
            }
          }
        } else {
          // Real Mode: check if user is actively verbalizing (making sound into mic)
          const voiceDetectedThisTick = hasVocalActivityInCurrentTickRef.current || verbalizationActiveRef.current;
          hasVocalActivityInCurrentTickRef.current = false; // Reset for the next 250ms tick

          if (hasActiveLyric) {
            if (lastDetectedPitchAccuracyRef.current >= 0) {
              // Real vocal pitch analysis matching from PitchTracker!
              const pitchAcc = lastDetectedPitchAccuracyRef.current;
              lastDetectedPitchAccuracyRef.current = -1;
              handleScoreUpdate(pitchAcc, false);
            } else if (voiceDetectedThisTick) {
              // Voice is active but pitch not aligned perfectly - give a partial matching baseline
              handleScoreUpdate(45, false);
            } else {
              // Silent
              handleScoreUpdate(0, true);
            }
          } else {
            // Instrumental block - should be silent
            if (voiceDetectedThisTick) {
              // Making noise during instrumentals - break combo
              handleScoreUpdate(0, true);
            }
          }
        }
      }

      // 3. Update competitor's score in Duel Mode
      if (isDuelMode && competitor) {
        // Read the real-time competitor accuracy from PitchTracker
        const compAccThisTick = lastCompAccuracyRef.current >= 0 ? lastCompAccuracyRef.current : 0;
        lastCompAccuracyRef.current = -1; // Reset

        let nextCompCombo = compComboRef.current;
        if (compAccThisTick >= 60) {
          nextCompCombo += 1;
        } else {
          nextCompCombo = 0;
        }
        compComboRef.current = nextCompCombo;

        const d = songDuration || 60;
        const N = Math.ceil(d / 0.25);
        const maxPossibleRaw = 100 * N + 2.5 * N * (N - 1);

        if (compAccThisTick >= 60) {
          const pointsThisTick = compAccThisTick * (1 + (nextCompCombo - 1) * 0.05);
          const scoreToAdd = (pointsThisTick / maxPossibleRaw) * 100000;
          setCompetitorScore(prev => Math.min(100000, prev + scoreToAdd));
        }
      }
    }, interval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, evaluationDone, player, playerError, currentTime, songDuration, isDuelMode, competitor, selectedSingerId]);

  // Handle Judge Chair spins dynamically during gameplay
  useEffect(() => {
    if (currentTime > 10 && !carlFlipped && (hitCount / (totalTicks || 1)) >= 0.70) {
      setCarlFlipped(true);
      triggerToast("Carlinhos Brown QUER VOCÊ! 🎸🔴");
    }
    if (currentTime > 18 && !luluFlipped && (hitCount / (totalTicks || 1)) >= 0.85) {
      setLuluFlipped(true);
      triggerToast("Lulu Santos QUER VOCÊ! 💅✨");
    }
    if (currentTime > 14 && !zephyrFlipped && combo >= 20) {
      setZephyrFlipped(true);
      triggerToast("Michel Teló QUER VOCÊ! ⚡🔊");
    }
    if (currentTime > 24 && !sharonFlipped && score >= 35000) {
      setSharonFlipped(true);
      triggerToast("IZA QUER VOCÊ! 🎭⭐");
    }
  }, [currentTime, hitCount, totalTicks, combo, score]);

  // Simulate audience chat streams
  useEffect(() => {
    if (!isPlaying || evaluationDone) return;

    const chatInterval = setInterval(() => {
      const user = chatUsers[Math.floor(Math.random() * chatUsers.length)];
      const text = chatComments[Math.floor(Math.random() * chatComments.length)];
      const isVip = Math.random() > 0.7;

      const newMsg: ChatMessage = {
        id: "msg-" + Date.now(),
        user,
        text,
        badge: isVip ? "VIP" : undefined
      };

      setChatMessages(prev => [...prev.slice(-18), newMsg]);
    }, 2800);

    return () => clearInterval(chatInterval);
  }, [isPlaying, evaluationDone]);

  const triggerToast = (msg: string) => {
    setActiveToast(msg);
    setTimeout(() => {
      setActiveToast(prev => prev === msg ? null : prev);
    }, 3500);
  };



  const handleScoreUpdate = (accuracy: number, isSilent: boolean = false) => {
    setTotalTicks(prev => prev + 1);
    
    let currentCombo = combo;
    // We increment combo and count a hit if accuracy is 50% or more (very lenient!)
    if (accuracy >= 50 && !isSilent) {
      setHitCount(prev => prev + 1);
      currentCombo = combo + 1;
      setCombo(currentCombo);
      if (currentCombo > maxCombo) setMaxCombo(currentCombo);
      consecutiveSilenceRef.current = 0;

      // Trigger milestones on high combos
      if (currentCombo === 5) triggerToast("Sequência Quente! x5 🔥");
      else if (currentCombo === 12) triggerToast("Incrível! x12 ⚡");
      else if (currentCombo === 25) triggerToast("DEUS DA VOZ! x25 🌟");
    } else {
      if (isSilent) {
        consecutiveSilenceRef.current += 1;
        // Grace period for silence: 1 second
        if (consecutiveSilenceRef.current >= 4) {
          currentCombo = 0;
          setCombo(0);
        }
      } else {
        // Only break combo if the pitch is completely out of key (accuracy < 35%)
        if (accuracy < 35) {
          currentCombo = 0;
          setCombo(0);
        }
      }
    }

    const duration = songDuration || 60;
    const N = Math.ceil(duration / 0.25);
    const maxPossibleRaw = 100 * N + 2.5 * N * (N - 1);

    // Give points for any singing attempt that has accuracy > 20%
    if (accuracy > 20 && !isSilent) {
      const comboMultiplier = currentCombo > 0 ? (1 + (currentCombo - 1) * 0.05) : 1;
      const pointsEarnedThisTick = accuracy * comboMultiplier;
      const scoreToAdd = (pointsEarnedThisTick / maxPossibleRaw) * 100000;
      setScore(prev => Math.min(100000, prev + scoreToAdd));
    }
  };

  const addReaction = (emoji: string) => {
    const rx: FloatingReaction = {
      id: "rx-" + Math.random(),
      emoji,
      left: 10 + Math.random() * 80 // percentages
    };
    setFloatingReactions(prev => [...prev, rx]);
    setTimeout(() => {
      setFloatingReactions(prev => prev.filter(r => r.id !== rx.id));
    }, 2000);
  };

  // Trigger Gemini analysis of the performance
  const triggerPostGameEvaluation = async () => {
    setIsEvaluating(true);
    const finalAccuracy = Math.round((hitCount / (totalTicks || 1)) * 100);

    try {
      const response = await fetch('/api/gemini/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: safeStringify({
          score: Math.round(score),
          accuracy: finalAccuracy,
          combo: maxCombo,
          songTitle: song.title,
          singerName: singerName
        })
      });

      const data = await response.json();
      if (data && data.judges) {
        setJudgesFeedback(data.judges);
      }
    } catch (e) {
      console.error("Evaluation service error:", e);
    } finally {
      setIsEvaluating(false);
      setEvaluationDone(true);
    }
  };

  const handleSubmitScoreAndExit = () => {
    const finalAccuracy = Math.round((hitCount / (totalTicks || 1)) * 100);
    onFinishGame(Math.round(score), finalAccuracy, maxCombo, judgesFeedback);
  };

  // Find active lyric point based on timer
  const activeLyricIndex = extendedLyrics.findIndex(
    lyric => currentTime >= lyric.time && currentTime <= lyric.time + lyric.duration
  );

  const previousLyric = activeLyricIndex > 0 ? extendedLyrics[activeLyricIndex - 1] : null;
  const currentLyric = activeLyricIndex !== -1 ? extendedLyrics[activeLyricIndex] : null;
  const nextLyric = activeLyricIndex !== -1 && activeLyricIndex < extendedLyrics.length - 1 
    ? extendedLyrics[activeLyricIndex + 1] 
    : extendedLyrics[0];

  return (
    <div className="w-full min-h-screen bg-[#0d0f18] text-[#dfe2f3] font-sans flex flex-col relative overflow-hidden">
      
      {/* Floating Spark Reactions Container */}
      <div className="absolute inset-x-0 bottom-24 top-0 pointer-events-none z-30 overflow-hidden">
        {floatingReactions.map(rx => (
          <div
            key={rx.id}
            className="absolute bottom-0 text-3xl animate-floatUp"
            style={{ left: `${rx.left}%` }}
          >
            {rx.emoji}
          </div>
        ))}
      </div>

      {/* Floating Judge Toast Notification */}
      {activeToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-[#e60000] text-white border-2 border-white/20 px-6 py-3 rounded-full font-black text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(230,0,0,0.8)] flex items-center gap-2 animate-bounce">
          <Zap className="w-5 h-5 fill-white" />
          {activeToast}
        </div>
      )}

      {/* TOP HEADER HUD SCREEN */}
      <header className="px-6 py-4 border-b border-[#ffb4a8]/10 bg-[#111422]/95 backdrop-blur-md flex justify-between items-center shrink-0 z-40">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="px-3 py-1.5 bg-[#1b1f2c] border border-[#ffb4a8]/10 text-xs font-bold rounded-lg hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
          >
            Sair
          </button>
          <div>
            <h2 className="font-extrabold text-sm uppercase text-[#00e3fd] leading-tight tracking-tight">{song.title}</h2>
            <p className="text-[10px] text-[#e9bcb5]">{song.artist} • {song.genre}</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-[#1b1f2c] px-3 py-1 rounded-xl border border-[#ffb4a8]/10">
            <span className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/40 uppercase">Cantando:</span>
            <span className="text-xs font-black text-[#00e3fd]">{singerName}</span>
          </div>
        </div>

        {/* Live HUD Multiplier metrics */}
        <div className="flex items-center gap-6 font-mono">
          <div className="text-right">
            <span className="text-[9px] text-[#e9bcb5]/40 block">SCORE</span>
            <span className="text-xl font-black text-white">{Math.round(score).toLocaleString()}</span>
          </div>

          <div className="w-px h-8 bg-[#ffb4a8]/10"></div>

          <div className="text-center relative">
            <span className="text-[9px] text-[#e9bcb5]/40 block">COMBO</span>
            <span className="text-xl font-black text-[#e60000] flex items-center justify-center gap-1">
              <Flame className="w-4 h-4 fill-current animate-pulse" />
              x{combo}
            </span>
          </div>
        </div>
      </header>

      {/* IN-GAME ACTIVE SCREEN */}
      {!evaluationDone && (
        <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden animate-slideUp">
              {/* Top Row: Main Stage Video + Chat Sidebar */}
              <div className="flex-1 flex flex-col lg:flex-row gap-4 overflow-hidden min-h-0">
                {/* Left Column: Video + Judges */}
                <div className="flex-1 flex flex-col gap-4 min-h-0">
                  {/* Main Stage Panel */}
                  <div className="flex-1 bg-black border border-[#ffb4a8]/15 rounded-2xl relative overflow-hidden flex flex-col justify-between min-h-[320px]">
                    {/* YouTube Player Background Integration - Full Opacity for Clean Karaoke */}
                    {song.youtubeId && !playerError && (
                      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0 rounded-2xl">
                        <div id="youtube-player-iframe" className="w-full h-full scale-[1.35] origin-center opacity-100 animate-fadeIn"></div>
                        {/* Subtle top/bottom shadow overlay to integrate HUD gracefully without blocking video content */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50"></div>
                      </div>
                    )}

                <div className="relative z-10 w-full h-full flex flex-col justify-between p-4 md:p-6">
                  {/* Song Progress */}
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mb-4 shadow-inner backdrop-blur-sm">
                    <div 
                      className="bg-gradient-to-r from-[#e60000] to-[#00e3fd] h-full transition-all duration-300"
                      style={{ width: `${(currentTime / songDuration) * 100}%` }}
                    ></div>
                  </div>

                  {/* Spacing filler to maximize video area view */}
                  <div className="flex-1"></div>

                  {/* Stage active status bar at bottom */}
                  <div className="text-center shrink-0">
                    <span className="text-[9px] font-mono tracking-widest text-[#00e3fd] bg-[#00e3fd]/10 border border-[#00e3fd]/20 px-2.5 py-1 rounded-full uppercase">
                      Palco Ativo • Pontuação em Tempo Real
                    </span>
                  </div>
                </div>
              </div>

              {/* Pitch Tracker Visualizer */}
              <PitchTracker 
                isPlaying={isPlaying}
                currentTime={currentTime}
                pitchGuide={extendedPitchGuide}
                onScoreUpdate={accuracy => {
                  lastDetectedPitchAccuracyRef.current = accuracy;
                }}
                competitor={competitor}
                isCompetitorSinging={selectedSingerId !== 'player'}
                onCompetitorScoreUpdate={accuracy => {
                  lastCompAccuracyRef.current = accuracy;
                }}
              />

              {/* Barra de Vida Competitiva (Duelo em Tempo Real) - Moved OUTSIDE and BELOW the video to prevent overlapping karaoke subtitles */}
              {isDuelMode && competitor && (
                <div className="w-full p-3 rounded-2xl bg-[#111422]/95 border border-[#ffb4a8]/25 shadow-2xl relative z-20 animate-fadeIn max-w-2xl mx-auto">
                  <div className="flex items-center justify-between gap-3 text-xs mb-1.5 font-mono">
                    {/* Player Column */}
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#00e3fd]/20 border border-[#00e3fd] flex items-center justify-center font-bold text-[10px] text-white">VC</div>
                      <div>
                        <span className="font-extrabold text-white text-[9px] uppercase block">Você</span>
                        <span className="text-[#00e3fd] font-black text-xs font-mono">{Math.round(score).toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Vs Badge */}
                    <div className="px-2.5 py-0.5 bg-yellow-500/15 border border-yellow-500/30 rounded-md text-[9px] font-black text-yellow-400 animate-pulse uppercase tracking-wider">
                      ⚔️ DUELO EM TEMPO REAL ⚔️
                    </div>

                    {/* Competitor Column */}
                    <div className="flex items-center gap-2 text-right">
                      <div>
                        <span className="font-extrabold text-[#e9bcb5] text-[9px] uppercase block">{competitor.username}</span>
                        <span className="text-[#ff5c5c] font-black text-xs font-mono">{Math.round(competitorScore).toLocaleString()}</span>
                      </div>
                      <img 
                        src={competitor.avatarUrl} 
                        className="w-6 h-6 rounded-full object-cover border border-[#ff5c5c]"
                        alt={competitor.username}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>

                  {/* Tug-of-war health bar */}
                  {(() => {
                    const userVal = Math.round(score);
                    const compVal = Math.round(competitorScore);
                    const total = userVal + compVal;
                    const userPercent = total > 0 ? (userVal / total) * 100 : 50;
                    
                    let leadMessage = "DUELO EMPATADO!";
                    let leadColor = "text-yellow-400 border-yellow-500/20 bg-yellow-500/5";
                    if (userVal > compVal) {
                      leadMessage = `Você está liderando por +${(userVal - compVal).toLocaleString()} pts!`;
                      leadColor = "text-[#00e3fd] border-[#00e3fd]/20 bg-[#00e3fd]/5";
                    } else if (compVal > userVal) {
                      leadMessage = `${competitor.username} está liderando por +${(compVal - userVal).toLocaleString()} pts!`;
                      leadColor = "text-red-400 border-red-500/20 bg-red-500/5";
                    }

                    return (
                      <div className="space-y-1">
                        <div className="h-3 bg-[#111422] rounded-full overflow-hidden border border-white/5 flex relative shadow-inner">
                          {/* Player segment (Left to Right) */}
                          <div 
                            className="bg-gradient-to-r from-cyan-600 to-[#00e3fd] h-full transition-all duration-300 relative"
                            style={{ width: `${userPercent}%` }}
                          >
                            <div className="absolute top-0 right-0 h-full w-0.5 bg-white shadow-[0_0_8px_#ffffff]" />
                          </div>
                          {/* Competitor segment (Right to Left) */}
                          <div className="bg-gradient-to-l from-red-600 to-rose-400 h-full transition-all duration-300 flex-1" />
                          
                          {/* Balance split */}
                          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-white/30" />
                        </div>
                        <div className={`text-[8px] font-bold text-center border py-0.5 px-2 rounded-lg font-mono uppercase tracking-wider ${leadColor}`}>
                          {leadMessage}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Judges Fictional Seats Stage UI (Moved logo abaixo do video musica) */}
              <div className="bg-[#111422]/90 border border-[#ffb4a8]/10 rounded-2xl p-4 shrink-0 shadow-2xl">
                <h3 className="text-center text-[10px] font-mono tracking-widest text-[#e9bcb5]/40 uppercase mb-3">Cadeiras dos Técnicos (Audições às Cegas)</h3>
                <div className="grid grid-cols-4 gap-4 max-w-2xl mx-auto">
                  {/* Carl Chair */}
                  <div className="flex flex-col items-center">
                    <div className={`w-14 h-14 rounded-xl border flex items-center justify-center relative transition-all duration-500 shadow-lg ${
                      carlFlipped 
                        ? 'border-[#e60000] bg-[#e60000]/10 shadow-[0_0_15px_rgba(230,0,0,0.4)] rotate-180' 
                        : 'border-[#ffb4a8]/10 bg-[#1b1f2c]'
                    }`}>
                      <img className={`w-full h-full object-cover rounded-xl transition-all ${carlFlipped ? 'opacity-80 animate-pulse' : 'brightness-[0.4]'}`} src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" alt="Carlinhos Brown" />
                      {carlFlipped && (
                        <div className="absolute inset-0 bg-red-600/20 rounded-xl flex items-center justify-center">
                          <span className="text-[8px] font-black text-white bg-[#e60000] px-1.5 py-0.5 rounded shadow rotate-180 uppercase">Virou!</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-[#e9bcb5]/85 mt-2 text-center leading-tight">Carlinhos Brown</span>
                  </div>

                  {/* Lulu Chair */}
                  <div className="flex flex-col items-center">
                    <div className={`w-14 h-14 rounded-xl border flex items-center justify-center relative transition-all duration-500 shadow-lg ${
                      luluFlipped 
                        ? 'border-[#00e3fd] bg-[#00e3fd]/10 shadow-[0_0_15px_rgba(0,227,253,0.4)] rotate-180' 
                        : 'border-[#ffb4a8]/10 bg-[#1b1f2c]'
                    }`}>
                      <img className={`w-full h-full object-cover rounded-xl transition-all ${luluFlipped ? 'opacity-80 animate-pulse' : 'brightness-[0.4]'}`} src="https://lh3.googleusercontent.com/aida-public/AB6AXuCPwcyLtW6COJgDB_3uy8diW4SSrip0FFKPLUiP-x7TkBmdaZxU9al-f3h2GzND9ydv-loBPVEdvR65lVRqGygF3OJg7zRmISAhJvHeV-PaeOCifzR4VRGTQh3827WMnBryJJGWdj8ulY0iB-ki5ho63dnbzY-KaR5kxzBSckYefNfLTUOPoeJ59PHhIPRs4owfW9J9z1WkUWmqIDvkduh7qVd4Q6s8O5uvyFoJbgMyA9QP9RAU6CnOu8qVxW6iDjIaMVwh-EjoC1g" alt="Lulu Santos" />
                      {luluFlipped && (
                        <div className="absolute inset-0 bg-[#00e3fd]/20 rounded-xl flex items-center justify-center">
                          <span className="text-[8px] font-black text-[#111422] bg-[#00e3fd] px-1.5 py-0.5 rounded shadow rotate-180 uppercase">Virou!</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-[#e9bcb5]/85 mt-2 text-center leading-tight">Lulu Santos</span>
                  </div>

                  {/* Zephyr Chair */}
                  <div className="flex flex-col items-center">
                    <div className={`w-14 h-14 rounded-xl border flex items-center justify-center relative transition-all duration-500 shadow-lg ${
                      zephyrFlipped 
                        ? 'border-yellow-500 bg-yellow-500/10 shadow-[0_0_15px_rgba(234,179,8,0.4)] rotate-180' 
                        : 'border-[#ffb4a8]/10 bg-[#1b1f2c]'
                    }`}>
                      <img className={`w-full h-full object-cover rounded-xl transition-all ${zephyrFlipped ? 'opacity-80 animate-pulse' : 'brightness-[0.4]'}`} src="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=100&auto=format&fit=crop&q=80" alt="Michel Teló" />
                      {zephyrFlipped && (
                        <div className="absolute inset-0 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                          <span className="text-[8px] font-black text-black bg-yellow-400 px-1.5 py-0.5 rounded shadow rotate-180 uppercase">Virou!</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-[#e9bcb5]/85 mt-2 text-center leading-tight">Michel Teló</span>
                  </div>

                  {/* Sharon Chair */}
                  <div className="flex flex-col items-center">
                    <div className={`w-14 h-14 rounded-xl border flex items-center justify-center relative transition-all duration-500 shadow-lg ${
                      sharonFlipped 
                        ? 'border-purple-500 bg-purple-500/10 shadow-[0_0_15px_rgba(168,85,247,0.4)] rotate-180' 
                        : 'border-[#ffb4a8]/10 bg-[#1b1f2c]'
                    }`}>
                      <img className={`w-full h-full object-cover rounded-xl transition-all ${sharonFlipped ? 'opacity-80 animate-pulse' : 'brightness-[0.4]'}`} src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" alt="IZA" />
                      {sharonFlipped && (
                        <div className="absolute inset-0 bg-purple-600/20 rounded-xl flex items-center justify-center">
                          <span className="text-[8px] font-black text-white bg-purple-500 px-1.5 py-0.5 rounded shadow rotate-180 uppercase">Virou!</span>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-[#e9bcb5]/85 mt-2 text-center leading-tight">IZA</span>
                  </div>
                </div>
              </div>

              {/* Painel de Controle de Microfone & Verbalização */}
              <div className="bg-[#111422]/90 border border-[#ffb4a8]/10 rounded-2xl p-4 shrink-0 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#ffb4a8]/15 pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <Mic className={`w-4 h-4 ${verbalizationActive ? 'text-[#00e3fd] animate-pulse' : 'text-[#e9bcb5]/40'}`} />
                    <h3 className="text-xs font-black tracking-widest text-white uppercase font-mono">Controle de Áudio & Verbalização</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${verbalizationActive ? 'bg-[#00e3fd] shadow-[0_0_8px_#00e3fd] animate-ping' : 'bg-red-500'}`}></span>
                    <span className="text-[9px] font-bold font-mono text-[#e9bcb5]/60 uppercase">
                      {verbalizationActive ? 'Voz Verbalizando' : 'Silêncio / Inativo'}
                    </span>
                  </div>
                </div>

                {micError && (
                  <div className="mb-3 p-2 bg-red-950/40 border border-red-500/20 rounded-xl text-[11px] text-[#ffb4a8] leading-tight">
                    ⚠️ {micError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Side: Mode Selector & Visualizer */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#e9bcb5]/60 font-bold font-mono">MODO DE ENTRADA</span>
                      <span className="text-[#00e3fd] font-bold font-mono text-[10px]">
                        {isVirtualMic ? 'CANTOR VIRTUAL' : 'MICROFONE FÍSICO'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setIsVirtualMic(true)}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold font-mono transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                          isVirtualMic 
                            ? 'bg-[#e60000]/10 border-[#e60000] text-white shadow-[0_0_10px_rgba(230,0,0,0.2)]' 
                            : 'bg-[#1b1f2c]/55 border-[#ffb4a8]/10 text-[#e9bcb5]/60 hover:text-white hover:border-[#ffb4a8]/30'
                        }`}
                      >
                        <span className="text-[10px]">💻</span> Virtual
                      </button>
                      <button
                        onClick={() => {
                          setIsVirtualMic(false);
                          setMicEnabled(true);
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold font-mono transition-all duration-300 flex items-center justify-center gap-1.5 cursor-pointer ${
                          !isVirtualMic 
                            ? 'bg-[#00e3fd]/10 border-[#00e3fd] text-white shadow-[0_0_10px_rgba(0,227,253,0.2)]' 
                            : 'bg-[#1b1f2c]/55 border-[#ffb4a8]/10 text-[#e9bcb5]/60 hover:text-white hover:border-[#ffb4a8]/30'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" /> Real
                      </button>
                    </div>

                    {/* Real-time Frequency Waveform Visualizer Canvas */}
                    <div className="bg-[#1b1f2c] border border-[#ffb4a8]/10 rounded-xl h-[70px] relative overflow-hidden flex items-center justify-center">
                      <div className="absolute top-1 left-2 text-[8px] font-mono text-[#00e3fd] uppercase font-black tracking-widest z-10">Espectro Web Audio</div>
                      <canvas 
                        ref={visualizerCanvasRef} 
                        className="w-full h-full block font-mono" 
                        width={320} 
                        height={70} 
                      />
                    </div>
                  </div>

                  {/* Right Side: Volume & Sensitivity Sliders */}
                  <div className="flex flex-col justify-around gap-2.5">
                    {/* Mic Volume Slider (Only applicable if not disabled completely) */}
                    <div>
                      <div className="flex justify-between items-center text-[10px] font-mono mb-1">
                        <span className="text-[#e9bcb5]/60 font-bold uppercase">Ganho / Volume do Mic</span>
                        <span className="text-white font-bold">{micVolume}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Volume2 className="w-3.5 h-3.5 text-[#e9bcb5]/50" />
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={micVolume}
                          onChange={(e) => setMicVolume(Number(e.target.value))}
                          disabled={isVirtualMic}
                          className="w-full h-1 bg-[#1b1f2c] rounded-lg appearance-none cursor-pointer accent-[#e60000] disabled:opacity-30"
                        />
                      </div>
                    </div>

                    {/* Speech / Verbalization Sensitivity */}
                    <div>
                      <div className="flex justify-between items-center text-[10px] font-mono mb-1">
                        <span className="text-[#e9bcb5]/60 font-bold uppercase">Sensibilidade de Captação</span>
                        <span className="text-white font-bold">{verbalizationSensitivity}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Flame className="w-3.5 h-3.5 text-[#e9bcb5]/50" />
                        <input
                          type="range"
                          min="5"
                          max="95"
                          value={verbalizationSensitivity}
                          onChange={(e) => setVerbalizationSensitivity(Number(e.target.value))}
                          disabled={isVirtualMic}
                          className="w-full h-1 bg-[#1b1f2c] rounded-lg appearance-none cursor-pointer accent-[#00e3fd] disabled:opacity-30"
                        />
                      </div>
                    </div>

                    {/* Echo Return Toggle */}
                    <div className="flex flex-col gap-2 border-t border-[#ffb4a8]/5 pt-2">
                      <div className="flex justify-between items-center text-[10px] font-mono">
                        <span className="text-[#e9bcb5]/60 font-bold uppercase">Retorno de Eco de Estúdio</span>
                        <button
                          onClick={() => setEchoEnabled(!echoEnabled)}
                          className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                            echoEnabled ? 'bg-[#00e3fd]' : 'bg-[#1b1f2c] border border-[#ffb4a8]/15'
                          }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                            echoEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`}></div>
                        </button>
                      </div>

                      {echoEnabled && (
                        <div className="bg-[#1b1f2c]/40 border border-[#ffb4a8]/5 rounded-xl p-2 space-y-2 animate-fadeIn">
                          {/* Echo Delay Time Slider */}
                          <div>
                            <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
                              <span className="text-[#e9bcb5]/50 font-bold uppercase">Atraso (Delay)</span>
                              <span className="text-white font-bold">{Math.round(echoDelay * 1000)}ms</span>
                            </div>
                            <input
                              type="range"
                              min="0.10"
                              max="1.00"
                              step="0.05"
                              value={echoDelay}
                              onChange={(e) => setEchoDelay(Number(e.target.value))}
                              className="w-full h-1 bg-[#111422] rounded-lg appearance-none cursor-pointer accent-[#00e3fd]"
                            />
                          </div>

                          {/* Echo Feedback Strength Slider */}
                          <div>
                            <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
                              <span className="text-[#e9bcb5]/50 font-bold uppercase">Intensidade (Feedback)</span>
                              <span className="text-white font-bold">{Math.round(echoFeedback * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min="0.00"
                              max="0.85"
                              step="0.05"
                              value={echoFeedback}
                              onChange={(e) => setEchoFeedback(Number(e.target.value))}
                              className="w-full h-1 bg-[#111422] rounded-lg appearance-none cursor-pointer accent-[#00e3fd]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Mic Calibration Button & Status */}
                    <div className="pt-2 border-t border-[#ffb4a8]/15 mt-1">
                      {isCalibrating ? (
                        <div className="bg-cyan-950/30 border border-[#00e3fd]/30 rounded-xl p-2 flex flex-col gap-1.5 animate-pulse">
                          <div className="flex justify-between items-center text-[10px] font-mono">
                            <span className="text-[#00e3fd] font-extrabold uppercase tracking-wider text-[9px]">🎙️ CALIBRANDO...</span>
                            <span className="text-white font-black text-[9px]">{calibrationTimeLeft.toFixed(1)}s</span>
                          </div>
                          {/* Recording progress bar */}
                          <div className="h-1.5 bg-[#1b1f2c] rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-[#00e3fd] to-[#a6f9ff] transition-all duration-300"
                              style={{ width: `${(calibrationTimeLeft / 3) * 100}%` }}
                            />
                          </div>
                          <p className="text-[9px] text-[#e9bcb5]/70 text-center italic">Por favor, permaneça em silêncio...</p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          <button
                            onClick={startCalibration}
                            className="w-full py-1.5 px-3 bg-gradient-to-r from-cyan-600 to-[#00e3fd] hover:from-cyan-500 hover:to-cyan-400 text-black font-black text-[10px] uppercase rounded-lg border border-cyan-300/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>🎙️</span> CALIBRAR RUÍDO AMBIENTE
                          </button>
                          {calibrationStatus === 'success' && (
                            <div className="text-[9px] font-mono text-[#00e3fd] bg-[#00e3fd]/5 border border-[#00e3fd]/15 rounded-lg p-1.5 text-center leading-snug">
                              ✅ Calibrado! Ruído: <span className="font-extrabold text-white">{maxDetectedNoise}%</span> | Sensibilidade auto-ajustada para <span className="font-extrabold text-white">{verbalizationSensitivity}%</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>


        </div>
      </div>
      )}

      {/* POST GAME PERFORMANCE SUMMARY SCREEN */}
      {evaluationDone && (
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col items-center">
          <div className="w-full max-w-4xl bg-[#111422]/90 border border-[#ffb4a8]/25 rounded-3xl p-6 md:p-8 shadow-[0_0_60px_rgba(230,0,0,0.15)]">
            
            {/* Top Score banner */}
            <div className="text-center mb-8 relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-[#e60000]/10 blur-3xl rounded-full"></div>
              <Award className="w-14 h-14 text-yellow-500 mx-auto mb-2.5 animate-bounce" />
              <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tight">AUDIÇÃO CONCLUÍDA!</h1>
              <p className="text-xs text-[#e9bcb5] uppercase tracking-wider font-mono">Estatísticas da Performance</p>

              {/* Stats Box */}
              <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto mt-6 p-4 rounded-2xl bg-[#1b1f2c]/50 border border-[#ffb4a8]/10">
                <div className="text-center">
                  <span className="text-[10px] text-[#e9bcb5]/40 block leading-none">PONTUAÇÃO</span>
                  <span className="text-xl font-extrabold text-[#00e3fd] font-mono mt-1 block">{Math.round(score).toLocaleString()}</span>
                </div>
                <div className="text-center border-x border-[#ffb4a8]/10">
                  <span className="text-[10px] text-[#e9bcb5]/40 block leading-none">AFINAÇÃO</span>
                  <span className="text-xl font-extrabold text-white font-mono mt-1 block">
                    {Math.round((hitCount / (totalTicks || 1)) * 100)}%
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-[#e9bcb5]/40 block leading-none">MAIOR COMBO</span>
                  <span className="text-xl font-extrabold text-[#e60000] font-mono mt-1 block">{maxCombo}</span>
                </div>
              </div>

              {/* Duelo de Pontuação Showdown */}
              {isDuelMode && competitor && (
                <div className="max-w-lg mx-auto mt-6 p-5 rounded-3xl bg-[#171b28]/80 border-2 border-[#00e3fd]/40 shadow-[0_0_25px_rgba(0,227,253,0.1)] relative overflow-hidden">
                  <div className="absolute top-0 right-0 px-2.5 py-1 bg-[#00e3fd]/10 rounded-bl-xl border-l border-b border-[#00e3fd]/20">
                    <span className="text-[8px] font-mono font-bold text-[#00e3fd] tracking-widest">RESULTADO DO DUELO ⚔️</span>
                  </div>

                  {Math.round(score) >= Math.round(competitorScore) ? (
                    <div className="text-center mb-4">
                      <span className="text-3xl">🏆</span>
                      <h3 className="text-md font-black text-green-400 mt-1 uppercase tracking-tight">VOCÊ VENCEU O DUELO!</h3>
                      <p className="text-[11px] text-[#e9bcb5]/70">Sua voz dominou o palco e superou {competitor.username}!</p>
                    </div>
                  ) : (
                    <div className="text-center mb-4">
                      <span className="text-3xl">💀</span>
                      <h3 className="text-md font-black text-red-500 mt-1 uppercase tracking-tight">VOCÊ FOI SUPERADO!</h3>
                      <p className="text-[11px] text-[#e9bcb5]/70">{competitor.username} pontuou mais nesta canção.</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 mt-4">
                    <div className="flex flex-col items-center flex-1 p-2.5 rounded-xl bg-[#111422] border border-white/5">
                      <span className="w-8 h-8 rounded-full bg-[#00e3fd]/20 border border-[#00e3fd] flex items-center justify-center font-bold text-xs text-white">VC</span>
                      <span className="text-[9px] text-[#e9bcb5]/55 uppercase font-mono mt-1.5">Você</span>
                      <span className="text-sm font-black text-[#00e3fd] font-mono">{Math.round(score).toLocaleString()}</span>
                    </div>

                    <span className="font-extrabold text-[#e9bcb5]/15 text-xs">VS</span>

                    <div className="flex flex-col items-center flex-1 p-2.5 rounded-xl bg-[#111422] border border-white/5">
                      <img 
                        src={competitor.avatarUrl} 
                        className="w-8 h-8 rounded-full object-cover border border-[#ff5c5c]"
                        alt={competitor.username}
                        referrerPolicy="no-referrer"
                      />
                      <span className="text-[9px] text-[#e9bcb5]/55 uppercase font-mono mt-1.5">{competitor.username}</span>
                      <span className="text-sm font-black text-[#ff5c5c] font-mono">{Math.round(competitorScore).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AI Technical Evaluations Section */}
            <div className="mt-10">
              <h2 className="text-xl font-black text-white uppercase tracking-tight mb-6 text-center md:text-left">Feedback dos Técnicos ("The Voice")</h2>

              {isEvaluating ? (
                <div className="flex flex-col items-center justify-center py-14 bg-[#1b1f2c]/20 border border-[#ffb4a8]/5 rounded-2xl">
                  <RefreshCw className="w-10 h-10 text-[#00e3fd] animate-spin mb-3" />
                  <p className="text-sm font-bold text-[#dfe2f3] uppercase tracking-wider">Avaliando performance com Inteligência Artificial...</p>
                  <p className="text-xs text-[#e9bcb5]/50 mt-1">Os técnicos do The Voice estão calibrando as análises.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {judgesFeedback.map((judge) => (
                    <div 
                      key={judge.id} 
                      className={`p-5 rounded-2xl bg-[#1b1f2c]/40 border relative overflow-hidden transition-all duration-300 flex flex-col justify-between ${
                        judge.flipped 
                          ? 'border-[#00e3fd]/40 shadow-[0_0_20px_rgba(0,227,253,0.06)]' 
                          : 'border-[#ffb4a8]/15'
                      }`}
                    >
                      {/* Flipped badge */}
                      {judge.flipped && (
                        <div className="absolute top-3 right-3 bg-[#00e3fd] text-[#111422] text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow tracking-wider">
                          I WANT YOU
                        </div>
                      )}

                      <div className="flex gap-4 items-start mb-3">
                        <img 
                          className={`w-14 h-14 rounded-full object-cover border-2 shrink-0 ${
                            judge.flipped ? 'border-[#00e3fd] shadow-[0_0_10px_rgba(0,227,253,0.3)]' : 'border-gray-500'
                          }`} 
                          src={judge.avatarUrl} 
                          alt={judge.name} 
                        />
                        <div>
                          <h4 className="font-extrabold text-white text-sm leading-tight">{judge.name}</h4>
                          <span className="text-[10px] text-[#e9bcb5]/50 uppercase tracking-widest font-mono font-medium">{judge.description}</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#dfe2f3]/90 italic leading-relaxed pt-1.5 border-t border-[#ffb4a8]/5 flex-grow">
                        "{judge.feedbackText}"
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons to save or back to lobby */}
            <div className="mt-10 pt-6 border-t border-[#ffb4a8]/10 flex flex-col sm:flex-row justify-center gap-4">
              <button
                onClick={handleSubmitScoreAndExit}
                disabled={isEvaluating}
                className="px-8 py-3.5 bg-[#e60000] hover:bg-red-600 text-white font-black rounded-xl shadow-[0_0_20px_rgba(230,0,0,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 uppercase tracking-wide cursor-pointer text-sm"
              >
                <Trophy className="w-4 h-4 text-yellow-300" />
                Salvar Pontuação e Subir no Ranking
              </button>
              <button
                onClick={onClose}
                className="px-6 py-3.5 bg-[#1b1f2c] hover:bg-[#1b1f2c]/80 border border-[#ffb4a8]/10 text-white font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all uppercase tracking-wide cursor-pointer text-sm"
              >
                Voltar ao Lobby
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

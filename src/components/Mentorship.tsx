import { useState, useEffect, useRef } from 'react';
import { Brain, Volume2, Flame, Award, RefreshCw, Send, Play, Square, Sparkles, CheckCircle2, ChevronRight, Mic, HelpCircle } from 'lucide-react';
import { Judge } from '../types';
import { safeStringify } from '../utils/safeSerializer';

interface MentorshipProps {
  lastJudgeReviews: Judge[];
  lastSongName: string;
  lastScore: number;
  lastAccuracy: number;
  lastCombo: number;
  onNavigateToTab: (tab: string) => void;
}

// Fallback judges if none exist in session
const DEFAULT_COACHES: Judge[] = [
  {
    id: "judge-carl",
    name: "Carlinhos Brown",
    description: "Lenda do Axé e Expressão Poética",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
    flipped: true,
    feedbackText: "Seja muito bem-vindo à nossa escola de sentimentos vocais! Cante sempre abrindo os portais do seu coração, com a batida pura do axé!"
  },
  {
    id: "judge-lulu",
    name: "Lulu Santos",
    description: "Astro do Pop-Rock e Mestre da Afinação",
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCPwcyLtW6COJgDB_3uy8diW4SSrip0FFKPLUiP-x7TkBmdaZxU9al-f3h2GzND9ydv-loBPVEdvR65lVRqGygF3OJg7zRmISAhJvHeV-PaeOCifzR4VRGTQh3827WMnBryJJGWdj8ulY0iB-ki5ho63dnbzY-KaR5kxzBSckYefNfLTUOPoeJ59PHhIPRs4owfW9J9z1WkUWmqIDvkduh7qVd4Q6s8O5uvyFoJbgMyA9QP9RAU6CnOu8qVxW6iDjIaMVwh-EjoC1g",
    flipped: true,
    feedbackText: "Cantar é desenhar no vento com precisão. Mantenha os seus tons cristalinos e suas vogais bem esculpidas para conquistar as ondas do rádio!"
  },
  {
    id: "judge-zephyr",
    name: "Michel Teló",
    description: "Ícone Sertanejo e Mestre do Carisma",
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
    flipped: true,
    feedbackText: "A simplicidade é o maior segredo dos palcos. Firmeza no compasso da sanfona e uma respiração calma vão te levar longe!"
  },
  {
    id: "judge-sharon",
    name: "IZA",
    description: "Diva Pop e Rainha da Potência R&B",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
    flipped: true,
    feedbackText: "Você é dono da sua própria voz! Deixe a ressonância vibrar na sua alma, sem medo de liberar toda a potência de diva que há em você!"
  }
];

const PRESET_QUESTIONS = [
  "Como posso melhorar minha afinação nas notas agudas?",
  "Qual a melhor forma de treinar respiração diafragmática?",
  "Como evitar a fadiga vocal após cantar muito?",
  "Dicas para melhorar minha dicção e articulação das sílabas."
];

export default function Mentorship({
  lastJudgeReviews,
  lastSongName,
  lastScore,
  lastAccuracy,
  lastCombo,
  onNavigateToTab
}: MentorshipProps) {
  const coaches = lastJudgeReviews && lastJudgeReviews.length > 0 ? lastJudgeReviews : DEFAULT_COACHES;
  const hasPerformances = lastJudgeReviews && lastJudgeReviews.length > 0;

  const [selectedCoach, setSelectedCoach] = useState<Judge>(coaches[0]);
  const [speakingCoachId, setSpeakingCoachId] = useState<string | null>(null);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.95); // Slightly slower for better articulation

  // Chat/Advice States
  const [userQuery, setUserQuery] = useState('');
  const [coachAnswer, setCoachAnswer] = useState<string>('');
  const [suggestedExercise, setSuggestedExercise] = useState<string>('');
  const [exerciseDescription, setExerciseDescription] = useState<string>('');
  const [isAsking, setIsAsking] = useState(false);

  // Exercise Timer States
  const [timerDuration, setTimerDuration] = useState(60); // 60s default
  const [timeLeft, setTimeLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerIntervalRef = useRef<number | null>(null);

  // Equalizer animation state during TTS
  const [eqHeights, setEqHeights] = useState<number[]>(Array(10).fill(10));
  const eqIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    // Keep selected coach updated if props change
    if (lastJudgeReviews && lastJudgeReviews.length > 0) {
      const match = lastJudgeReviews.find(c => c.id === selectedCoach.id) || lastJudgeReviews[0];
      setSelectedCoach(match);
    }
  }, [lastJudgeReviews]);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      setTtsSupported(true);
    }
    return () => {
      stopTTS();
    };
  }, []);

  const startEQAnimation = () => {
    if (eqIntervalRef.current) clearInterval(eqIntervalRef.current);
    eqIntervalRef.current = window.setInterval(() => {
      setEqHeights(Array.from({ length: 12 }, () => 15 + Math.floor(Math.random() * 70)));
    }, 100);
  };

  const stopEQAnimation = () => {
    if (eqIntervalRef.current) {
      clearInterval(eqIntervalRef.current);
      eqIntervalRef.current = null;
    }
    setEqHeights(Array(12).fill(10));
  };

  const speakText = (text: string, coachId: string) => {
    if (!ttsSupported) return;

    if (speakingCoachId === coachId) {
      stopTTS();
      return;
    }

    // Stop current speaking
    window.speechSynthesis.cancel();
    stopEQAnimation();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = speechRate;

    // Try to find a nice Portuguese voice
    const voices = window.speechSynthesis.getVoices();
    const ptVoice = voices.find(v => v.lang.startsWith('pt'));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    utterance.onstart = () => {
      setSpeakingCoachId(coachId);
      startEQAnimation();
    };

    utterance.onend = () => {
      setSpeakingCoachId(null);
      stopEQAnimation();
    };

    utterance.onerror = () => {
      setSpeakingCoachId(null);
      stopEQAnimation();
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopTTS = () => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingCoachId(null);
    stopEQAnimation();
  };

  // Ask coach with dynamic Gemini API integration
  const handleAskCoach = async (question: string) => {
    if (!question.trim()) return;
    setIsAsking(true);
    stopTTS();

    try {
      const response = await fetch('/api/gemini/coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: safeStringify({
          coachId: selectedCoach.id,
          coachName: selectedCoach.name,
          userQuestion: question,
          lastScore: lastScore || 0,
          lastAccuracy: lastAccuracy || 0,
          lastCombo: lastCombo || 0,
          songTitle: lastSongName || "Performance de Teste"
        })
      });

      const data = await response.json();
      if (data) {
        setCoachAnswer(data.coachAnswer || '');
        setSuggestedExercise(data.suggestedExercise || '');
        setExerciseDescription(data.exerciseDescription || '');
        
        // Reset timer for the newly suggested exercise
        setTimeLeft(60);
        setTimerDuration(60);
        setTimerRunning(false);
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
      }
    } catch (e) {
      console.error("Erro ao contatar mentor de IA:", e);
      // Fallback
      setCoachAnswer("Estou com dificuldades técnicas para me conectar à cabine do estúdio agora, meu bem. Tente perguntar novamente em alguns instantes!");
    } finally {
      setIsAsking(false);
    }
  };

  // Exercise Timer Controls
  const toggleTimer = () => {
    if (timerRunning) {
      // Pause
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      setTimerRunning(false);
    } else {
      // Start/Resume
      setTimerRunning(true);
      timerIntervalRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            // Finished! Play a little sound alert with WebAudio API
            playBeepAlert();
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            setTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const resetTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setTimeLeft(timerDuration);
    setTimerRunning(false);
  };

  const playBeepAlert = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      console.warn("Could not play audio alert:", e);
    }
  };

  // Progress percentage for timer circle
  const timerPercentage = timerDuration > 0 ? (timeLeft / timerDuration) * 100 : 0;

  return (
    <div className="w-full max-w-5xl mx-auto py-6 px-4">
      {/* Page Title */}
      <div className="mb-8 text-center md:text-left flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center justify-center md:justify-start gap-3">
            <Brain className="w-8 h-8 text-[#00e3fd] animate-pulse" />
            Mentoria de IA: Academia de Voz
          </h1>
          <p className="text-xs text-[#e9bcb5] mt-1.5">
            Sua trilha sonora guiada pelos técnicos oficiais. Obtenha dicas especializadas para soltar o seu potencial máximo.
          </p>
        </div>

        {hasPerformances ? (
          <div className="bg-[#1b1f2c]/50 border border-[#00e3fd]/20 rounded-2xl py-2 px-4 inline-flex items-center gap-3 mx-auto md:mx-0">
            <div className="text-left font-mono">
              <span className="text-[9px] text-[#e9bcb5]/40 uppercase block leading-none">ÚLTIMA AUDIÇÃO</span>
              <span className="text-xs font-black text-white truncate max-w-[140px] block mt-1">{lastSongName}</span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="text-center font-mono">
              <span className="text-[9px] text-[#00e3fd] uppercase block leading-none">AFINAÇÃO</span>
              <span className="text-xs font-black text-white block mt-1">{lastAccuracy}%</span>
            </div>
          </div>
        ) : (
          <button
            onClick={() => onNavigateToTab('arena')}
            className="px-5 py-2.5 bg-[#e60000] hover:bg-red-600 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 self-center"
          >
            <Mic className="w-4 h-4 animate-bounce" /> Cantar Músicas
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Coaches Grid & Review Selector (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-sm font-black text-[#e9bcb5]/60 uppercase tracking-widest font-mono">Nossos Técnicos</h2>
          
          <div className="grid grid-cols-1 gap-3">
            {coaches.map((coach) => {
              const isSelected = selectedCoach.id === coach.id;
              const isSpeaking = speakingCoachId === coach.id;
              
              return (
                <div
                  key={coach.id}
                  onClick={() => {
                    setSelectedCoach(coach);
                    stopTTS();
                    // Clear previous answer if changing coaches
                    setCoachAnswer('');
                    setSuggestedExercise('');
                    setExerciseDescription('');
                  }}
                  className={`p-4 rounded-2xl border transition-all duration-300 flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[#1b1f2c] border-[#00e3fd] shadow-[0_0_20px_rgba(0,227,253,0.1)]'
                      : 'bg-[#111422]/70 border-[#ffb4a8]/10 hover:border-[#ffb4a8]/25 hover:bg-[#1b1f2c]/30'
                  }`}
                >
                  <div className="flex gap-4 items-center overflow-hidden">
                    <div className="relative">
                      <img
                        className={`w-14 h-14 rounded-full object-cover border-2 shrink-0 ${
                          isSelected ? 'border-[#00e3fd]' : 'border-white/10'
                        }`}
                        src={coach.avatarUrl}
                        alt={coach.name}
                      />
                      {coach.flipped && (
                        <span className="absolute -bottom-1 -right-1 bg-[#00e3fd] text-[#111422] text-[7px] font-black uppercase px-1 rounded-full shadow border border-[#111422]">
                          WANT
                        </span>
                      )}
                    </div>
                    <div className="text-left overflow-hidden">
                      <h4 className="font-extrabold text-white text-sm leading-tight">{coach.name}</h4>
                      <p className="text-[10px] text-[#e9bcb5]/50 truncate font-mono mt-0.5">{coach.description}</p>
                      
                      {/* Equalizer animation bar only for current speaking coach */}
                      {isSpeaking && (
                        <div className="flex gap-0.5 mt-1.5 h-3 items-end">
                          {eqHeights.slice(0, 8).map((h, index) => (
                            <div key={index} className="w-0.5 bg-[#00e3fd] rounded-full transition-all duration-75" style={{ height: `${h}%` }} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <ChevronRight className={`w-5 h-5 transition-transform ${isSelected ? 'text-[#00e3fd] translate-x-1' : 'text-[#e9bcb5]/30'}`} />
                </div>
              );
            })}
          </div>

          {/* Quick Voice Playback Control Box */}
          <div className="bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 rounded-2xl p-4 text-center space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#e9bcb5]/40 uppercase font-bold">Feedback por Áudio</span>
              <span className="text-white bg-white/5 border border-white/5 px-2 py-0.5 rounded-lg text-[10px]">
                {ttsSupported ? 'DISPONÍVEL' : 'NÃO SUPORTADO'}
              </span>
            </div>
            
            <p className="text-[11px] text-[#e9bcb5]/70 leading-normal">
              Ouça o técnico <strong className="text-white">{selectedCoach.name}</strong> falar o feedback da sua performance utilizando o sintetizador de voz!
            </p>

            <button
              onClick={() => speakText(selectedCoach.feedbackText, selectedCoach.id)}
              disabled={!ttsSupported}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
                speakingCoachId === selectedCoach.id
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-[#00e3fd] text-[#111422] hover:scale-[1.02] shadow-[0_0_15px_rgba(0,227,253,0.3)] disabled:opacity-40'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              {speakingCoachId === selectedCoach.id ? 'Parar Leitura de Voz' : 'Vocalizar Feedback'}
            </button>
          </div>
        </div>

        {/* Right Side: Interactive Mentorship Sandbox & Coach Chat (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Feedback Text Display Card */}
          <div className="bg-[#1b1f2c]/65 border border-[#ffb4a8]/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
            {/* Ambient subtle glow */}
            <div className="absolute top-0 right-0 w-44 h-44 bg-[#e60000]/5 blur-3xl rounded-full"></div>
            
            <div className="flex gap-4 items-start border-b border-white/5 pb-4 mb-4">
              <img className="w-12 h-12 rounded-full object-cover border border-[#ffb4a8]/15" src={selectedCoach.avatarUrl} alt={selectedCoach.name} />
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#00e3fd] font-bold">REVOLUÇÃO DE PERFORMANCE</span>
                <h3 className="font-extrabold text-white text-base leading-tight mt-0.5">Avaliação por {selectedCoach.name}</h3>
              </div>
            </div>

            <div className="relative p-4 rounded-2xl bg-[#111422]/60 border border-[#ffb4a8]/5 italic text-sm text-[#dfe2f3]/90 leading-relaxed">
              <span className="absolute top-2 left-3 text-3xl font-serif text-[#00e3fd]/15">“</span>
              <p className="relative z-10 pl-4 py-1">
                {selectedCoach.feedbackText}
              </p>
              <span className="absolute bottom-1 right-4 text-3xl font-serif text-[#00e3fd]/15">”</span>
            </div>
          </div>

          {/* Section 2: Interactive Custom Coaching Ask & Answer */}
          <div className="bg-[#1b1f2c]/65 border border-[#ffb4a8]/10 rounded-3xl p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00e3fd]" /> Pergunte ao Técnico (Mentoria Direta)
              </h3>
              <p className="text-xs text-[#e9bcb5]/60 mt-1">
                Escolha uma pergunta frequente abaixo ou digite seu questionamento para receber conselhos de técnicas e um exercício personalizado!
              </p>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-2">
              {PRESET_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAskCoach(q)}
                  disabled={isAsking}
                  className="text-left text-[11px] font-semibold text-[#00e3fd] hover:text-white bg-[#00e3fd]/5 hover:bg-[#00e3fd]/15 border border-[#00e3fd]/15 rounded-xl px-3 py-1.5 transition-all cursor-pointer disabled:opacity-40"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input custom question */}
            <div className="flex gap-2.5 mt-2">
              <input
                type="text"
                value={userQuery}
                onChange={e => setUserQuery(e.target.value)}
                placeholder={`Digite uma pergunta sobre canto para ${selectedCoach.name}...`}
                disabled={isAsking}
                onKeyDown={e => e.key === 'Enter' && handleAskCoach(userQuery)}
                className="flex-1 bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-4 py-3 focus:outline-none focus:border-[#00e3fd] disabled:opacity-50"
              />
              <button
                onClick={() => handleAskCoach(userQuery)}
                disabled={isAsking || !userQuery.trim()}
                className="p-3 bg-[#e60000] hover:bg-red-600 disabled:bg-[#111422] disabled:text-[#e9bcb5]/20 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(230,0,0,0.2)]"
              >
                {isAsking ? <RefreshCw className="w-4.5 h-4.5 animate-spin text-[#00e3fd]" /> : <Send className="w-4.5 h-4.5" />}
              </button>
            </div>

            {/* Displaying Advice Response */}
            {(isAsking || coachAnswer) && (
              <div className="mt-4 p-4 border border-[#00e3fd]/15 rounded-2xl bg-[#111422]/90 space-y-4 animate-fade-in relative">
                
                {isAsking ? (
                  <div className="py-8 flex flex-col items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-[#00e3fd] animate-spin mb-2.5" />
                    <p className="text-xs font-bold text-[#dfe2f3] uppercase tracking-wider">Técnico elaborando resposta personalizada...</p>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#00e3fd] shadow-[0_0_6px_#00e3fd]" />
                        <span className="text-[10px] font-mono text-[#00e3fd] uppercase font-black">Conselho Presencial de IA</span>
                      </div>
                      
                      <button
                        onClick={() => speakText(coachAnswer, selectedCoach.id + "-advice")}
                        disabled={!ttsSupported}
                        className="p-1 px-2.5 bg-white/5 hover:bg-[#00e3fd]/10 text-[#00e3fd] text-[9px] font-black uppercase rounded-lg border border-white/5 hover:border-[#00e3fd]/20 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        {speakingCoachId === (selectedCoach.id + "-advice") ? 'MUDAR' : 'Ouvir Dica'}
                      </button>
                    </div>

                    <p className="text-xs text-[#dfe2f3] leading-relaxed italic">
                      "{coachAnswer}"
                    </p>

                    {/* Exercise Card Block */}
                    {suggestedExercise && (
                      <div className="border border-[#ffb4a8]/10 rounded-xl p-4 bg-[#1b1f2c]/50 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <div className="flex items-center gap-2">
                            <Flame className="w-4 h-4 text-orange-500 animate-pulse" />
                            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider">Treinamento Proposto: {suggestedExercise}</h4>
                          </div>
                          <span className="text-[8px] font-mono text-[#e9bcb5]/50 bg-white/5 px-2 py-0.5 rounded-md uppercase">Vocalize de Aula</span>
                        </div>
                        
                        <p className="text-[11px] text-[#e9bcb5] leading-relaxed">
                          {exerciseDescription}
                        </p>

                        {/* Interactive Exercise Timer HUD */}
                        <div className="mt-4 pt-3 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div className="text-left">
                            <span className="text-[9px] text-[#e9bcb5]/40 uppercase font-mono block leading-none">Exercício Prático</span>
                            <span className="text-xs font-bold text-white block mt-1">Pratique por {timerDuration} segundos</span>
                          </div>

                          <div className="flex items-center gap-4">
                            {/* SVG Circle countdown */}
                            <div className="relative w-11 h-11 flex items-center justify-center">
                              <svg className="absolute inset-0 w-full h-full rotate-[-90deg]">
                                <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
                                <circle 
                                  cx="22" 
                                  cy="22" 
                                  r="18" 
                                  fill="none" 
                                  stroke="#00e3fd" 
                                  strokeWidth="3" 
                                  strokeDasharray="113" 
                                  strokeDashoffset={113 - (113 * timerPercentage) / 100}
                                  className="transition-all duration-300"
                                />
                              </svg>
                              <span className="text-xs font-black text-white font-mono z-10">{timeLeft}s</span>
                            </div>

                            <div className="flex gap-1.5">
                              <button
                                onClick={toggleTimer}
                                className={`p-2 rounded-lg text-[#111422] font-black transition-all cursor-pointer ${
                                  timerRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#00e3fd] hover:bg-cyan-500'
                                }`}
                                title={timerRunning ? 'Pausar' : 'Iniciar'}
                              >
                                {timerRunning ? <Square className="w-3.5 h-3.5 fill-[#111422]" /> : <Play className="w-3.5 h-3.5 fill-[#111422]" />}
                              </button>
                              <button
                                onClick={resetTimer}
                                className="p-2 bg-[#1b1f2c] border border-white/10 hover:border-white/20 text-[#e9bcb5] rounded-lg text-xs font-bold transition-all cursor-pointer"
                                title="Resetar Tempo"
                              >
                                Reset
                              </button>
                            </div>
                          </div>
                        </div>

                      </div>
                    )}
                  </>
                )}
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}

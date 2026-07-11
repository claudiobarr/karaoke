import { useState, useEffect, FormEvent } from 'react';
import { Song, UserProgress, LeaderboardEntry, Judge, UnlockedItem, Achievement, Friend } from './types';
import Sidebar from './components/Sidebar';
import Lobby from './components/Lobby';
import GameScreen from './components/GameScreen';
import Career from './components/Career';
import Leaderboard from './components/Leaderboard';
import Mentorship from './components/Mentorship';
import { SONGS_CATALOG } from './songsData';
import { Library, Sparkles, Trophy, Settings, Shield, User, Volume2, Music, Check, Star, Plus, Youtube, Link2, Trash2, RotateCcw } from 'lucide-react';
import { safeStringify } from './utils/safeSerializer';

const INITIAL_PROGRESS: UserProgress = {
  username: "Pro Vocalist",
  level: 42,
  xp: 124500,
  nextLevelXp: 150000,
  tier: "Platinum Tier",
  wins: 15,
  highScore: 1248500,
  unlockedItems: [
    {
      id: 'skin-1',
      name: 'Cyber-Mic V2',
      category: 'gear',
      description: 'O clássico microfone de estúdio com acabamento de neon azul e estabilização de frequência.',
      equipped: true,
      imageUrl: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=300&auto=format&fit=crop&q=80'
    },
    {
      id: 'skin-2',
      name: 'Colete Neon Racer',
      category: 'skin',
      description: 'Destaque-se sob os holofotes com esse colete refletor de luz negra.',
      equipped: false,
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=300&auto=format&fit=crop&q=80'
    },
    {
      id: 'skin-3',
      name: 'Partículas de Glitch',
      category: 'fx',
      description: 'Partículas cibernéticas flutuam ao seu redor quando você atinge combos altos.',
      equipped: false,
      imageUrl: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=300&auto=format&fit=crop&q=80'
    }
  ],
  achievements: [
    {
      id: 'ach-1',
      title: 'Voz de Ouro',
      description: 'Consiga uma pontuação superior a 1.000.000 em qualquer música.',
      iconName: 'Award',
      unlocked: true,
      unlockedAt: new Date().toLocaleDateString()
    },
    {
      id: 'ach-2',
      title: 'Queridinho da Galera',
      description: 'Faça com que todos os 4 técnicos virem a cadeira na mesma rodada.',
      iconName: 'Star',
      unlocked: false
    },
    {
      id: 'ach-3',
      title: 'Rei da Arena',
      description: 'Atinja o nível 50 de carreira na Temporada 4.',
      iconName: 'Shield',
      unlocked: false
    },
    {
      id: 'ach-4',
      title: 'Vencedor do Grammy',
      description: 'Mantenha um combo de canto ininterrupto acima de 30 ticks.',
      iconName: 'Flame',
      unlocked: false
    }
  ]
};

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>(() => {
    const path = window.location.pathname;
    const pathToTabMap: Record<string, string> = {
      '/': 'arena',
      '/arena': 'arena',
      '/biblioteca': 'my-songs',
      '/my-songs': 'my-songs',
      '/songs': 'my-songs',
      '/mentoria': 'mentoria',
      '/mentorship': 'mentoria',
      '/carreira': 'career',
      '/career': 'career',
      '/loja': 'store',
      '/store': 'store',
      '/ranking': 'charts',
      '/charts': 'charts',
      '/leaderboard': 'charts',
      '/ajustes': 'settings',
      '/settings': 'settings'
    };
    return pathToTabMap[path] || 'arena';
  });

  // Sincronizar tab com o histórico do navegador (URLs amigáveis)
  useEffect(() => {
    const tabToPathMap: Record<string, string> = {
      'arena': '/',
      'my-songs': '/biblioteca',
      'mentoria': '/mentoria',
      'career': '/carreira',
      'store': '/loja',
      'charts': '/ranking',
      'settings': '/ajustes'
    };
    
    const targetPath = tabToPathMap[currentTab] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, [currentTab]);

  // Escutar eventos de voltar/avançar no histórico do navegador
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const pathToTabMap: Record<string, string> = {
        '/': 'arena',
        '/arena': 'arena',
        '/biblioteca': 'my-songs',
        '/my-songs': 'my-songs',
        '/songs': 'my-songs',
        '/mentoria': 'mentoria',
        '/mentorship': 'mentoria',
        '/carreira': 'career',
        '/career': 'career',
        '/loja': 'store',
        '/store': 'store',
        '/ranking': 'charts',
        '/charts': 'charts',
        '/leaderboard': 'charts',
        '/ajustes': 'settings',
        '/settings': 'settings'
      };
      const matchingTab = pathToTabMap[path] || 'arena';
      if (matchingTab !== currentTab) {
        setCurrentTab(matchingTab);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentTab]);
  const [activeSong, setActiveSong] = useState<Song | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress>(() => {
    const saved = localStorage.getItem('spotlight_progress');
    return saved ? JSON.parse(saved) : INITIAL_PROGRESS;
  });
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [newName, setNewName] = useState(userProgress.username);
  const [levelUpAlert, setLevelUpAlert] = useState<{ level: number; oldLevel: number } | null>(null);

  // Duel Mode state
  const [isDuelMode, setIsDuelMode] = useState<boolean>(false);
  const [duelCompetitorId, setDuelCompetitorId] = useState<string | null>(null);

  // Mentoria de IA States
  const [lastJudgeReviews, setLastJudgeReviews] = useState<Judge[]>(() => {
    const saved = localStorage.getItem('spotlight_last_reviews');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [lastSongName, setLastSongName] = useState<string>(() => {
    return localStorage.getItem('spotlight_last_song') || '';
  });
  const [lastScore, setLastScore] = useState<number>(() => {
    return Number(localStorage.getItem('spotlight_last_score') || '0');
  });
  const [lastAccuracy, setLastAccuracy] = useState<number>(() => {
    return Number(localStorage.getItem('spotlight_last_accuracy') || '0');
  });
  const [lastCombo, setLastCombo] = useState<number>(() => {
    return Number(localStorage.getItem('spotlight_last_combo') || '0');
  });

  // Dynamic Songs list (initial catalog + custom YouTube songs)
  const [songs, setSongs] = useState<Song[]>(() => {
    let baseCatalog = SONGS_CATALOG;
    const deletedSaved = localStorage.getItem('spotlight_deleted_songs');
    if (deletedSaved) {
      try {
        const deletedIds = JSON.parse(deletedSaved);
        if (Array.isArray(deletedIds)) {
          baseCatalog = SONGS_CATALOG.filter(s => !deletedIds.includes(s.id));
        }
      } catch (e) {
        console.error("Error parsing deleted songs list", e);
      }
    }

    const saved = localStorage.getItem('spotlight_songs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const customOnly = parsed.filter((s: Song) => !SONGS_CATALOG.some(cat => cat.id === s.id));
        return [...baseCatalog, ...customOnly];
      } catch (e) {
        console.error("Error parsing saved custom songs", e);
      }
    }
    return baseCatalog;
  });

  // Modal states for YouTube Custom Song integration
  const [showAddYoutubeModal, setShowAddYoutubeModal] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songDifficulty, setSongDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [songGenre, setSongGenre] = useState('Pop / Rock');
  const [addSongError, setAddSongError] = useState('');

  // Competitors management state
  const [compName, setCompName] = useState('');
  const [compScore, setCompScore] = useState(85000);
  const [compSongId, setCompSongId] = useState('');
  const [compTier, setCompTier] = useState('Platinum Tier');
  const [compLevel, setCompLevel] = useState(25);
  const [compError, setCompError] = useState('');

  // Selected singer/competitor to perform the next song ('player' or bot/competitor ID)
  const [selectedSingerId, setSelectedSingerId] = useState<string>('player');

  // Crew (amigos) management state
  const [friendsList, setFriendsList] = useState<Friend[]>([]);

  // Fetch crew members from database
  const fetchCrew = async () => {
    try {
      const response = await fetch('/api/crew');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setFriendsList(data);
        }
      }
    } catch (e) {
      console.error("Could not fetch crew members", e);
    }
  };

  // Add friend to crew
  const handleAddFriend = async (name: string, avatarUrl?: string) => {
    const defaultAvatars = [
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80"
    ];
    const finalAvatar = avatarUrl || defaultAvatars[Math.floor(Math.random() * defaultAvatars.length)];
    const statusOptions = [
      "No Lobby Principal",
      "Offline",
      "Em Sessão de Canto",
      "No Palco",
      "Afinando Instrumentos",
      "Escrevendo Letras"
    ];
    const randomStatus = statusOptions[Math.floor(Math.random() * statusOptions.length)];
    const isOnline = randomStatus !== "Offline";

    const newFriend: Friend = {
      id: 'f-' + Date.now(),
      name,
      status: randomStatus,
      online: isOnline,
      avatarUrl: finalAvatar,
      ownerUsername: userProgress.username
    };

    // Update state immediately
    setFriendsList(prev => [...prev, newFriend]);
    triggerToastMessage('Novo membro adicionado à Crew!');

    // Persist to database
    try {
      await fetch('/api/crew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newFriend)
      });
    } catch (e) {
      console.error("Could not save new friend to DB", e);
    }
  };

  // Remove friend from crew
  const handleRemoveFriend = async (id: string) => {
    // Update state immediately
    setFriendsList(prev => prev.filter(f => f.id !== id));
    triggerToastMessage('Membro removido da Crew.');

    // Persist to database
    try {
      await fetch(`/api/crew/${id}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.error("Could not remove friend from DB", e);
    }
  };

  // Extract YouTube ID helper
  const extractYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  // Procedural timed lyrics and pitch guides generator
  const generateCustomSongData = (title: string, difficulty: 'Easy' | 'Medium' | 'Hard') => {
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

    const duration = 60; // standard 1 minute for quick gameplay
    const bpm = difficulty === 'Easy' ? 95 : difficulty === 'Medium' ? 120 : 140;

    // Timed lyrics spread every ~5.5 seconds
    const timedLyrics = lyricTemplates.map((item, idx) => {
      const time = 3 + idx * 5.5;
      return {
        time,
        text: item.en.toUpperCase(),
        textPt: item.pt.toUpperCase(),
        duration: 4
      };
    });

    // Generate matched pitch guides
    const pitchGuide: { time: number; pitch: number }[] = [];
    lyricTemplates.forEach((_, lyricIdx) => {
      const baseTime = 3 + lyricIdx * 5.5;
      const basePitch = 60 + Math.floor(Math.random() * 8) - 4; // around middle C
      
      for (let i = 0; i < 4; i++) {
        pitchGuide.push({
          time: baseTime + i,
          pitch: basePitch + (i % 2 === 0 ? 2 : -2)
        });
      }
    });

    return { timedLyrics, pitchGuide, duration, bpm };
  };

  const handleSaveCustomYoutubeSong = () => {
    if (!songTitle.trim() || !songArtist.trim() || !youtubeUrl.trim()) {
      setAddSongError('Preencha todos os campos obrigatórios!');
      return;
    }

    const parsedId = extractYoutubeId(youtubeUrl) || (youtubeUrl.trim().length === 11 ? youtubeUrl.trim() : null);
    if (!parsedId) {
      setAddSongError('Link do YouTube inválido ou ID incorreto!');
      return;
    }

    const { timedLyrics, pitchGuide, duration, bpm } = generateCustomSongData(songTitle, songDifficulty);

    const newSong: Song = {
      id: `custom-yt-${Date.now()}`,
      title: songTitle.trim(),
      artist: songArtist.trim(),
      genre: songGenre.trim() || 'Pop / YouTube',
      difficulty: songDifficulty,
      duration,
      bpm,
      coverUrl: `https://img.youtube.com/vi/${parsedId}/mqdefault.jpg`, // Dynamic cover using YouTube's medium thumbnail!
      youtubeId: parsedId,
      timedLyrics,
      pitchGuide
    };

    const updated = [...songs, newSong];
    setSongs(updated);

    // Persist custom songs to localStorage
    const customOnly = updated.filter((s: Song) => !SONGS_CATALOG.some(cat => cat.id === s.id));
    localStorage.setItem('spotlight_songs', safeStringify(customOnly));

    // Persist custom song to Supabase DB
    fetch('/api/songs/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: safeStringify(newSong)
    }).catch(e => console.error("Error saving song to DB", e));

    // Clear and close
    setYoutubeUrl('');
    setSongTitle('');
    setSongArtist('');
    setSongDifficulty('Medium');
    setSongGenre('Pop / Rock');
    setAddSongError('');
    setShowAddYoutubeModal(false);
    triggerToastMessage('Música adicionada com sucesso!');
  };

  const handleRemoveSong = (songId: string) => {
    if (activeSong && activeSong.id === songId) {
      setActiveSong(null);
    }

    const updated = songs.filter(s => s.id !== songId);
    setSongs(updated);

    // Save custom songs to localStorage
    const customOnly = updated.filter((s: Song) => !SONGS_CATALOG.some(cat => cat.id === s.id));
    localStorage.setItem('spotlight_songs', safeStringify(customOnly));

    // Delete custom song from Supabase DB
    if (!SONGS_CATALOG.some(cat => cat.id === songId)) {
      fetch(`/api/songs/custom/${encodeURIComponent(songId)}`, {
        method: 'DELETE'
      }).catch(e => console.error("Error deleting song from DB", e));
    }

    // Persist deleted default songs
    if (SONGS_CATALOG.some(cat => cat.id === songId)) {
      try {
        const deletedSaved = localStorage.getItem('spotlight_deleted_songs');
        const deletedIds = deletedSaved ? JSON.parse(deletedSaved) : [];
        if (Array.isArray(deletedIds)) {
          if (!deletedIds.includes(songId)) {
            deletedIds.push(songId);
            localStorage.setItem('spotlight_deleted_songs', safeStringify(deletedIds));
          }
        }
      } catch (e) {
        console.error("Error storing deleted song", e);
      }
    }

    triggerToastMessage('Música removida com sucesso!');
  };

  const handleRestoreSongs = () => {
    localStorage.removeItem('spotlight_deleted_songs');
    
    // Load custom songs again
    const saved = localStorage.getItem('spotlight_songs');
    let customOnly: Song[] = [];
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        customOnly = parsed.filter((s: Song) => !SONGS_CATALOG.some(cat => cat.id === s.id));
      } catch (e) {
        console.error("Error parsing saved custom songs during restore", e);
      }
    }

    setSongs([...SONGS_CATALOG, ...customOnly]);
    triggerToastMessage('Catálogo de músicas padrão restaurado!');
  };

  const handleAddCompetitor = async (e: FormEvent) => {
    e.preventDefault();
    if (!compName.trim()) {
      setCompError('Por favor, informe o nome do competidor.');
      return;
    }

    const selectedSong = songs.find(s => s.id === compSongId) || songs[0];
    const botCount = scores.filter(entry => entry.id.startsWith("bot-") || !entry.isPlayer).length;
    if (botCount >= 10) {
      setCompError('Limite máximo de 10 competidores atingido!');
      return;
    }

    try {
      const response = await fetch('/api/competitors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: compName,
          score: compScore,
          songId: selectedSong?.id || "unknown",
          songTitle: selectedSong?.title || "Custom Song",
          tier: compTier,
          level: compLevel,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        if (data.success && Array.isArray(data.leaderboard)) {
          setScores(data.leaderboard);
          setCompName('');
          setCompError('');
          triggerToastMessage('Competidor adicionado!');
        }
      } else {
        setCompError(data.error || 'Erro ao adicionar competidor.');
      }
    } catch (e) {
      console.error(e);
      setCompError('Erro ao conectar com o servidor.');
    }
  };

  const handleDeleteCompetitor = async (id: string) => {
    try {
      const response = await fetch(`/api/competitors/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (response.ok && data.success && Array.isArray(data.leaderboard)) {
        setScores(data.leaderboard);
        triggerToastMessage('Competidor removido!');
      }
    } catch (e) {
      console.error(e);
      triggerToastMessage('Erro ao remover competidor.');
    }
  };

  // Global game preferences
  const [microphoneVolume, setMicrophoneVolume] = useState<number>(() => {
    const saved = localStorage.getItem('spotlight_mic_volume');
    return saved ? Number(saved) : 80;
  });
  const [echoEnabled, setEchoEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('spotlight_echo_enabled');
    return saved ? saved === 'true' : true;
  });

  // Load progress from database
  const loadUserProgress = async (username: string) => {
    if (!username || username.trim() === "") return;
    try {
      const response = await fetch(`/api/progress/${encodeURIComponent(username)}`);
      if (!response.ok) {
        console.warn(`Server returned status ${response.status} for user progress fetch.`);
        return;
      }
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await response.json();
        if (data.success && data.progress) {
          setUserProgress(data.progress);
          setNewName(data.progress.username);
        }
      }
    } catch (e) {
      console.error("Could not fetch user progress from DB", e);
    }
  };

  // Sync state with localstorage and Supabase DB
  useEffect(() => {
    localStorage.setItem('spotlight_progress', safeStringify(userProgress));

    const saveProgressToDb = async () => {
      try {
        await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: safeStringify(userProgress)
        });
      } catch (e) {
        console.error("Could not save progress to DB", e);
      }
    };

    // Debounce to avoid flooding the backend with rapid updates
    const timer = setTimeout(saveProgressToDb, 1000);
    return () => clearTimeout(timer);
  }, [userProgress]);

  useEffect(() => {
    localStorage.setItem('spotlight_mic_volume', String(microphoneVolume));
  }, [microphoneVolume]);

  useEffect(() => {
    localStorage.setItem('spotlight_echo_enabled', String(echoEnabled));
  }, [echoEnabled]);

  // Fetch world scores on mount
  const fetchLeaderboard = async () => {
    try {
      const response = await fetch('/api/scores');
      const data = await response.json();
      if (Array.isArray(data)) {
        setScores(data);
      }
    } catch (e) {
      console.error("Could not fetch rankings", e);
    }
  };

  // Fetch world scores and initial database sync on mount
  const fetchInitialData = async () => {
    try {
      // 1. Fetch rankings
      await fetchLeaderboard();

      // 2. Fetch custom songs from Supabase DB
      const songsRes = await fetch('/api/songs/custom');
      if (songsRes.ok) {
        const contentType = songsRes.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const customSongs = await songsRes.json();
          if (Array.isArray(customSongs) && customSongs.length > 0) {
            setSongs(prev => {
              // Merge default catalog and custom songs, preventing duplicates
              const baseCatalog = prev.filter(s => !customSongs.some(c => c.id === s.id));
              return [...baseCatalog, ...customSongs];
            });
          }
        }
      }

      // 3. Fetch user progress from Supabase DB
      const currentUsername = userProgress.username;
      if (currentUsername && currentUsername.trim() !== "") {
        await loadUserProgress(currentUsername);
      }

      // 4. Fetch crew members from Supabase DB
      await fetchCrew();
    } catch (e) {
      console.error("Could not fetch initial data from Supabase", e);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Handler when a game ends
  const handleFinishGame = async (score: number, accuracy: number, maxCombo: number, judgeReviews: Judge[]) => {
    const xpGained = Math.round(score / 50 + accuracy * 5);
    let newXp = userProgress.xp + xpGained;
    let newLevel = userProgress.level;
    let leveledUp = false;

    if (newXp >= userProgress.nextLevelXp) {
      newXp = newXp - userProgress.nextLevelXp;
      newLevel = newLevel + 1;
      leveledUp = true;
    }

    // Determine achievement unlocks
    const updatedAchievements = userProgress.achievements.map(ach => {
      if (ach.id === 'ach-1' && score >= 1000000 && !ach.unlocked) {
        return { ...ach, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
      }
      if (ach.id === 'ach-2' && judgeReviews.every(r => r.flipped) && !ach.unlocked) {
        return { ...ach, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
      }
      if (ach.id === 'ach-3' && newLevel >= 50 && !ach.unlocked) {
        return { ...ach, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
      }
      if (ach.id === 'ach-4' && maxCombo >= 30 && !ach.unlocked) {
        return { ...ach, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
      }
      return ach;
    });

    // Check tier rank progression
    let currentTier = userProgress.tier;
    if (newLevel >= 45) currentTier = "Grandmaster";
    else if (newLevel >= 35) currentTier = "Platinum Tier";
    else if (newLevel >= 25) currentTier = "Gold Tier";
    else if (newLevel >= 15) currentTier = "Silver Tier";

    const updatedProgress: UserProgress = {
      ...userProgress,
      level: newLevel,
      xp: newXp,
      tier: currentTier,
      wins: userProgress.wins + (score >= 600000 ? 1 : 0),
      highScore: Math.max(userProgress.highScore, score),
      achievements: updatedAchievements
    };

    setUserProgress(updatedProgress);

    if (leveledUp) {
      setLevelUpAlert({ level: newLevel, oldLevel: userProgress.level });
    }

    // Submit score to central leaderboard
    try {
      const songTitleName = activeSong?.title || 'Unknown Track';
      
      // Save last performance to states
      setLastJudgeReviews(judgeReviews);
      setLastSongName(songTitleName);
      setLastScore(score);
      setLastAccuracy(accuracy);
      setLastCombo(maxCombo);

      // Save to localStorage
      localStorage.setItem('spotlight_last_reviews', safeStringify(judgeReviews));
      localStorage.setItem('spotlight_last_song', songTitleName);
      localStorage.setItem('spotlight_last_score', score.toString());
      localStorage.setItem('spotlight_last_accuracy', accuracy.toString());
      localStorage.setItem('spotlight_last_combo', maxCombo.toString());

      const isPlayerSinger = selectedSingerId === 'player';
      const competitorSinger = isPlayerSinger ? null : scores.find(s => s.id === selectedSingerId);

      const response = await fetch('/api/scores/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: safeStringify({
          id: isPlayerSinger ? undefined : selectedSingerId,
          username: isPlayerSinger ? userProgress.username : (competitorSinger?.username || 'Competidor'),
          score,
          combo: maxCombo,
          accuracy,
          songId: activeSong?.id || 'unknown',
          songTitle: songTitleName,
          tier: isPlayerSinger ? currentTier : (competitorSinger?.tier || 'Bronze Tier'),
          level: isPlayerSinger ? newLevel : (competitorSinger?.level || 1),
          avatarUrl: isPlayerSinger 
            ? (userProgress.unlockedItems.find(i => i.equipped && i.category === 'gear')?.imageUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80')
            : (competitorSinger?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'),
          isPlayer: isPlayerSinger
        })
      });

      const data = await response.json();
      if (data && data.leaderboard) {
        setScores(data.leaderboard);
      }
    } catch (e) {
      console.error("Score submission error", e);
    }

    // Sync settings states back from game session
    const savedVol = localStorage.getItem('spotlight_mic_volume');
    if (savedVol) setMicrophoneVolume(Number(savedVol));
    const savedEcho = localStorage.getItem('spotlight_echo_enabled');
    if (savedEcho) setEchoEnabled(savedEcho === 'true');

    // Go to mentorship tab to see personalized coach feedback
    setActiveSong(null);
    setCurrentTab('mentoria');
  };

  // Equip visual gear
  const handleEquipItem = (itemId: string) => {
    const updatedSkins = userProgress.unlockedItems.map(item => {
      if (item.id === itemId) {
        return { ...item, equipped: true };
      }
      // If equipping same category item, unequip other
      const clickedItem = userProgress.unlockedItems.find(i => i.id === itemId);
      if (clickedItem && item.category === clickedItem.category) {
        return { ...item, equipped: false };
      }
      return item;
    });

    setUserProgress(prev => ({
      ...prev,
      unlockedItems: updatedSkins
    }));
  };

  // Profile update handler
  const handleUpdateProfile = () => {
    if (!newName.trim()) return;
    setUserProgress(prev => ({
      ...prev,
      username: newName
    }));
    setShowProfileModal(false);
  };

  const activeEquippedSkinUrl = userProgress.unlockedItems.find(i => i.equipped && i.category === 'gear')?.imageUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80';

  return (
    <div className="w-full min-h-screen bg-[#0d0f18] text-[#dfe2f3] relative">
      
      {/* If singing, render gameplay screen full screen */}
      {activeSong ? (
        <GameScreen 
          song={activeSong} 
          userProgress={userProgress}
          onFinishGame={handleFinishGame}
          onClose={() => {
            setActiveSong(null);
            const savedVol = localStorage.getItem('spotlight_mic_volume');
            if (savedVol) setMicrophoneVolume(Number(savedVol));
            const savedEcho = localStorage.getItem('spotlight_echo_enabled');
            if (savedEcho) setEchoEnabled(savedEcho === 'true');
          }}
          selectedSingerId={selectedSingerId}
          scores={scores}
          isDuelMode={isDuelMode}
          duelCompetitorId={duelCompetitorId}
          initialMicVolume={microphoneVolume}
          initialEchoEnabled={echoEnabled}
        />
      ) : (
        <div className="flex">
          {/* Main persistent Sidebar navigation */}
          <Sidebar 
            currentTab={currentTab} 
            setCurrentTab={setCurrentTab} 
            userProgress={userProgress}
            onGoLive={() => {
              // Trigger song select in Lobby tab or open lobby tab
              setCurrentTab('arena');
              const playBtn = document.querySelector('button[class*="QUERO"]');
              if (playBtn) (playBtn as any).click();
            }}
            onOpenProfile={() => setShowProfileModal(true)}
          />

          {/* Core scrollable content area */}
          <main className="flex-grow pl-0 lg:pl-64 pt-16 lg:pt-0 pb-24 lg:pb-12 min-h-screen">
            <div className="p-4 md:p-6">
              
              {/* Home / Lobby Tab */}
              {currentTab === 'arena' && (
                <Lobby 
                  userProgress={userProgress} 
                  onSelectSong={setActiveSong}
                  onNavigateToTab={setCurrentTab}
                  songs={songs}
                  scores={scores}
                  onRemoveSong={handleRemoveSong}
                  selectedSingerId={selectedSingerId}
                  onSelectSinger={setSelectedSingerId}
                  isDuelMode={isDuelMode}
                  onToggleDuelMode={setIsDuelMode}
                  duelCompetitorId={duelCompetitorId}
                  onSelectDuelCompetitor={setDuelCompetitorId}
                  friendsList={friendsList}
                  onAddFriend={handleAddFriend}
                  onRemoveFriend={handleRemoveFriend}
                />
              )}

              {/* Dedicated My Songs Tab */}
              {currentTab === 'my-songs' && (
                <div className="w-full max-w-5xl mx-auto py-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                      <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                        <Music className="w-8 h-8 text-[#e60000]" />
                        Biblioteca de Músicas
                      </h1>
                      <p className="text-xs text-[#e9bcb5] mt-1.5">Escolha qualquer faixa premium do catálogo ou adicione sua favorita do YouTube!</p>
                    </div>
                    
                    <div className="flex gap-2.5 shrink-0">
                      {SONGS_CATALOG.some(cat => !songs.some(s => s.id === cat.id)) && (
                        <button
                          onClick={handleRestoreSongs}
                          className="px-4 py-2.5 bg-[#1b1f2c] text-[#e9bcb5] hover:text-white border border-[#ffb4a8]/15 font-black text-xs uppercase tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                          title="Restaurar todas as músicas padrão do jogo"
                        >
                          <RotateCcw className="w-4 h-4 text-[#e9bcb5]" />
                          Restaurar Padrões
                        </button>
                      )}
                      <button
                        onClick={() => setShowAddYoutubeModal(true)}
                        className="px-4 py-2.5 bg-[#00e3fd] text-[#111422] font-black text-xs uppercase tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,227,253,0.3)] shrink-0"
                      >
                        <Plus className="w-4.5 h-4.5 text-[#111422]" />
                        Adicionar do YouTube
                      </button>
                    </div>
                  </div>
 
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {songs.map(song => (
                      <div key={song.id} className="bg-[#1b1f2c]/65 border border-[#ffb4a8]/10 rounded-2xl p-4 flex gap-5 group relative overflow-hidden">
                        <div className="w-28 h-28 rounded-xl overflow-hidden shrink-0 relative bg-[#111422]">
                          <img className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" src={song.coverUrl} alt={song.title} />
                          {song.youtubeId && (
                            <div className="absolute top-2 right-2 bg-red-600 p-1.5 rounded-full shadow-lg z-10 flex items-center justify-center">
                              <Youtube className="w-3.5 h-3.5 text-white fill-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-grow flex flex-col justify-between overflow-hidden">
                          <div>
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest mb-1 bg-[#111422] ${
                              song.difficulty === 'Easy' ? 'text-green-400 border border-green-500/10' :
                              song.difficulty === 'Medium' ? 'text-yellow-400 border border-yellow-500/10' :
                              'text-red-400 border border-red-500/10'
                            }`}>
                              {song.difficulty}
                            </span>
                            <h3 className="font-extrabold text-white text-base truncate group-hover:text-[#00e3fd] transition-colors">{song.title}</h3>
                            <p className="text-xs text-[#e9bcb5] truncate leading-tight mt-0.5">{song.artist} • {song.genre}</p>
                          </div>
                          
                          <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                            <span className="text-[10px] font-mono text-[#e9bcb5]/40">{song.bpm} BPM • 1:00</span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleRemoveSong(song.id)}
                                className="px-3 py-1.5 bg-[#111422] hover:bg-red-600/95 text-[#e9bcb5]/50 hover:text-white text-xs font-black rounded-lg transition-all cursor-pointer border border-[#ffb4a8]/10"
                                title="Remover música"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setActiveSong(song)}
                                className="px-4 py-1.5 bg-[#e60000] text-white text-xs font-black rounded-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                              >
                                CANTAR
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mentoria de IA Tab */}
              {currentTab === 'mentoria' && (
                <Mentorship
                  lastJudgeReviews={lastJudgeReviews}
                  lastSongName={lastSongName}
                  lastScore={lastScore}
                  lastAccuracy={lastAccuracy}
                  lastCombo={lastCombo}
                  onNavigateToTab={setCurrentTab}
                />
              )}

              {/* Career Tab */}
              {currentTab === 'career' && (
                <Career 
                  userProgress={userProgress} 
                  onEquipItem={handleEquipItem} 
                  scores={scores}
                />
              )}

              {/* Loja de Skins Tab */}
              {currentTab === 'store' && (
                <div className="w-full max-w-5xl mx-auto py-6">
                  <div className="mb-8">
                    <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                      <Sparkles className="w-8 h-8 text-[#00e3fd]" />
                      Loja de Skins
                    </h1>
                    <p className="text-xs text-[#e9bcb5] mt-1.5">Personalize seu avatar do perfil para brilhar ainda mais sob as luzes do palco.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                    {/* Skin Card 1 */}
                    <div className="p-4 rounded-2xl bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 flex flex-col justify-between">
                      <div>
                        <div className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-[#ffb4a8]/5">
                          <img className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1543157145-f78c636d023d?w=300&auto=format&fit=crop&q=80" alt="Cyber Microphone" />
                        </div>
                        <h3 className="font-extrabold text-sm text-white truncate">Mic Vintage de Ouro</h3>
                        <p className="text-xs text-[#e9bcb5] mt-1 line-clamp-2">Um microfone dourado reluzente perfeito para baladas e performances nostálgicas.</p>
                      </div>
                      <button 
                        onClick={() => {
                          const newItem: UnlockedItem = {
                            id: 'store-1',
                            name: 'Mic Vintage de Ouro',
                            category: 'gear',
                            description: 'Um microfone dourado reluzente perfeito para baladas e performances nostálgicas.',
                            equipped: false,
                            imageUrl: 'https://images.unsplash.com/photo-1543157145-f78c636d023d?w=300&auto=format&fit=crop&q=80'
                          };
                          if (userProgress.unlockedItems.find(i => i.id === 'store-1')) return;
                          setUserProgress(prev => ({
                            ...prev,
                            unlockedItems: [...prev.unlockedItems, newItem]
                          }));
                          setCurrentTab('career');
                        }}
                        disabled={!!userProgress.unlockedItems.find(i => i.id === 'store-1')}
                        className={`w-full py-2.5 mt-4 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                          userProgress.unlockedItems.find(i => i.id === 'store-1')
                            ? 'bg-[#111422] text-[#e9bcb5]/40 border border-[#ffb4a8]/5'
                            : 'bg-[#00e3fd] text-[#111422] hover:scale-105 active:scale-95'
                        }`}
                      >
                        {userProgress.unlockedItems.find(i => i.id === 'store-1') ? 'Já Desbloqueado' : 'Desbloquear Grátis'}
                      </button>
                    </div>

                    {/* Skin Card 2 */}
                    <div className="p-4 rounded-2xl bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 flex flex-col justify-between">
                      <div>
                        <div className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-[#ffb4a8]/5">
                          <img className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80" alt="Future Glasses" />
                        </div>
                        <h3 className="font-extrabold text-sm text-white truncate">Visor Holográfico S4</h3>
                        <p className="text-xs text-[#e9bcb5] mt-1 line-clamp-2">Exiba as letras diretamente no seu campo visual com esse óculos cyberpunk.</p>
                      </div>
                      <button 
                        onClick={() => {
                          const newItem: UnlockedItem = {
                            id: 'store-2',
                            name: 'Visor Holográfico S4',
                            category: 'gear',
                            description: 'Exiba as letras diretamente no seu campo visual com esse óculos cyberpunk.',
                            equipped: false,
                            imageUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=300&auto=format&fit=crop&q=80'
                          };
                          if (userProgress.unlockedItems.find(i => i.id === 'store-2')) return;
                          setUserProgress(prev => ({
                            ...prev,
                            unlockedItems: [...prev.unlockedItems, newItem]
                          }));
                          setCurrentTab('career');
                        }}
                        disabled={!!userProgress.unlockedItems.find(i => i.id === 'store-2')}
                        className={`w-full py-2.5 mt-4 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                          userProgress.unlockedItems.find(i => i.id === 'store-2')
                            ? 'bg-[#111422] text-[#e9bcb5]/40 border border-[#ffb4a8]/5'
                            : 'bg-[#00e3fd] text-[#111422] hover:scale-105 active:scale-95'
                        }`}
                      >
                        {userProgress.unlockedItems.find(i => i.id === 'store-2') ? 'Já Desbloqueado' : 'Desbloquear Grátis'}
                      </button>
                    </div>

                    {/* Skin Card 3 */}
                    <div className="p-4 rounded-2xl bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 flex flex-col justify-between">
                      <div>
                        <div className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-[#ffb4a8]/5">
                          <img className="w-full h-full object-cover" src="https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=300&auto=format&fit=crop&q=80" alt="Cyber Backpack" />
                        </div>
                        <h3 className="font-extrabold text-sm text-white truncate">Mochila Subwoofer</h3>
                        <p className="text-xs text-[#e9bcb5] mt-1 line-clamp-2">Sinta a batida em suas costas com graves de tremer quarteirões.</p>
                      </div>
                      <button 
                        onClick={() => {
                          const newItem: UnlockedItem = {
                            id: 'store-3',
                            name: 'Mochila Subwoofer',
                            category: 'gear',
                            description: 'Sinta a batida em suas costas com graves de tremer quarteirões.',
                            equipped: false,
                            imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=300&auto=format&fit=crop&q=80'
                          };
                          if (userProgress.unlockedItems.find(i => i.id === 'store-3')) return;
                          setUserProgress(prev => ({
                            ...prev,
                            unlockedItems: [...prev.unlockedItems, newItem]
                          }));
                          setCurrentTab('career');
                        }}
                        disabled={!!userProgress.unlockedItems.find(i => i.id === 'store-3')}
                        className={`w-full py-2.5 mt-4 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer transition-all ${
                          userProgress.unlockedItems.find(i => i.id === 'store-3')
                            ? 'bg-[#111422] text-[#e9bcb5]/40 border border-[#ffb4a8]/5'
                            : 'bg-[#00e3fd] text-[#111422] hover:scale-105 active:scale-95'
                        }`}
                      >
                        {userProgress.unlockedItems.find(i => i.id === 'store-3') ? 'Já Desbloqueado' : 'Desbloquear Grátis'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Leaderboard Rankings Charts Tab */}
              {currentTab === 'charts' && (
                <Leaderboard 
                  scores={scores} 
                  currentUsername={userProgress.username} 
                />
              )}

              {/* Adjusts Settings Tab */}
              {currentTab === 'settings' && (
                <div className="w-full max-w-2xl mx-auto py-6 space-y-6">
                  <div className="mb-4">
                    <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                      <Settings className="w-8 h-8 text-[#e60000]" />
                      Ajustes e Hardware
                    </h1>
                    <p className="text-xs text-[#e9bcb5] mt-1.5">Configure suas preferências de áudio, microfone e gerencie seu perfil.</p>
                  </div>

                  {/* Settings Main Controls Card */}
                  <div className="bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 rounded-3xl p-6 space-y-6 shadow-2xl">
                    {/* Username Adjust */}
                    <div>
                      <label className="text-xs font-black uppercase tracking-wider text-[#e9bcb5]/60 mb-2 block font-mono">Nome de Cantor</label>
                      <div className="flex gap-3">
                        <input 
                          type="text" 
                          value={newName}
                          onChange={e => setNewName(e.target.value)}
                          className="flex-1 bg-[#111422] border border-[#ffb4a8]/15 text-sm text-white rounded-xl px-4 py-2.5 focus:outline-none focus:border-[#00e3fd]"
                        />
                        <button
                          onClick={() => {
                            if (!newName.trim()) return;
                            setUserProgress(prev => ({ ...prev, username: newName }));
                            triggerToastMessage("Nome atualizado!");
                          }}
                          className="px-5 bg-[#00e3fd] text-[#111422] font-black text-xs uppercase tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>

                    <hr className="border-white/5" />

                    {/* Microphone volume bar */}
                    <div>
                      <div className="flex justify-between items-center mb-2 text-xs font-black uppercase tracking-wider text-[#e9bcb5]/60 font-mono">
                        <span>Volume do Microfone</span>
                        <span className="text-white font-mono">{microphoneVolume}%</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <Volume2 className="w-5 h-5 text-[#e9bcb5]/50" />
                        <input 
                          type="range" 
                          min="0" 
                          max="100" 
                          value={microphoneVolume}
                          onChange={e => setMicrophoneVolume(Number(e.target.value))}
                          className="flex-1 h-1.5 bg-[#111422] rounded-lg appearance-none cursor-pointer accent-[#00e3fd]"
                        />
                      </div>
                    </div>

                    <hr className="border-white/5" />

                    {/* Echo toggle toggle */}
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-extrabold text-sm text-white leading-tight">Retorno de Eco de Estúdio</h4>
                        <p className="text-xs text-[#e9bcb5] mt-0.5">Adiciona uma reverberação suave ao retorno de áudio dos fones.</p>
                      </div>
                      <button
                        onClick={() => setEchoEnabled(!echoEnabled)}
                        className={`w-12 h-6.5 rounded-full p-1 transition-colors ${
                          echoEnabled ? 'bg-[#00e3fd]' : 'bg-[#111422] border border-[#ffb4a8]/10'
                        }`}
                      >
                        <div className={`w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                          echoEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}></div>
                      </button>
                    </div>

                    <hr className="border-white/5" />

                    {/* Competitors Management Section */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-[#00e3fd]" />
                          Gerenciamento de Competidores (Máx 10)
                        </h3>
                        <span className="text-[10px] font-mono font-bold bg-[#00e3fd]/10 text-[#00e3fd] px-2.5 py-1 rounded-full border border-[#00e3fd]/20">
                          {scores.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length} / 10 Cadastrados
                        </span>
                      </div>
                      <p className="text-xs text-[#e9bcb5] mb-5">Adicione ou remova cantores virtuais no Ranking Global do jogo.</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                        {/* Competitor Form */}
                        <form onSubmit={handleAddCompetitor} className="space-y-4 bg-[#111422]/60 p-4 border border-[#ffb4a8]/5 rounded-2xl">
                          <div>
                            <label className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Nome do Competidor</label>
                            <input 
                              type="text" 
                              placeholder="Ex: Cantora Sideral"
                              value={compName}
                              onChange={e => setCompName(e.target.value)}
                              className="w-full bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-3.5 py-2 focus:outline-none focus:border-[#00e3fd]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Pontuação</label>
                              <input 
                                type="number" 
                                min="1000"
                                max="100000"
                                value={compScore}
                                onChange={e => setCompScore(Number(e.target.value))}
                                className="w-full bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-3.5 py-2 focus:outline-none focus:border-[#00e3fd]"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Nível</label>
                              <input 
                                type="number" 
                                min="1"
                                max="100"
                                value={compLevel}
                                onChange={e => setCompLevel(Number(e.target.value))}
                                className="w-full bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-3.5 py-2 focus:outline-none focus:border-[#00e3fd]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Música</label>
                              <select 
                                value={compSongId || (songs[0]?.id || '')} 
                                onChange={e => setCompSongId(e.target.value)}
                                className="w-full bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-[#00e3fd] cursor-pointer"
                              >
                                {songs.map(s => (
                                  <option key={s.id} value={s.id} className="bg-[#171b28]">
                                    {s.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Patamar / Liga</label>
                              <select 
                                value={compTier} 
                                onChange={e => setCompTier(e.target.value)}
                                className="w-full bg-[#111422] border border-[#ffb4a8]/15 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-[#00e3fd] cursor-pointer"
                              >
                                <option value="Bronze Tier" className="bg-[#171b28]">Bronze Tier</option>
                                <option value="Silver Tier" className="bg-[#171b28]">Silver Tier</option>
                                <option value="Gold Tier" className="bg-[#171b28]">Gold Tier</option>
                                <option value="Platinum Tier" className="bg-[#171b28]">Platinum Tier</option>
                                <option value="Grandmaster" className="bg-[#171b28]">Grandmaster</option>
                              </select>
                            </div>
                          </div>

                          {compError && (
                            <p className="text-red-500 text-[11px] font-semibold">{compError}</p>
                          )}

                          <button
                            type="submit"
                            disabled={scores.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length >= 10}
                            className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                              scores.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length >= 10
                                ? 'bg-white/5 border border-white/10 text-white/30 cursor-not-allowed'
                                : 'bg-[#00e3fd] text-[#111422] hover:scale-105 active:scale-95 shadow-[0_0_10px_rgba(0,227,253,0.2)]'
                            }`}
                          >
                            <Plus className="w-4 h-4" />
                            Adicionar Competidor
                          </button>
                        </form>

                        {/* Competitors List */}
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                          {scores.filter(e => e.id.startsWith("bot-") || !e.isPlayer).length > 0 ? (
                            scores.filter(e => e.id.startsWith("bot-") || !e.isPlayer).map(comp => (
                              <div key={comp.id} className="flex items-center justify-between p-2.5 bg-[#111422]/40 border border-[#ffb4a8]/5 rounded-xl hover:bg-[#111422]/80 transition-colors">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img 
                                    src={comp.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                                    className="w-8 h-8 rounded-full border border-[#ffb4a8]/10 object-cover"
                                    alt={comp.username}
                                  />
                                  <div className="truncate">
                                    <h4 className="font-bold text-xs text-white leading-tight truncate">{comp.username}</h4>
                                    <p className="text-[10px] text-[#e9bcb5]/40 leading-none mt-0.5">Lv. {comp.level} • {comp.tier}</p>
                                    <p className="text-[9px] text-[#00e3fd] leading-none mt-0.5 font-mono truncate">{comp.songTitle}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="font-mono text-xs font-bold text-white pr-1">
                                    {comp.score.toLocaleString()}
                                  </span>
                                  <button
                                    onClick={() => handleDeleteCompetitor(comp.id)}
                                    className="p-1.5 text-[#e9bcb5]/55 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                                    title="Remover competidor"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="py-12 text-center">
                              <p className="text-xs text-[#e9bcb5]/30 font-mono">Sem competidores virtuais ativos.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* YouTube Songs Management Card */}
                  <div className="bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 rounded-3xl p-6 space-y-6 shadow-2xl">
                    <div>
                      <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                        <Youtube className="w-5 h-5 text-red-600 fill-red-600" />
                        Cadastro de Músicas do YouTube
                      </h3>
                      <p className="text-xs text-[#e9bcb5] mt-1">
                        Cadastre novos vídeos/links do YouTube para torná-los faixas de karaokê jogáveis com pontuação e visualizador de palco!
                      </p>
                    </div>

                    <div className="space-y-4 bg-[#111422]/60 p-4 border border-[#ffb4a8]/5 rounded-2xl">
                      {/* URL Input */}
                      <div>
                        <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">
                          Link ou ID do Vídeo do YouTube <span className="text-[#e60000]">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <Link2 className="h-4 w-4 text-[#e9bcb5]/40" />
                          </div>
                          <input 
                            type="text" 
                            placeholder="Ex: https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                            value={youtubeUrl}
                            onChange={e => {
                              setYoutubeUrl(e.target.value);
                              setAddSongError('');
                            }}
                            className="w-full bg-[#111422] border border-[#ffb4a8]/15 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                          />
                        </div>
                      </div>

                      {/* Interactive Video Thumbnail Preview if URL is set */}
                      {(() => {
                        const vidId = extractYoutubeId(youtubeUrl) || (youtubeUrl.trim().length === 11 ? youtubeUrl.trim() : null);
                        if (vidId) {
                          return (
                            <div className="bg-[#111422] border border-[#ffb4a8]/10 rounded-xl p-3 flex gap-4 items-center">
                              <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-black border border-white/5">
                                <img 
                                  className="w-full h-full object-cover" 
                                  src={`https://img.youtube.com/vi/${vidId}/mqdefault.jpg`} 
                                  alt="Previsualização" 
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    (e.target as any).src = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&auto=format&fit=crop&q=80';
                                  }}
                                />
                              </div>
                              <div className="overflow-hidden">
                                <span className="text-[8px] font-black text-[#00e3fd] uppercase tracking-wider font-mono">Vídeo Identificado</span>
                                <h4 className="text-xs font-bold text-white truncate leading-tight mt-0.5">ID: {vidId}</h4>
                                <p className="text-[10px] text-[#e9bcb5]/40 truncate">Os frames e o áudio serão carregados no player do palco.</p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Title */}
                        <div>
                          <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">
                            Título da Música <span className="text-[#e60000]">*</span>
                          </label>
                          <input 
                            type="text" 
                            placeholder="Ex: Never Gonna Give You Up"
                            value={songTitle}
                            onChange={e => {
                              setSongTitle(e.target.value);
                              setAddSongError('');
                            }}
                            className="w-full bg-[#111422] border border-[#ffb4a8]/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                          />
                        </div>

                        {/* Artist */}
                        <div>
                          <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">
                            Artista / Banda <span className="text-[#e60000]">*</span>
                          </label>
                          <input 
                            type="text" 
                            placeholder="Ex: Rick Astley"
                            value={songArtist}
                            onChange={e => {
                              setSongArtist(e.target.value);
                              setAddSongError('');
                            }}
                            className="w-full bg-[#111422] border border-[#ffb4a8]/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Difficulty */}
                        <div>
                          <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">
                            Dificuldade Vocal
                          </label>
                          <select 
                            value={songDifficulty}
                            onChange={e => setSongDifficulty(e.target.value as any)}
                            className="w-full bg-[#111422] border border-[#ffb4a8]/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#00e3fd] cursor-pointer"
                          >
                            <option value="Easy">Fácil (Easy)</option>
                            <option value="Medium">Médio (Medium)</option>
                            <option value="Hard">Difícil (Hard)</option>
                          </select>
                        </div>

                        {/* Genre */}
                        <div>
                          <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">
                            Gênero Musical
                          </label>
                          <input 
                            type="text" 
                            placeholder="Ex: Pop, Rock, Metal, Samba"
                            value={songGenre}
                            onChange={e => setSongGenre(e.target.value)}
                            className="w-full bg-[#111422] border border-[#ffb4a8]/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                          />
                        </div>
                      </div>

                      {addSongError && (
                        <p className="text-red-500 text-[11px] font-semibold">⚠️ {addSongError}</p>
                      )}

                      <button
                        onClick={handleSaveCustomYoutubeSong}
                        className="w-full py-2.5 rounded-xl bg-[#00e3fd] text-[#111422] font-black text-xs uppercase tracking-wider hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(0,227,253,0.2)]"
                      >
                        <Plus className="w-4 h-4" />
                        Cadastrar Música
                      </button>
                    </div>

                    {/* Registered Custom Songs List */}
                    <div>
                      <h4 className="font-extrabold text-xs text-white uppercase tracking-wider text-[#e9bcb5]/60 mb-3 block font-mono">
                        Músicas Customizadas Cadastradas
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                        {songs.filter(s => s.id.startsWith('custom-yt-') || (s.youtubeId && !SONGS_CATALOG.some(cat => cat.id === s.id))).length > 0 ? (
                          songs.filter(s => s.id.startsWith('custom-yt-') || (s.youtubeId && !SONGS_CATALOG.some(cat => cat.id === s.id))).map(song => (
                            <div key={song.id} className="flex items-center justify-between p-2 bg-[#111422]/40 border border-[#ffb4a8]/5 rounded-xl hover:bg-[#111422]/80 transition-colors">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-black border border-[#ffb4a8]/10">
                                  <img 
                                    className="w-full h-full object-cover" 
                                    src={song.coverUrl} 
                                    alt={song.title} 
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      (e.target as any).src = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&auto=format&fit=crop&q=80';
                                    }}
                                  />
                                </div>
                                <div className="truncate">
                                  <h5 className="font-bold text-xs text-white leading-tight truncate">{song.title}</h5>
                                  <p className="text-[10px] text-[#e9bcb5]/40 leading-none mt-0.5 truncate">{song.artist}</p>
                                  <span className="inline-block mt-1 text-[8px] font-mono px-1 bg-[#1b1f2c] rounded text-[#00e3fd]">
                                    {song.difficulty} • {song.genre}
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => handleRemoveSong(song.id)}
                                className="p-1.5 text-[#e9bcb5]/55 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer shrink-0 ml-2"
                                title="Remover música do YouTube"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="col-span-2 py-8 text-center bg-[#111422]/20 border border-dashed border-[#ffb4a8]/10 rounded-2xl">
                            <p className="text-xs text-[#e9bcb5]/30 font-mono">Nenhuma música do YouTube cadastrada ainda.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </main>
        </div>
      )}

      {/* Profile Edit Dialog Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-[#171b28] border border-[#ffb4a8]/20 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-6">
            <h3 className="text-lg font-black text-white uppercase tracking-tight mb-1">Editar Perfil de Cantor</h3>
            <p className="text-xs text-[#e9bcb5] mb-5">Escolha o codinome com o qual você subirá no palco das audições.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-2 uppercase">Codinome</label>
                <input 
                  type="text" 
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#00e3fd]"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleUpdateProfile}
                  className="flex-1 py-3 bg-[#00e3fd] text-[#111422] font-black text-xs uppercase tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  Salvar Alterações
                </button>
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="px-5 py-3 bg-[#1b1f2c] border border-[#ffb4a8]/10 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl hover:bg-[#1b1f2c]/80 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Level Up Celebration Screen */}
      {levelUpAlert && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-lg p-4 animate-fadeIn">
          <div className="text-center max-w-md p-8 rounded-3xl bg-[#111422] border-2 border-[#00e3fd] shadow-[0_0_50px_rgba(0,227,253,0.35)] relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-[#00e3fd]/20 blur-3xl rounded-full"></div>
            <Sparkles className="w-16 h-16 text-yellow-400 mx-auto mb-4 animate-pulse" />
            <h1 className="text-4xl font-black text-white uppercase tracking-tight text-shadow-[0_0_15px_rgba(0,227,253,0.4)]">LEVEL UP!</h1>
            <p className="text-xs text-[#00e3fd] uppercase tracking-widest font-mono font-bold mt-1">Carreira em Evolução</p>

            <div className="flex items-center justify-center gap-6 my-6">
              <span className="text-xl font-bold text-gray-500 font-mono">NÍVEL {levelUpAlert.oldLevel}</span>
              <div className="w-8 h-0.5 bg-[#e9bcb5]/15"></div>
              <span className="text-4xl font-black text-[#00e3fd] font-mono animate-bounce">NÍVEL {levelUpAlert.level}</span>
            </div>

            <p className="text-xs text-[#e9bcb5] leading-relaxed mb-6">
              Parabéns! Sua voz ressoou na arena inteira e você desbloqueou novos multiplicadores de combo e slots de skins exclusivas!
            </p>

            <button
              onClick={() => setLevelUpAlert(null)}
              className="w-full py-3 bg-[#e60000] text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(230,0,0,0.3)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              Continuar Jornada
            </button>
          </div>
        </div>
      )}

      {/* YouTube Custom Song Modal */}
      {showAddYoutubeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn">
          <div className="bg-[#171b28] border border-[#ffb4a8]/20 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 border-b border-[#ffb4a8]/10 bg-[#1b1f2c]/40 shrink-0">
              <h3 className="text-lg font-black text-white uppercase tracking-tight flex items-center gap-2">
                <Youtube className="w-5 h-5 text-red-600 fill-red-600" />
                Adicionar Música do YouTube
              </h3>
              <p className="text-xs text-[#e9bcb5] mt-1">Conecte qualquer áudio/vídeo do YouTube ao sistema de pontuação e ao visualizador de palco do jogo!</p>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-grow">
              {addSongError && (
                <div className="bg-red-950/40 border border-red-500/20 text-red-400 text-xs py-2.5 px-3.5 rounded-xl font-medium">
                  ⚠️ {addSongError}
                </div>
              )}

              {/* URL Input */}
              <div>
                <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Link ou ID do Vídeo do YouTube <span className="text-[#e60000]">*</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Link2 className="h-4 w-4 text-[#e9bcb5]/40" />
                  </div>
                  <input 
                    type="text" 
                    placeholder="Ex: https://www.youtube.com/watch?v=dQw4w9WgXcQ"
                    value={youtubeUrl}
                    onChange={e => {
                      setYoutubeUrl(e.target.value);
                      setAddSongError('');
                    }}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                  />
                </div>
              </div>

              {/* Interactive Video Thumbnail Preview if URL is set */}
              {(() => {
                const vidId = extractYoutubeId(youtubeUrl) || (youtubeUrl.trim().length === 11 ? youtubeUrl.trim() : null);
                if (vidId) {
                  return (
                    <div className="bg-[#111422] border border-[#ffb4a8]/5 rounded-xl p-3 flex gap-4 items-center animate-slideUp">
                      <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-black border border-white/5">
                        <img 
                          className="w-full h-full object-cover" 
                          src={`https://img.youtube.com/vi/${vidId}/mqdefault.jpg`} 
                          alt="Previsualização" 
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.target as any).src = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&auto=format&fit=crop&q=80';
                          }}
                        />
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-[8px] font-black text-[#00e3fd] uppercase tracking-wider font-mono">Vídeo Identificado</span>
                        <h4 className="text-xs font-bold text-white truncate leading-tight mt-0.5">ID: {vidId}</h4>
                        <p className="text-[10px] text-[#e9bcb5]/40 truncate">Os frames e o áudio serão carregados no player do palco.</p>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="grid grid-cols-2 gap-4">
                {/* Title */}
                <div>
                  <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Título da Música <span className="text-[#e60000]">*</span></label>
                  <input 
                    type="text" 
                    placeholder="Ex: Never Gonna Give You Up"
                    value={songTitle}
                    onChange={e => {
                      setSongTitle(e.target.value);
                      setAddSongError('');
                    }}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                  />
                </div>

                {/* Artist */}
                <div>
                  <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Artista / Banda <span className="text-[#e60000]">*</span></label>
                  <input 
                    type="text" 
                    placeholder="Ex: Rick Astley"
                    value={songArtist}
                    onChange={e => {
                      setSongArtist(e.target.value);
                      setAddSongError('');
                    }}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Difficulty */}
                <div>
                  <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Dificuldade Vocal</label>
                  <select 
                    value={songDifficulty}
                    onChange={e => setSongDifficulty(e.target.value as any)}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#00e3fd]"
                  >
                    <option value="Easy">Fácil (Easy)</option>
                    <option value="Medium">Médio (Medium)</option>
                    <option value="Hard">Difícil (Hard)</option>
                  </select>
                </div>

                {/* Genre */}
                <div>
                  <label className="text-[10px] font-mono tracking-widest text-[#e9bcb5]/55 block mb-1.5 uppercase">Gênero Musical</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Pop, Rock, Anime, Synth"
                    value={songGenre}
                    onChange={e => setSongGenre(e.target.value)}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-[#e9bcb5]/20 focus:outline-none focus:border-[#00e3fd]"
                  />
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-6 border-t border-[#ffb4a8]/10 bg-[#1b1f2c]/40 flex gap-3 shrink-0">
              <button
                onClick={handleSaveCustomYoutubeSong}
                className="flex-grow py-3 bg-[#00e3fd] text-[#111422] font-black text-xs uppercase tracking-wider rounded-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-[0_0_15px_rgba(0,227,253,0.3)]"
              >
                Salvar na Biblioteca
              </button>
              <button
                onClick={() => {
                  setShowAddYoutubeModal(false);
                  setAddSongError('');
                  setYoutubeUrl('');
                  setSongTitle('');
                  setSongArtist('');
                }}
                className="px-5 py-3 bg-[#1b1f2c] border border-[#ffb4a8]/10 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl hover:bg-[#1b1f2c]/80 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Utility to create micro feedback toasts
function triggerToastMessage(msg: string) {
  const t = document.createElement('div');
  t.className = 'fixed top-6 right-6 z-[200] bg-green-500 text-white font-bold text-xs uppercase px-4 py-2 rounded-xl shadow-lg border border-green-400/20 animate-slideUp';
  t.innerText = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

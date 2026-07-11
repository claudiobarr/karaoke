import { useState, useEffect } from 'react';
import { Mic, Users, Play, Search, Flame, Award, Star, MessageSquare, Trash2, UserPlus, Plus } from 'lucide-react';
import { Song, UserProgress, LeaderboardEntry, Friend } from '../types';
import { SONGS_CATALOG } from '../songsData';

interface LobbyProps {
  userProgress: UserProgress;
  onSelectSong: (song: Song) => void;
  onNavigateToTab: (tab: string) => void;
  songs?: Song[];
  scores?: LeaderboardEntry[];
  onRemoveSong?: (songId: string) => void;
  selectedSingerId: string;
  onSelectSinger: (id: string) => void;
  isDuelMode?: boolean;
  onToggleDuelMode?: (enabled: boolean) => void;
  duelCompetitorId?: string | null;
  onSelectDuelCompetitor?: (id: string | null) => void;
  friendsList?: Friend[];
  onAddFriend?: (name: string, avatarUrl?: string) => void;
  onRemoveFriend?: (id: string) => void;
}

export default function Lobby({ 
  userProgress, 
  onSelectSong, 
  onNavigateToTab, 
  songs = SONGS_CATALOG, 
  scores = [], 
  onRemoveSong,
  selectedSingerId,
  onSelectSinger,
  isDuelMode = false,
  onToggleDuelMode,
  duelCompetitorId = null,
  onSelectDuelCompetitor,
  friendsList = [],
  onAddFriend,
  onRemoveFriend
}: LobbyProps) {
  const [showSongModal, setShowSongModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [activeChatFriend, setActiveChatFriend] = useState<Friend | null>(null);
  const [chatMessages, setChatMessages] = useState<{[key: string]: {sender: string, text: string, time: string}[]}>({});
  const [newMsgText, setNewMsgText] = useState('');
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendAvatar, setNewFriendAvatar] = useState('');

  // Simulated live audience view counts that tick up or down
  const [audience1, setAudience1] = useState(12400);
  const [audience2, setAudience2] = useState(2100);

  useEffect(() => {
    const interval = setInterval(() => {
      setAudience1(prev => prev + Math.floor(Math.random() * 41) - 20);
      setAudience2(prev => prev + Math.floor(Math.random() * 11) - 5);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    if (onAddFriend) {
      onAddFriend(newFriendName.trim(), newFriendAvatar.trim() || undefined);
      setNewFriendName('');
      setNewFriendAvatar('');
      setShowAddFriend(false);
    }
  };

  const handleOpenChat = (friend: Friend) => {
    setActiveChatFriend(friend);
    if (!chatMessages[friend.id]) {
      // Set some initial funny chat messages
      setChatMessages(prev => ({
        ...prev,
        [friend.id]: [
          { sender: friend.name, text: `E aí ${userProgress.username}! Preparado para o palco hoje?`, time: '16:10' },
          { sender: 'Você', text: `Com certeza! Minhas cordas vocais estão calibradas!`, time: '16:11' },
          { sender: friend.name, text: `Quero ver você bater meu recorde na "Chasing the Echoes" hein! 🔥`, time: '16:12' }
        ]
      }));
    }
  };

  const handleSendChatMessage = () => {
    if (!newMsgText.trim() || !activeChatFriend) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { sender: 'Você', text: newMsgText, time: timeStr };

    setChatMessages(prev => ({
      ...prev,
      [activeChatFriend.id]: [...(prev[activeChatFriend.id] || []), userMsg]
    }));
    setNewMsgText('');

    // Trigger auto reply after 1.5s
    setTimeout(() => {
      const responses = [
        "Incrível! Vá para a arena e mostre para os técnicos!",
        "Massa! Estou assistindo sua transmissão ao vivo, manda bala!",
        "Arrebenta no microfone! Se o Carlinhos Brown ou o Lulu Santos virarem a cadeira, você ganha!",
        "Muito bom! Deixa o combo carregar pra pontuação ir pras nuvens!",
        "Boa sorte!"
      ];
      const replyText = responses[Math.floor(Math.random() * responses.length)];
      const botMsg = { sender: activeChatFriend.name, text: replyText, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      setChatMessages(prev => ({
        ...prev,
        [activeChatFriend.id]: [...(prev[activeChatFriend.id] || []), botMsg]
      }));
    }, 1500);
  };

  const filteredSongs = songs.filter(song => {
    const matchesSearch = song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          song.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          song.genre.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = selectedDifficulty === 'All' || song.difficulty === selectedDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  // Get unique competitor bot/custom singers by username
  const competitorsMap = new Map<string, LeaderboardEntry>();
  scores.forEach(e => {
    if (e.id && (e.id.startsWith("bot-") || !e.isPlayer)) {
      if (!competitorsMap.has(e.username)) {
        competitorsMap.set(e.username, e);
      }
    }
  });
  const competitors = Array.from(competitorsMap.values());

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col items-center justify-center py-6">
      {/* Hero Heading */}
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tighter uppercase mb-3 font-sans">
          O <span className="text-[#e60000] text-shadow-[0_0_15px_rgba(230,0,0,0.6)]">Palco</span>
        </h1>
        <p className="text-lg text-[#e9bcb5] max-w-xl mx-auto">Sua jornada rumo ao topo do estrelato mundial começa bem aqui.</p>
      </div>

      {/* Active Singer Selection Section */}
      <div className="w-full max-w-3xl px-4 mb-10 bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-3 bg-red-600/10 rounded-bl-2xl border-l border-b border-[#ffb4a8]/10">
          <span className="text-[9px] font-mono font-bold tracking-widest text-[#00e3fd]">DEFINIR QUEM CANTA</span>
        </div>
        
        <h3 className="text-md font-extrabold text-white uppercase tracking-tight flex items-center gap-2 mb-1.5">
          <Users className="w-5 h-5 text-[#00e3fd]" />
          Quem subirá ao palco para cantar?
        </h3>
        <p className="text-xs text-[#e9bcb5] mb-4">Escolha você mesmo ou selecione um dos competidores cadastrados para cantar e registrar sua pontuação!</p>

        {/* Scrollable list of singers */}
        <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
          {/* Main Player Card */}
          <button
            onClick={() => onSelectSinger('player')}
            className={`flex items-center gap-3 p-3 rounded-2xl border shrink-0 transition-all duration-300 ${
              selectedSingerId === 'player'
                ? 'bg-[#e60000]/15 border-[#e60000] shadow-[0_0_15px_rgba(230,0,0,0.25)] scale-102'
                : 'bg-[#111422]/60 border-[#ffb4a8]/5 hover:bg-[#111422]/90 hover:border-[#ffb4a8]/20'
            }`}
          >
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80" 
                className="w-10 h-10 rounded-full object-cover border border-[#e9bcb5]/10"
                alt="Você"
              />
              {selectedSingerId === 'player' && (
                <div className="absolute -top-1 -right-1 bg-[#e60000] text-white rounded-full p-0.5 border border-white">
                  <Mic className="w-2.5 h-2.5" />
                </div>
              )}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xs text-white">Você ({userProgress.username})</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 bg-yellow-500/10 text-yellow-400 rounded-full border border-yellow-500/15">Sua Vez</span>
              </div>
              <p className="text-[10px] text-[#e9bcb5]/50 mt-0.5">Nível {userProgress.level} • {userProgress.tier}</p>
            </div>
          </button>

          {/* Competitor cards */}
          {competitors.map(comp => {
            const isSelected = selectedSingerId === comp.id;
            return (
              <button
                key={comp.id}
                onClick={() => onSelectSinger(comp.id)}
                className={`flex items-center gap-3 p-3 rounded-2xl border shrink-0 transition-all duration-300 ${
                  isSelected
                    ? 'bg-[#e60000]/15 border-[#e60000] shadow-[0_0_15px_rgba(230,0,0,0.25)] scale-102'
                    : 'bg-[#111422]/60 border-[#ffb4a8]/5 hover:bg-[#111422]/90 hover:border-[#ffb4a8]/20'
                }`}
              >
                <div className="relative">
                  <img 
                    src={comp.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                    className="w-10 h-10 rounded-full object-cover border border-[#e9bcb5]/10"
                    alt={comp.username}
                  />
                  {isSelected && (
                    <div className="absolute -top-1 -right-1 bg-[#e60000] text-white rounded-full p-0.5 border border-white">
                      <Mic className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs text-white">{comp.username}</span>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 bg-[#00e3fd]/10 text-[#00e3fd] rounded-full border border-[#00e3fd]/15">Competidor</span>
                  </div>
                  <p className="text-[10px] text-[#e9bcb5]/50 mt-0.5">Nível {comp.level} • {comp.tier}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Duel Mode Options - Only available when singing as yourself */}
        {selectedSingerId === 'player' && onToggleDuelMode && onSelectDuelCompetitor && (
          <div className="mt-5 pt-5 border-t border-[#ffb4a8]/10 space-y-4 animate-slideUp">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">⚔️</span>
                <div>
                  <h4 className="text-xs font-black text-white uppercase tracking-wider">Modo Duelo Competitivo</h4>
                  <p className="text-[10px] text-[#e9bcb5]/60">Compare sua pontuação e afinação em tempo real com barra de vida de disputa!</p>
                </div>
              </div>
              
              {/* Nice switch toggle */}
              <button
                onClick={() => {
                  const nextVal = !isDuelMode;
                  onToggleDuelMode(nextVal);
                  // Default competitor selection if none is active
                  if (nextVal && !duelCompetitorId && competitors.length > 0) {
                    onSelectDuelCompetitor(competitors[0].id);
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isDuelMode ? 'bg-[#00e3fd]' : 'bg-[#111422]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isDuelMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {isDuelMode && (
              <div className="space-y-2 animate-fadeIn">
                <span className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/40 block uppercase">SELECIONE SEU ADVERSÁRIO:</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pb-1">
                  {competitors.map(comp => {
                    const isSelected = duelCompetitorId === comp.id;
                    return (
                      <button
                        key={`duel-${comp.id}`}
                        onClick={() => onSelectDuelCompetitor(comp.id)}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all duration-300 text-center ${
                          isSelected
                            ? 'bg-[#00e3fd]/10 border-[#00e3fd] shadow-[0_0_12px_rgba(0,227,253,0.2)]'
                            : 'bg-[#111422]/40 border-[#ffb4a8]/5 hover:bg-[#111422]/80'
                        }`}
                      >
                        <img 
                          src={comp.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                          className="w-7 h-7 rounded-full object-cover border border-[#e9bcb5]/10"
                          alt={comp.username}
                          referrerPolicy="no-referrer"
                        />
                        <div className="w-full min-w-0">
                          <span className="font-extrabold text-[9px] text-white block truncate leading-tight">{comp.username}</span>
                          <span className="text-[7px] font-mono text-[#00e3fd] leading-none block mt-0.5">{comp.tier}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Central Interactive Spotlight Button */}
      <div className="relative mb-14 group">
        <div className="absolute inset-0 bg-[#e60000]/15 blur-[120px] rounded-full animate-pulse"></div>
        <button 
          onClick={() => setShowSongModal(true)}
          className="relative w-64 h-64 md:w-72 md:h-72 rounded-full border-4 border-[#e60000] bg-[#1b1f2c]/40 backdrop-blur-3xl flex flex-col items-center justify-center text-[#e60000] hover:scale-105 active:scale-95 transition-all duration-500 overflow-hidden shadow-[0_0_50px_rgba(230,0,0,0.4)] cursor-pointer select-none group"
        >
          {/* Inner pulsating gradient glow */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#e60000]/20 to-transparent opacity-60"></div>
          
          <Mic className="w-20 h-20 text-[#e60000] mb-4 group-hover:scale-110 transition-transform duration-500" />
          <span className="text-2xl font-black uppercase tracking-tighter text-center leading-tight text-white group-hover:text-[#00e3fd] transition-colors">
            QUERO<br />VOCÊ
          </span>
          <span className="text-[10px] uppercase font-bold text-[#e9bcb5]/50 tracking-widest mt-2 group-hover:text-[#e9bcb5] transition-colors">
            Aperte para Cantar
          </span>
        </button>
      </div>

      {/* Bento Grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full px-4">
        {/* Live Arena Rooms */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex justify-between items-end">
            <h2 className="text-xl font-bold text-[#dfe2f3] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#e60000] animate-pulse"></span>
              Salas de Competição Ao Vivo
            </h2>
            <button 
              onClick={() => onNavigateToTab('my-songs')}
              className="text-[#00e3fd] text-xs font-semibold hover:underline"
            >
              Ver Todas as Músicas
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Live Room Card 1 */}
            <div 
              onClick={() => setShowSongModal(true)}
              className="bg-[#1b1f2c]/60 border border-[#ffb4a8]/10 hover:border-[#e60000]/40 rounded-2xl p-4 flex gap-4 group cursor-pointer transition-all duration-300 shadow-lg"
            >
              <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 relative">
                <img 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=200&auto=format&fit=crop&q=80" 
                  alt="Stage Neon" 
                />
                <div className="absolute top-1.5 left-1.5 bg-[#e60000] text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest animate-pulse">
                  Live
                </div>
              </div>
              <div className="flex flex-col justify-between overflow-hidden">
                <div>
                  <h4 className="font-bold text-[#dfe2f3] group-hover:text-[#e60000] transition-colors truncate">Finais Globais: Top 10</h4>
                  <p className="text-xs text-[#e9bcb5] truncate">Compita e suba no ranking mundial agora!</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4.5 h-4.5 text-[#00e3fd]" />
                  <span className="text-xs text-[#00e3fd] font-medium font-mono">{(audience1 / 1000).toFixed(1)}k assistindo</span>
                </div>
              </div>
            </div>

            {/* Live Room Card 2 */}
            <div 
              onClick={() => setShowSongModal(true)}
              className="bg-[#1b1f2c]/60 border border-[#ffb4a8]/10 hover:border-[#e60000]/40 rounded-2xl p-4 flex gap-4 group cursor-pointer transition-all duration-300 shadow-lg"
            >
              <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 relative">
                <img 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                  src="https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=200&auto=format&fit=crop&q=80" 
                  alt="Jazz Mic" 
                />
                <div className="absolute top-1.5 left-1.5 bg-[#e60000] text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest">
                  Live
                </div>
              </div>
              <div className="flex flex-col justify-between overflow-hidden">
                <div>
                  <h4 className="font-bold text-[#dfe2f3] group-hover:text-[#e60000] transition-colors truncate">Clube de Jazz Acústico</h4>
                  <p className="text-xs text-[#e9bcb5] truncate">Vozes calmas e vibratos elegantes.</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4.5 h-4.5 text-[#00e3fd]" />
                  <span className="text-xs text-[#00e3fd] font-medium font-mono">{(audience2 / 1000).toFixed(1)}k assistindo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Competitor Rankings List */}
          <div className="mt-6">
            <div className="flex justify-between items-end mb-4">
              <h2 className="text-xl font-bold text-[#dfe2f3] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#00e3fd]" />
                Ranking de Competidores
              </h2>
              <button 
                onClick={() => onNavigateToTab('charts')}
                className="text-[#00e3fd] text-xs font-semibold hover:underline flex items-center gap-1"
              >
                Ver Placar Completo &rarr;
              </button>
            </div>

            <div className="bg-[#1b1f2c]/60 border border-[#ffb4a8]/10 rounded-2xl overflow-hidden shadow-lg">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-[#111422] text-[9px] font-mono text-[#e9bcb5]/40 uppercase tracking-widest font-black">
                <div className="col-span-2 text-center">POS</div>
                <div className="col-span-6 sm:col-span-4">CANTOR</div>
                <div className="col-span-3 hidden sm:block text-center">MÚSICA</div>
                <div className="col-span-4 sm:col-span-3 text-right">PONTUAÇÃO</div>
              </div>

              {/* Entries */}
              <div className="divide-y divide-[#ffb4a8]/5">
                {scores.length > 0 ? (
                  scores.slice(0, 5).map((entry, index) => {
                    const rank = index + 1;
                    const isPlayer = entry.username === userProgress.username;
                    return (
                      <div 
                        key={entry.id}
                        className={`grid grid-cols-12 gap-2 items-center px-4 py-3 transition-all ${
                          isPlayer 
                            ? 'bg-[#00e3fd]/5 border-l-3 border-[#00e3fd]' 
                            : 'hover:bg-[#1b1f2c]/40'
                        }`}
                      >
                        {/* Rank Position Icon */}
                        <div className="col-span-2 flex justify-center">
                          {rank === 1 ? (
                            <span className="text-base" title="1º Lugar">🥇</span>
                          ) : rank === 2 ? (
                            <span className="text-base" title="2º Lugar">🥈</span>
                          ) : rank === 3 ? (
                            <span className="text-base" title="3º Lugar">🥉</span>
                          ) : (
                            <span className="font-mono text-xs font-extrabold text-[#e9bcb5]/40">{rank}</span>
                          )}
                        </div>

                        {/* Avatar & Username */}
                        <div className="col-span-6 sm:col-span-4 flex items-center gap-2.5 min-w-0">
                          <img 
                            className={`w-8 h-8 rounded-full object-cover shrink-0 ${
                              isPlayer ? 'border border-[#00e3fd] p-0.5' : 'border border-[#ffb4a8]/10'
                            }`} 
                            src={entry.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                            alt={entry.username} 
                          />
                          <div className="overflow-hidden">
                            <h4 className={`font-bold text-xs truncate ${isPlayer ? 'text-[#00e3fd]' : 'text-white'}`}>
                              {entry.username}
                            </h4>
                            <p className="text-[9px] text-[#e9bcb5]/40 leading-none mt-0.5">Nível {entry.level} • {entry.tier}</p>
                          </div>
                        </div>

                        {/* Song Title */}
                        <div className="col-span-3 hidden sm:block text-center overflow-hidden">
                          <span className="text-xs text-[#dfe2f3] font-semibold truncate block" title={entry.songTitle}>
                            {entry.songTitle}
                          </span>
                        </div>

                        {/* Score, combo and accuracy info */}
                        <div className="col-span-4 sm:col-span-3 text-right">
                          <span className="text-xs font-black text-white font-mono block">
                            {entry.score.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-[#00e3fd] font-mono mt-0.5 block">
                            {entry.accuracy}% Acc • x{entry.combo}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-xs text-[#e9bcb5]/50">Nenhum placar registrado ainda.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Crew Sidebar */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <h2 className="text-xl font-bold text-[#dfe2f3]">Sua Crew (Amigos)</h2>

          {/* Form to add friend */}
          <div className="bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 rounded-2xl p-4">
            {!showAddFriend ? (
              <button
                onClick={() => setShowAddFriend(true)}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-[#00e3fd]/10 hover:bg-[#00e3fd]/20 text-[#00e3fd] border border-[#00e3fd]/20 font-bold text-xs transition-all uppercase tracking-wider"
              >
                <UserPlus className="w-4 h-4" />
                Adicionar à Crew
              </button>
            ) : (
              <form onSubmit={handleAddFriendSubmit} className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-[#ffb4a8]/5">
                  <h4 className="text-xs font-black text-white uppercase tracking-tight">Novo Crew Member</h4>
                  <button 
                    type="button" 
                    onClick={() => setShowAddFriend(false)}
                    className="text-xs text-[#e9bcb5] hover:text-white"
                  >
                    Cancelar
                  </button>
                </div>
                <div>
                  <label className="block text-[10px] text-[#e9bcb5]/60 uppercase font-mono mb-1">Nome / Apelido</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: RockStar_99"
                    value={newFriendName}
                    onChange={e => setNewFriendName(e.target.value)}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-lg py-1.5 px-3 text-xs text-white focus:outline-none focus:border-[#00e3fd]/60 transition-colors placeholder:text-[#e9bcb5]/30"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#e9bcb5]/60 uppercase font-mono mb-1">URL do Avatar (Opcional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={newFriendAvatar}
                    onChange={e => setNewFriendAvatar(e.target.value)}
                    className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-lg py-1.5 px-3 text-xs text-white focus:outline-none focus:border-[#00e3fd]/60 transition-colors placeholder:text-[#e9bcb5]/30"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-[#00e3fd] hover:bg-[#00e3fd]/80 text-[#111422] font-black text-xs transition-all uppercase tracking-wider"
                >
                  Confirmar Cadastro
                </button>
              </form>
            )}
          </div>

          <div className="bg-[#1b1f2c]/60 border border-[#ffb4a8]/10 rounded-2xl divide-y divide-[#ffb4a8]/5 overflow-hidden shadow-lg">
            {friendsList.length > 0 ? (
              friendsList.map(friend => (
                <div 
                  key={friend.id}
                  onClick={() => handleOpenChat(friend)}
                  className="p-3.5 flex items-center gap-3 hover:bg-[#1b1f2c]/90 transition-all duration-200 cursor-pointer group"
                >
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-full border p-0.5 ${friend.online ? 'border-[#00e3fd]' : 'border-gray-500'} overflow-hidden`}>
                      <img className="w-full h-full object-cover rounded-full" src={friend.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} alt={friend.name} />
                    </div>
                    {friend.online && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#1b1f2c]"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-[#dfe2f3] truncate group-hover:text-[#00e3fd] transition-colors">{friend.name}</p>
                    <p className="text-xs text-[#e9bcb5] truncate">{friend.status}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenChat(friend);
                      }}
                      className="p-1.5 rounded-lg text-[#e9bcb5] hover:text-[#00e3fd] hover:bg-[#00e3fd]/10 transition-all"
                      title="Chat"
                    >
                      <MessageSquare className="w-4.5 h-4.5" />
                    </button>
                    {onRemoveFriend && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFriend(friend.id);
                        }}
                        className="p-1.5 rounded-lg text-[#e9bcb5] hover:text-red-500 hover:bg-red-500/10 transition-all"
                        title="Remover Amigo"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-xs text-[#e9bcb5]/40">
                Sua crew está vazia. Adicione novos amigos acima!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Song Selection Modal */}
      {showSongModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
          <div className="bg-[#171b28] border border-[#ffb4a8]/20 rounded-3xl w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(0,227,253,0.15)] max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#ffb4a8]/10 flex justify-between items-center bg-[#111422]">
              <div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">Selecione sua Faixa</h3>
                <p className="text-xs text-[#e9bcb5]">Escolha uma música para subir ao palco e impressionar os técnicos.</p>
              </div>
              <button 
                onClick={() => setShowSongModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#1b1f2c] hover:bg-[#e60000] text-[#e9bcb5] hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-4 bg-[#1b1f2c]/50 border-b border-[#ffb4a8]/5 flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#e9bcb5]/50" />
                <input 
                  type="text" 
                  placeholder="Pesquisar por música, artista ou gênero..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-[#00e3fd]/60 transition-colors placeholder:text-[#e9bcb5]/30"
                />
              </div>
              <div className="flex gap-1.5">
                {(['All', 'Easy', 'Medium', 'Hard'] as const).map(difficulty => (
                  <button
                    key={difficulty}
                    onClick={() => setSelectedDifficulty(difficulty)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      selectedDifficulty === difficulty
                        ? 'bg-[#00e3fd] text-[#111422]'
                        : 'bg-[#111422] text-[#e9bcb5] hover:bg-[#1b1f2c]'
                    }`}
                  >
                    {difficulty === 'All' ? 'Todos' : difficulty}
                  </button>
                ))}
              </div>
            </div>

            {/* Songs List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredSongs.length > 0 ? (
                filteredSongs.map(song => (
                  <div 
                    key={song.id}
                    className="p-3 rounded-2xl bg-[#1b1f2c]/40 border border-[#ffb4a8]/5 hover:border-[#00e3fd]/40 flex items-center gap-4 group transition-all"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 relative">
                      <img className="w-full h-full object-cover" src={song.coverUrl} alt={song.title} />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-6 h-6 text-white fill-white" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-white text-sm group-hover:text-[#00e3fd] transition-colors truncate">{song.title}</h4>
                      <p className="text-xs text-[#e9bcb5] truncate">{song.artist} • {song.genre}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                          song.difficulty === 'Easy' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                          song.difficulty === 'Medium' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                          'bg-red-500/10 text-red-400 border border-red-500/20'
                        }`}>
                          {song.difficulty}
                        </span>
                        <p className="text-[10px] text-[#e9bcb5]/40 mt-1">{song.bpm} BPM</p>
                      </div>
                      <div className="flex gap-2">
                        {onRemoveSong && (
                          <button 
                            onClick={() => {
                              onRemoveSong(song.id);
                            }}
                            className="bg-[#111422] hover:bg-red-600/90 text-[#e9bcb5]/60 hover:text-white p-2.5 rounded-xl border border-[#ffb4a8]/10 hover:border-red-600/30 transition-all cursor-pointer"
                            title="Remover música"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            onSelectSong(song);
                            setShowSongModal(false);
                          }}
                          className="bg-[#e60000] text-white p-2.5 rounded-xl hover:scale-105 active:scale-95 hover:bg-red-600 transition-all cursor-pointer"
                          title="Cantar"
                        >
                          <Play className="w-4 h-4 fill-white text-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center">
                  <p className="text-[#e9bcb5]/60 text-sm">Nenhuma música encontrada para sua pesquisa.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Chat Overlay */}
      {activeChatFriend && (
        <div className="fixed bottom-4 right-4 z-[90] w-80 h-96 bg-[#171b28] border border-[#ffb4a8]/20 rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-slideUp">
          {/* Chat Header */}
          <div className="p-3 bg-[#111422] border-b border-[#ffb4a8]/10 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <img className="w-8 h-8 rounded-full object-cover border border-[#00e3fd]" src={activeChatFriend.avatarUrl} alt={activeChatFriend.name} />
              <div>
                <h4 className="font-bold text-xs text-white leading-none">{activeChatFriend.name}</h4>
                <p className="text-[10px] text-[#00e3fd] mt-0.5">Online</p>
              </div>
            </div>
            <button 
              onClick={() => setActiveChatFriend(null)}
              className="text-[#e9bcb5] hover:text-white font-bold"
            >
              ✕
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#0a0e1a]/80">
            {(chatMessages[activeChatFriend.id] || []).map((msg, idx) => {
              const isUser = msg.sender === 'Você';
              return (
                <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-xl p-2.5 text-xs ${
                    isUser 
                      ? 'bg-[#00e3fd]/15 text-[#dfe2f3] border border-[#00e3fd]/20 rounded-tr-none' 
                      : 'bg-[#1b1f2c]/70 text-[#dfe2f3] border border-[#ffb4a8]/5 rounded-tl-none'
                  }`}>
                    <p className="leading-relaxed">{msg.text}</p>
                    <span className="block text-[8px] text-[#e9bcb5]/40 text-right mt-1">{msg.time}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chat Input */}
          <div className="p-2 border-t border-[#ffb4a8]/10 bg-[#111422] flex gap-2">
            <input 
              type="text" 
              placeholder="Digite sua mensagem..."
              value={newMsgText}
              onChange={e => setNewMsgText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendChatMessage()}
              className="flex-1 bg-[#171b28] border border-[#ffb4a8]/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#00e3fd]/60"
            />
            <button 
              onClick={handleSendChatMessage}
              className="bg-[#00e3fd] text-[#111422] px-3 py-1.5 rounded-xl text-xs font-bold hover:scale-105 active:scale-95 transition-transform"
            >
              Enviar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

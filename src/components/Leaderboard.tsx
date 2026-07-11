import { useState, useEffect } from 'react';
import { Trophy, Search, Star, Sparkles, Filter, ChevronUp, Clock } from 'lucide-react';
import { LeaderboardEntry } from '../types';

interface LeaderboardProps {
  scores: LeaderboardEntry[];
  currentUsername: string;
}

export default function Leaderboard({ scores, currentUsername }: LeaderboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSongFilter, setSelectedSongFilter] = useState<string>('all');

  // Find unique songs from scores list
  const songOptions = ['all', ...Array.from(new Set(scores.map(s => s.songTitle)))];

  const filteredScores = scores.filter(score => {
    const matchesSearch = score.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSong = selectedSongFilter === 'all' || score.songTitle === selectedSongFilter;
    return matchesSearch && matchesSong;
  });

  return (
    <div className="w-full max-w-5xl mx-auto py-6 px-4">
      {/* Header heading */}
      <div className="mb-8 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center justify-center md:justify-start gap-3">
            <Trophy className="w-8 h-8 text-[#e60000] animate-bounce" />
            Rankings Mundiais
          </h1>
          <p className="text-xs text-[#e9bcb5] mt-1.5">Veja sua classificação em tempo real e dispute o estrelato global contra os melhores.</p>
        </div>
        
        {/* Dynamic global status banner */}
        <div className="flex items-center gap-2 bg-[#e60000]/10 border border-[#e60000]/25 px-4 py-2 rounded-xl">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
          <span className="text-[10px] font-mono font-bold text-[#e60000] uppercase tracking-wider">RANKING EM TEMPO REAL ATIVO</span>
        </div>
      </div>

      {/* Filter panel & Search board */}
      <div className="p-4 rounded-2xl bg-[#1b1f2c]/55 border border-[#ffb4a8]/10 flex flex-col md:flex-row gap-3.5 mb-6 shadow-xl">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[#e9bcb5]/40" />
          <input 
            type="text" 
            placeholder="Pesquisar cantor..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-[#111422] border border-[#ffb4a8]/10 rounded-xl py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-[#00e3fd]/60 transition-colors placeholder:text-[#e9bcb5]/30 font-medium"
          />
        </div>

        {/* Filter select */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#e9bcb5]/50 shrink-0" />
          <select
            value={selectedSongFilter}
            onChange={e => setSelectedSongFilter(e.target.value)}
            className="bg-[#111422] border border-[#ffb4a8]/10 text-xs text-[#e9bcb5] rounded-xl py-2 px-3 focus:outline-none focus:border-[#00e3fd]/60 transition-all cursor-pointer font-bold"
          >
            {songOptions.map((songName, idx) => (
              <option key={idx} value={songName}>
                {songName === 'all' ? 'Todas as Músicas' : songName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard Chart List */}
      <div className="bg-[#1b1f2c]/65 border border-[#ffb4a8]/10 rounded-3xl overflow-hidden shadow-2xl">
        {/* Chart Header */}
        <div className="grid grid-cols-12 gap-2 px-4 md:px-6 py-4 border-b border-[#ffb4a8]/10 bg-[#111422] text-[10px] font-mono text-[#e9bcb5]/40 uppercase tracking-widest">
          <div className="col-span-2 text-center">POS</div>
          <div className="col-span-6 sm:col-span-4 pl-2 md:pl-4">CANTOR</div>
          <div className="col-span-3 hidden sm:block text-center">FAIXA</div>
          <div className="col-span-4 sm:col-span-3 text-right">PONTUAÇÃO / ACC</div>
        </div>

        {/* Entries */}
        <div className="divide-y divide-[#ffb4a8]/5">
          {filteredScores.length > 0 ? (
            filteredScores.map((entry, index) => {
              const rank = index + 1;
              const isPlayer = entry.username === currentUsername;
              return (
                <div 
                  key={entry.id}
                  className={`grid grid-cols-12 gap-2 items-center px-4 md:px-6 py-4 transition-all duration-300 ${
                    isPlayer 
                      ? 'bg-[#00e3fd]/5 border-l-4 border-[#00e3fd] shadow-[inset_0_0_20px_rgba(0,227,253,0.03)]' 
                      : 'hover:bg-[#1b1f2c]/40'
                  }`}
                >
                  {/* Position */}
                  <div className="col-span-2 flex justify-center">
                    {rank === 1 ? (
                      <div className="w-8 h-8 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 flex items-center justify-center font-black shadow-[0_0_10px_rgba(234,179,8,0.15)]">
                        🥇
                      </div>
                    ) : rank === 2 ? (
                      <div className="w-8 h-8 rounded-full bg-slate-300/10 border border-slate-300/30 text-slate-300 flex items-center justify-center font-black">
                        🥈
                      </div>
                    ) : rank === 3 ? (
                      <div className="w-8 h-8 rounded-full bg-amber-600/10 border border-amber-600/30 text-amber-600 flex items-center justify-center font-black">
                        🥉
                      </div>
                    ) : (
                      <span className="font-mono text-sm font-bold text-[#e9bcb5]/40">{rank}</span>
                    )}
                  </div>

                  {/* Cantor / Avatar */}
                  <div className="col-span-6 sm:col-span-4 pl-2 md:pl-4 flex items-center gap-3 min-w-0">
                    <img 
                      className={`w-9 h-9 rounded-full object-cover shrink-0 ${
                        isPlayer ? 'border-2 border-[#00e3fd] p-0.5' : 'border border-[#ffb4a8]/10'
                      }`} 
                      src={entry.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                      alt={entry.username} 
                    />
                    <div className="overflow-hidden">
                      <h4 className={`font-extrabold text-sm truncate ${isPlayer ? 'text-[#00e3fd]' : 'text-white'}`}>
                        {entry.username}
                      </h4>
                      <p className="text-[10px] text-[#e9bcb5]/50 leading-none mt-0.5">Nível {entry.level} • {entry.tier}</p>
                    </div>
                  </div>

                  {/* Song Title */}
                  <div className="col-span-3 hidden sm:block text-center overflow-hidden">
                    <span className="text-xs font-bold text-[#dfe2f3] truncate block">{entry.songTitle}</span>
                    <span className="text-[9px] text-[#e9bcb5]/40 font-mono mt-0.5 block">AUDIÇÃO</span>
                  </div>

                  {/* Score & Acc */}
                  <div className="col-span-4 sm:col-span-3 text-right">
                    <span className="text-sm font-black text-white font-mono">{entry.score.toLocaleString()}</span>
                    <div className="flex items-center justify-end gap-1 text-[9px] text-[#00e3fd] font-mono mt-0.5">
                      <span>{entry.accuracy}% ACC</span>
                      <span>•</span>
                      <span>x{entry.combo} Combo</span>
                    </div>
                  </div>

                </div>
              );
            })
          ) : (
            <div className="py-20 text-center">
              <p className="text-[#e9bcb5]/50 text-sm">Nenhum placar registrado para este filtro.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

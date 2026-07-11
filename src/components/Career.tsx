import { useState } from 'react';
import { Award, Check, Sparkles, Sliders, Shield, Star, Lock, Trophy, Users, Target, Mic, Music, TrendingUp } from 'lucide-react';
import { UserProgress, UnlockedItem, Achievement, LeaderboardEntry } from '../types';

interface CareerProps {
  userProgress: UserProgress;
  onEquipItem: (itemId: string) => void;
  scores?: LeaderboardEntry[];
}

export default function Career({ userProgress, onEquipItem, scores = [] }: CareerProps) {
  const [activeTab, setActiveTab] = useState<'badges' | 'skins' | 'ranking'>('ranking');

  // Calculate percentage of next level XP
  const xpPercentage = Math.round((userProgress.xp / userProgress.nextLevelXp) * 100);

  return (
    <div className="w-full max-w-5xl mx-auto py-6 px-4">
      {/* Page Title */}
      <div className="mb-8 text-center md:text-left">
        <h1 className="text-3xl font-black text-white uppercase tracking-tight flex items-center justify-center md:justify-start gap-3">
          <Award className="w-8 h-8 text-[#e60000] animate-pulse" />
          Carreira: Road to the Finale
        </h1>
        <p className="text-xs text-[#e9bcb5] mt-1.5">Acompanhe sua evolução na Temporada 4 e gerencie suas recompensas exclusivas.</p>
      </div>

      {/* Season 4 Level HUD */}
      <div className="bg-[#1b1f2c]/65 border border-[#ffb4a8]/10 rounded-3xl p-6 mb-8 shadow-2xl relative overflow-hidden">
        {/* Decorative ambient background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#00e3fd]/5 blur-3xl rounded-full"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#e60000]/5 blur-3xl rounded-full"></div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="relative">
              {/* Level Circle */}
              <div className="w-20 h-20 rounded-full bg-[#111422] border-4 border-[#e60000] flex flex-col items-center justify-center shadow-[0_0_20px_rgba(230,0,0,0.3)]">
                <span className="text-[10px] font-mono text-[#e9bcb5]/40 leading-none">NÍVEL</span>
                <span className="text-2xl font-black text-white leading-none mt-1">{userProgress.level}</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-yellow-500 rounded-full border-2 border-[#1b1f2c] flex items-center justify-center">
                <Star className="w-3 h-3 text-[#111422] fill-[#111422]" />
              </div>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-white uppercase leading-tight">{userProgress.tier}</h3>
              <p className="text-xs text-[#e9bcb5] mt-1">Acumulando recordes nos palcos globais</p>
            </div>
          </div>

          <div className="flex-1 w-full md:max-w-md">
            <div className="flex justify-between items-end text-xs font-mono text-[#e9bcb5] mb-2">
              <span>{userProgress.xp.toLocaleString()} XP</span>
              <span className="text-[#00e3fd]">{xpPercentage}% para o Nível {userProgress.level + 1}</span>
            </div>
            
            {/* Progress Bar Container */}
            <div className="w-full h-3 bg-[#111422] rounded-full border border-[#ffb4a8]/5 overflow-hidden p-0.5">
              <div 
                className="bg-gradient-to-r from-[#e60000] to-[#00e3fd] h-full rounded-full transition-all duration-500"
                style={{ width: `${xpPercentage}%` }}
              ></div>
            </div>
          </div>

          <div className="text-center bg-[#111422]/60 border border-[#ffb4a8]/5 px-5 py-3 rounded-2xl min-w-[120px]">
            <span className="text-[9px] text-[#e9bcb5]/40 block leading-none font-mono">VITÓRIAS</span>
            <span className="text-2xl font-black text-[#00e3fd] font-mono mt-1.5 block">{userProgress.wins}</span>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex gap-2 mb-6 border-b border-[#ffb4a8]/10 pb-px overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('ranking')}
          className={`px-5 py-3 font-extrabold uppercase text-xs tracking-wider border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'ranking'
              ? 'border-[#00e3fd] text-[#00e3fd]'
              : 'border-transparent text-[#e9bcb5] hover:text-[#dfe2f3]'
          }`}
        >
          Ranking de Competidores
        </button>
        <button
          onClick={() => setActiveTab('badges')}
          className={`px-5 py-3 font-extrabold uppercase text-xs tracking-wider border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'badges'
              ? 'border-[#00e3fd] text-[#00e3fd]'
              : 'border-transparent text-[#e9bcb5] hover:text-[#dfe2f3]'
          }`}
        >
          Conquistas ({userProgress.achievements.filter(a => a.unlocked).length})
        </button>
        <button
          onClick={() => setActiveTab('skins')}
          className={`px-5 py-3 font-extrabold uppercase text-xs tracking-wider border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'skins'
              ? 'border-[#00e3fd] text-[#00e3fd]'
              : 'border-transparent text-[#e9bcb5] hover:text-[#dfe2f3]'
          }`}
        >
          Equipamentos & Skins ({userProgress.unlockedItems.length})
        </button>
      </div>

      {/* Achievements Badges Panel */}
      {activeTab === 'badges' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userProgress.achievements.map((achievement) => (
            <div
              key={achievement.id}
              className={`p-4 rounded-2xl bg-[#1b1f2c]/40 border flex items-center gap-4 transition-all ${
                achievement.unlocked
                  ? 'border-[#00e3fd]/20 hover:border-[#00e3fd]/40 shadow-[0_0_15px_rgba(0,227,253,0.03)]'
                  : 'border-[#ffb4a8]/5 opacity-60'
              }`}
            >
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 ${
                achievement.unlocked
                  ? 'bg-[#00e3fd]/10 text-[#00e3fd] shadow-[0_0_10px_rgba(0,227,253,0.15)]'
                  : 'bg-white/5 text-[#e9bcb5]/40'
              }`}>
                {achievement.unlocked ? (
                  <Sparkles className="w-7 h-7" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-white truncate">{achievement.title}</h4>
                  {achievement.unlocked && (
                    <span className="text-[9px] text-green-400 font-bold bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded font-mono">DESBLOQUEADO</span>
                  )}
                </div>
                <p className="text-xs text-[#e9bcb5] mt-1 pr-4">{achievement.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Unlocked Cosmetics Panel */}
      {activeTab === 'skins' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {userProgress.unlockedItems.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl bg-[#1b1f2c]/40 border flex flex-col justify-between transition-all ${
                item.equipped
                  ? 'border-[#e60000] shadow-[0_0_15px_rgba(230,0,0,0.15)]'
                  : 'border-[#ffb4a8]/5 hover:border-[#ffb4a8]/20'
              }`}
            >
              <div className="mb-4">
                <div className="w-full h-32 rounded-xl bg-[#111422] border border-[#ffb4a8]/5 overflow-hidden flex items-center justify-center relative mb-3">
                  {item.imageUrl ? (
                    <img className="w-full h-full object-cover" src={item.imageUrl} alt={item.name} />
                  ) : (
                    <Shield className="w-10 h-10 text-[#e9bcb5]/20" />
                  )}
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#111422]/90 border border-[#ffb4a8]/15 text-[8px] font-black uppercase tracking-widest text-[#e9bcb5]/60 font-mono">
                    {item.category}
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-white truncate">{item.name}</h4>
                <p className="text-xs text-[#e9bcb5] mt-1 h-8 overflow-hidden line-clamp-2">{item.description}</p>
              </div>

              <button
                onClick={() => onEquipItem(item.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  item.equipped
                    ? 'bg-[#e60000]/10 text-[#e60000] border border-[#e60000]/25'
                    : 'bg-[#00e3fd] text-[#111422] hover:scale-105 active:scale-95 hover:bg-[#00e3fd]/90 font-bold'
                }`}
              >
                {item.equipped ? (
                  <>
                    <Check className="w-4 h-4 text-[#e60000]" />
                    Equipado
                  </>
                ) : (
                  'Equipar Skin'
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Competitors Ranking Panel */}
      {activeTab === 'ranking' && (() => {
        // Build clean ranked list
        const uniqueRankingsMap = new Map<string, LeaderboardEntry>();
        
        scores.forEach(entry => {
          const existing = uniqueRankingsMap.get(entry.username);
          if (!existing || entry.score > existing.score) {
            uniqueRankingsMap.set(entry.username, entry);
          }
        });

        // Ensure current player is included in rankings
        const playerHasScore = Array.from(uniqueRankingsMap.values()).some(e => e.isPlayer);
        if (!playerHasScore) {
          uniqueRankingsMap.set(userProgress.username, {
            id: "player-current",
            username: userProgress.username,
            score: 0,
            combo: 0,
            accuracy: 0,
            songId: "",
            songTitle: "Nenhuma performance",
            tier: userProgress.tier,
            level: userProgress.level,
            avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
            timestamp: new Date().toISOString(),
            isPlayer: true
          });
        }

        // Sort all entries descending by score
        const sortedRankings = Array.from(uniqueRankingsMap.values()).sort((a, b) => b.score - a.score);
        
        // Find leader and player info
        const leader = sortedRankings[0];
        const playerRankIndex = sortedRankings.findIndex(e => e.username === userProgress.username);
        const playerRank = playerRankIndex !== -1 ? playerRankIndex + 1 : sortedRankings.length;
        const totalCompetitors = sortedRankings.filter(e => e.id?.startsWith("bot-") || !e.isPlayer).length;

        return (
          <div className="space-y-6">
            {/* Quick stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Leader stats card */}
              <div className="p-4 rounded-2xl bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 bg-yellow-500/10 rounded-bl-xl">
                  <Trophy className="w-4 h-4 text-yellow-400" />
                </div>
                <img 
                  src={leader?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                  className="w-12 h-12 rounded-full object-cover border border-yellow-500/30"
                  alt="Líder"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <span className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/40 block uppercase">LÍDER DA TEMPORADA</span>
                  <h4 className="font-extrabold text-sm text-white truncate max-w-[150px]">{leader?.username}</h4>
                  <span className="text-xs font-black text-yellow-400 font-mono">{leader?.score.toLocaleString()} PTS</span>
                </div>
              </div>

              {/* Player stats card */}
              <div className="p-4 rounded-2xl bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 bg-[#00e3fd]/10 rounded-bl-xl">
                  <Target className="w-4 h-4 text-[#00e3fd]" />
                </div>
                <img 
                  src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80" 
                  className="w-12 h-12 rounded-full object-cover border border-[#00e3fd]/30"
                  alt="Você"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <span className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/40 block uppercase">SUA CLASSIFICAÇÃO</span>
                  <h4 className="font-extrabold text-sm text-white">{userProgress.username}</h4>
                  <span className="text-xs font-black text-[#00e3fd] font-mono">{playerRank}º Lugar / {sortedRankings.length}º</span>
                </div>
              </div>

              {/* Total competitors card */}
              <div className="p-4 rounded-2xl bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 bg-red-600/10 rounded-bl-xl">
                  <Users className="w-4 h-4 text-[#e60000]" />
                </div>
                <div className="w-12 h-12 rounded-full bg-red-600/10 flex items-center justify-center border border-red-500/20 shrink-0">
                  <Mic className="w-6 h-6 text-[#e60000]" />
                </div>
                <div>
                  <span className="text-[9px] font-mono tracking-widest text-[#e9bcb5]/40 block uppercase">COMPETIDORES</span>
                  <h4 className="font-extrabold text-sm text-white">{totalCompetitors} Cadastrados</h4>
                  <p className="text-[10px] text-[#e9bcb5]/50 mt-0.5">Seletiva oficial da Temporada 4</p>
                </div>
              </div>
            </div>

            {/* Ranking List Table */}
            <div className="bg-[#1b1f2c]/40 border border-[#ffb4a8]/10 rounded-3xl overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-[#ffb4a8]/10 bg-[#1b1f2c]/60 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-tight flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-[#00e3fd]" />
                    Quadro Geral de Competidores
                  </h3>
                  <p className="text-[10px] text-[#e9bcb5] mt-0.5">Ranking atualizado em tempo real conforme as rodadas do palco</p>
                </div>
                <span className="text-[10px] font-mono font-bold text-[#e60000] px-2.5 py-1 bg-[#e60000]/10 border border-[#e60000]/25 rounded-xl uppercase">
                  Fase Seletiva
                </span>
              </div>

              <div className="divide-y divide-[#ffb4a8]/5">
                {sortedRankings.map((entry, index) => {
                  const currentRank = index + 1;
                  const isPlayerEntry = entry.username === userProgress.username;
                  
                  // Render distinct Rank badge styles
                  let rankBadgeClass = "bg-[#111422] text-[#e9bcb5]/60 border border-[#ffb4a8]/10";
                  let rankIcon = null;
                  if (currentRank === 1) {
                    rankBadgeClass = "bg-gradient-to-r from-yellow-500/20 to-amber-500/20 text-yellow-400 border border-yellow-500/30 font-black shadow-[0_0_10px_rgba(234,179,8,0.1)]";
                    rankIcon = "🥇";
                  } else if (currentRank === 2) {
                    rankBadgeClass = "bg-gradient-to-r from-slate-400/20 to-slate-500/20 text-slate-300 border border-slate-400/30 font-black";
                    rankIcon = "🥈";
                  } else if (currentRank === 3) {
                    rankBadgeClass = "bg-gradient-to-r from-amber-700/20 to-amber-800/20 text-amber-600 border border-amber-700/30 font-black";
                    rankIcon = "🥉";
                  }

                  return (
                    <div 
                      key={entry.id || `rank-${index}`} 
                      className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ${
                        isPlayerEntry 
                          ? 'bg-[#e60000]/5 border-l-4 border-l-[#e60000] hover:bg-[#e60000]/10' 
                          : 'hover:bg-[#1b1f2c]/30'
                      }`}
                    >
                      {/* Left: Rank & Avatar & User Meta */}
                      <div className="flex items-center gap-4 min-w-[280px]">
                        {/* Rank Badge */}
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono text-xs font-bold ${rankBadgeClass}`}>
                          {rankIcon || `${currentRank}º`}
                        </div>

                        {/* Avatar */}
                        <div className="relative">
                          <img 
                            src={isPlayerEntry 
                              ? (userProgress.unlockedItems.find(i => i.equipped && i.category === 'gear')?.imageUrl || entry.avatarUrl)
                              : entry.avatarUrl
                            } 
                            className={`w-11 h-11 rounded-full object-cover border ${
                              isPlayerEntry ? 'border-[#e60000] shadow-[0_0_10px_rgba(230,0,0,0.2)]' : 'border-[#e9bcb5]/10'
                            }`}
                            alt={entry.username}
                            referrerPolicy="no-referrer"
                          />
                          {isPlayerEntry && (
                            <div className="absolute -bottom-1 -right-1 bg-[#e60000] text-white rounded-full p-0.5 border border-white">
                              <Mic className="w-2.5 h-2.5" />
                            </div>
                          )}
                        </div>

                        {/* User meta */}
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className={`font-extrabold text-sm ${isPlayerEntry ? 'text-white' : 'text-gray-200'}`}>
                              {entry.username}
                            </h4>
                            {isPlayerEntry ? (
                              <span className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 bg-[#e60000] text-white rounded-md">
                                Você
                              </span>
                            ) : (
                              <span className="text-[8px] font-mono tracking-wider px-1.5 py-0.5 bg-[#1b1f2c] border border-[#ffb4a8]/10 text-[#00e3fd] rounded-md">
                                BOT
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-[#e9bcb5]/60 mt-0.5">
                            Nível {isPlayerEntry ? userProgress.level : entry.level} • {isPlayerEntry ? userProgress.tier : entry.tier}
                          </p>
                        </div>
                      </div>

                      {/* Middle: Performance details (last song, combo, accuracy) */}
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                        {/* Last song */}
                        <div className="flex items-center gap-1.5 min-w-[150px] max-w-[220px]">
                          <Music className="w-3.5 h-3.5 text-[#e9bcb5]/40 shrink-0" />
                          <div className="overflow-hidden">
                            <span className="text-[8px] font-mono text-[#e9bcb5]/40 block uppercase leading-none">MÚSICA</span>
                            <span className="font-bold text-white truncate block text-[11px] mt-0.5" title={entry.songTitle}>
                              {entry.songTitle}
                            </span>
                          </div>
                        </div>

                        {/* Accuracy */}
                        <div className="min-w-[90px]">
                          <span className="text-[8px] font-mono text-[#e9bcb5]/40 block uppercase leading-none">AFINAÇÃO</span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-extrabold text-white text-[11px] font-mono">{entry.accuracy}%</span>
                            <div className="w-12 h-1.5 bg-[#111422] rounded-full overflow-hidden border border-white/5">
                              <div 
                                className="bg-[#00e3fd] h-full rounded-full"
                                style={{ width: `${entry.accuracy}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>

                        {/* Combo */}
                        <div className="min-w-[70px]">
                          <span className="text-[8px] font-mono text-[#e9bcb5]/40 block uppercase leading-none font-mono">COMBO MÁX</span>
                          <span className="font-black text-[#00e3fd] text-[11px] font-mono block mt-0.5">
                            {entry.combo} <span className="text-[9px] text-[#e9bcb5]/30">notas</span>
                          </span>
                        </div>
                      </div>

                      {/* Right: Score */}
                      <div className="text-left md:text-right shrink-0 min-w-[100px]">
                        <span className="text-[8px] font-mono text-[#e9bcb5]/40 block uppercase leading-none">PONTUAÇÃO MÁX</span>
                        <span className="text-lg font-black text-[#00e3fd] font-mono mt-0.5 block leading-none">
                          {entry.score.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

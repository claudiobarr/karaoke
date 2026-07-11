import { Mic, Library, Award, Store, Settings, Radio, Brain } from 'lucide-react';
import { UserProgress } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  userProgress: UserProgress;
  onGoLive: () => void;
  onOpenProfile: () => void;
}

export default function Sidebar({
  currentTab,
  setCurrentTab,
  userProgress,
  onGoLive,
  onOpenProfile
}: SidebarProps) {
  const navItems = [
    { id: 'arena', label: 'Home', icon: Radio },
    { id: 'my-songs', label: 'Músicas', icon: Library },
    { id: 'mentoria', label: 'Mentoria', icon: Brain },
    { id: 'career', label: 'Carreira', icon: Award },
    { id: 'store', label: 'Loja', icon: Store },
    { id: 'settings', label: 'Ajustes', icon: Settings },
  ];

  return (
    <>
      {/* Mobile & Tablet Header Bar */}
      <header className="lg:hidden fixed top-0 left-0 w-full h-16 bg-[#111422]/95 backdrop-blur-md border-b border-[#ffb4a8]/10 flex items-center justify-between px-4 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <Radio className="w-5 h-5 text-[#e60000] animate-pulse" />
          <span className="font-display font-bold text-base text-white tracking-wider text-shadow-neon">
            SPOTLIGHT
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={onGoLive}
            className="px-3 py-1.5 bg-[#e60000] text-white rounded-lg shadow-lg hover:bg-red-600 active:scale-95 transition-all flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
          >
            <Mic className="w-3.5 h-3.5" />
            Cantar
          </button>
          <div 
            onClick={onOpenProfile}
            className="w-9 h-9 rounded-full border-2 border-[#00e3fd] p-0.5 overflow-hidden cursor-pointer active:scale-95 transition-transform"
          >
            <img 
              className="w-full h-full object-cover rounded-full" 
              src={userProgress.unlockedItems.find(i => i.equipped && i.category === 'gear')?.imageUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
              alt="Avatar"
            />
          </div>
        </div>
      </header>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 z-50 bg-[#111422] border-r border-[#ffb4a8]/10 flex flex-col py-6 px-4 shadow-2xl">
        {/* Profile Widget */}
        <div 
          onClick={onOpenProfile}
          className="mb-8 p-3 rounded-xl bg-[#171b28]/80 border border-[#ffb4a8]/10 flex items-center gap-3 cursor-pointer hover:border-[#00e3fd]/40 transition-all duration-300 group"
        >
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-2 border-[#00e3fd] p-0.5 overflow-hidden shadow-[0_0_10px_rgba(0,227,253,0.3)] group-hover:scale-105 transition-transform">
              <img 
                className="w-full h-full object-cover rounded-full" 
                src={userProgress.unlockedItems.find(i => i.equipped && i.category === 'gear')?.imageUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"} 
                alt="Player Avatar"
              />
            </div>
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#111422]"></div>
          </div>
          <div className="overflow-hidden">
            <h3 className="font-semibold text-sm text-[#dfe2f3] truncate group-hover:text-[#00e3fd] transition-colors">{userProgress.username}</h3>
            <p className="text-xs text-[#e9bcb5] truncate">Nível {userProgress.level} • {userProgress.tier}</p>
          </div>
        </div>

        {/* Primary Action Button */}
        <button 
          onClick={onGoLive}
          className="w-full py-3 mb-8 bg-[#e60000] text-white font-bold rounded-lg shadow-[0_0_20px_rgba(230,0,0,0.4)] hover:shadow-[0_0_30px_rgba(230,0,0,0.6)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 uppercase tracking-wider flex items-center justify-center gap-2"
        >
          <Mic className="w-4 h-4 animate-bounce" />
          Soltar a Voz
        </button>

        {/* Navigation Links */}
        <nav className="flex-grow space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3.5 rounded-xl font-medium transition-all duration-300 ${
                  isActive
                    ? 'text-[#00e3fd] bg-[#00e3fd]/10 border-l-4 border-[#00e3fd] shadow-[inset_0_0_15px_rgba(0,227,253,0.05)] font-bold'
                    : 'text-[#e9bcb5] hover:text-[#dfe2f3] hover:bg-[#1b1f2c]/50'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#00e3fd]' : 'text-[#e9bcb5]'}`} />
                <span className="text-sm">{item.label === 'Mentoria' ? 'Mentoria de IA' : item.label === 'Loja' ? 'Loja de Skins' : item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Legal / Studio Tag */}
        <div className="mt-auto pt-4 border-t border-white/5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#e9bcb5]/40 font-mono tracking-widest uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
            STAGE ENGINE V4.2
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full h-16 bg-[#111422]/95 backdrop-blur-md border-t border-[#ffb4a8]/10 flex items-center justify-around z-50 shadow-2xl px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-all duration-300 ${
                isActive
                  ? 'text-[#00e3fd]'
                  : 'text-[#e9bcb5] hover:text-[#dfe2f3]'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#00e3fd] scale-110 drop-shadow-[0_0_8px_rgba(0,227,253,0.5)]' : 'text-[#e9bcb5]'}`} />
              <span className="text-[9px] font-medium mt-1 tracking-tight leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}

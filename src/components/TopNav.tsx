import React from 'react';
import { Volume2, VolumeX, ShieldAlert, Cpu } from 'lucide-react';
import { trafficSimulator } from '../services/trafficSimulation';

export type ActiveTab = 'highway' | 'boss_pc' | 'edge_cameras' | 'challans' | 'density_jam' | 'network_packets';

interface TopNavProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  bossConnected: boolean;
  soundEnabled: boolean;
  onOpenAdminModal: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  setActiveTab,
  bossConnected,
  soundEnabled,
  onOpenAdminModal,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-8 h-16">
        {/* Zone 1: Brand title, single line */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center font-bold text-slate-950 text-sm shadow-md">
            299
          </div>
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            NH-299 Smart Traffic Management System
          </span>
        </div>

        {/* Zone 2: 4–5 single-line clean navigation links */}
        <nav className="hidden lg:flex items-center gap-1">
          <button
            onClick={() => setActiveTab('highway')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'highway'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            Highway Live Map
          </button>
          <button
            onClick={() => setActiveTab('boss_pc')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'boss_pc'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-amber-400" />
            Boss PC (Dell 3310)
          </button>
          <button
            onClick={() => setActiveTab('edge_cameras')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'edge_cameras'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            10 AI Edge Cameras
          </button>
          <button
            onClick={() => setActiveTab('density_jam')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'density_jam'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            Density & Early Warning
          </button>
          <button
            onClick={() => setActiveTab('challans')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'challans'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            Auto E-Challan
          </button>
          <button
            onClick={() => setActiveTab('network_packets')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'network_packets'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            JSON Bus
          </button>
        </nav>

        {/* Zone 3: 1 primary action & utility toggles */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Audio Speaker Toggle */}
          <button
            onClick={() => trafficSimulator.setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'Mic Speaker Announcements Active (Click to Mute)' : 'Click to Enable Audio Announcements'}
            className={`p-2 rounded-lg border transition-colors ${
              soundEnabled
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-400 hover:bg-emerald-900/60'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Boss PC Status indicator button */}
          <button
            onClick={() => trafficSimulator.toggleBossConnection()}
            title="Click to toggle Boss PC Dell 3310 connection and test Standalone Edge Mode"
            className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded-lg border transition-all flex items-center gap-1.5 ${
              bossConnected
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/40'
                : 'bg-amber-950/60 border-amber-800/80 text-amber-300 hover:bg-amber-900/60'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${bossConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {bossConnected ? 'DELL 3310 ONLINE' : 'P2P STANDALONE'}
          </button>

          {/* Admin Override Action */}
          <button
            onClick={onOpenAdminModal}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-sm transition-all whitespace-nowrap"
          >
            Admin Console
          </button>
        </div>
      </div>

      {/* Mobile Tab Row */}
      <div className="flex lg:hidden overflow-x-auto px-4 py-2 border-t border-slate-900 gap-1 text-xs">
        <button
          onClick={() => setActiveTab('highway')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'highway' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          Highway Map
        </button>
        <button
          onClick={() => setActiveTab('boss_pc')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'boss_pc' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          Boss PC
        </button>
        <button
          onClick={() => setActiveTab('edge_cameras')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'edge_cameras' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          10 Cameras
        </button>
        <button
          onClick={() => setActiveTab('density_jam')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'density_jam' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          Density & Jam
        </button>
        <button
          onClick={() => setActiveTab('challans')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'challans' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          Challans
        </button>
        <button
          onClick={() => setActiveTab('network_packets')}
          className={`px-2.5 py-1 rounded whitespace-nowrap ${activeTab === 'network_packets' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
        >
          JSON Bus
        </button>
      </div>
    </header>
  );
};

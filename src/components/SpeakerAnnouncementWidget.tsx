import React, { useState } from 'react';
import { trafficSimulator } from '../services/trafficSimulation';
import { soundSynth } from '../services/soundSynth';
import {
  Volume2,
  VolumeX,
  Megaphone,
  Radio,
  Send,
  AlertTriangle,
  Siren,
  ShieldAlert,
  Car
} from 'lucide-react';

interface SpeakerAnnouncementWidgetProps {
  lastAnnouncement: { text: string; time: string } | null;
  soundEnabled: boolean;
  announcementsList: string[];
}

export const SpeakerAnnouncementWidget: React.FC<SpeakerAnnouncementWidgetProps> = ({
  lastAnnouncement,
  soundEnabled,
  announcementsList
}) => {
  const [customText, setCustomText] = useState('');

  const handleBroadcast = (text: string, type: 'RULES' | 'TRAFFIC_JAM' | 'STOLEN_VEHICLE' | 'AMBULANCE' | 'ACCIDENT') => {
    trafficSimulator.announce(text, type);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    trafficSimulator.announce(customText.trim(), 'RULES');
    setCustomText('');
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Megaphone className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white tracking-wide">
                Crossing Public Address Speaker System (PA Mic)
              </span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-semibold ${
                soundEnabled ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
              }`}>
                {soundEnabled ? 'AUDIO SYNTH ACTIVE' : 'MUTED'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Active PA announcements broadcast at Crossing 1 (Kashi Chowk) & Crossing 2 (Ganga Junction)
            </p>
          </div>
        </div>

        {/* Live Audio Enable / Toggle */}
        <button
          onClick={() => trafficSimulator.setSoundEnabled(!soundEnabled)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
            soundEnabled
              ? 'bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-700'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          {soundEnabled ? 'Speaker Enabled' : 'Enable Speaker Audio'}
        </button>
      </div>

      {/* Active Ticker */}
      <div className="mt-3 flex items-start gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
        <Radio className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="flex-1 text-xs">
          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mb-0.5">
            <span>CURRENT BROADCAST</span>
            <span>{lastAnnouncement?.time || 'Live'}</span>
          </div>
          <div className="font-medium text-amber-300">
            "{lastAnnouncement?.text || 'NH-299 Smart Traffic Management System Operating Normal Mode.'}"
          </div>
        </div>
      </div>

      {/* Preset Quick Announcements matching Section 9 Requirements */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <button
          onClick={() => handleBroadcast('Jam se nikalne me 15 minute lagenge, jaldi hai to dusre route se jayein', 'TRAFFIC_JAM')}
          className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs transition-colors group"
        >
          <div className="flex items-center gap-1 text-[10px] text-amber-400 font-bold mb-0.5">
            <Car className="w-3 h-3" /> Jam Diversion Announcement
          </div>
          <p className="text-slate-400 text-[11px] leading-tight group-hover:text-slate-200 truncate">
            "Jam se nikalne me 15 minute lagenge..."
          </p>
        </button>

        <button
          onClick={() => handleBroadcast('Ambulance aa rahi hai, rasta khali karein', 'AMBULANCE')}
          className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs transition-colors group"
        >
          <div className="flex items-center gap-1 text-[10px] text-red-400 font-bold mb-0.5">
            <Siren className="w-3 h-3 animate-pulse" /> Ambulance Corridor Alert
          </div>
          <p className="text-slate-400 text-[11px] leading-tight group-hover:text-slate-200 truncate">
            "Ambulance aa rahi hai, rasta khali karein"
          </p>
        </button>

        <button
          onClick={() => handleBroadcast('Yahin se chori ki gaadi paas hui hai', 'STOLEN_VEHICLE')}
          className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs transition-colors group"
        >
          <div className="flex items-center gap-1 text-[10px] text-purple-400 font-bold mb-0.5">
            <ShieldAlert className="w-3 h-3" /> Stolen Vehicle Broadcast
          </div>
          <p className="text-slate-400 text-[11px] leading-tight group-hover:text-slate-200 truncate">
            "Yahin se chori ki gaadi paas hui hai"
          </p>
        </button>

        <button
          onClick={() => handleBroadcast('Kripya helmet aur seatbelt pehnein, over-speeding na karein', 'RULES')}
          className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left text-xs transition-colors group"
        >
          <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold mb-0.5">
            <Volume2 className="w-3 h-3" /> Traffic Safety Rules
          </div>
          <p className="text-slate-400 text-[11px] leading-tight group-hover:text-slate-200 truncate">
            "Kripya helmet aur seatbelt pehnein..."
          </p>
        </button>
      </div>
    </div>
  );
};

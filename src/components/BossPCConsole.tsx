import React, { useState } from 'react';
import {
  CameraNode,
  TrafficSignal,
  SystemIncident,
  SystemConfig,
  RoadDensityState
} from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import {
  Cpu,
  Server,
  Activity,
  HardDrive,
  ShieldAlert,
  Radio,
  Send,
  Power,
  Volume2,
  AlertOctagon,
  RefreshCw,
  Terminal,
  CheckCircle2,
  Clock
} from 'lucide-react';

interface BossPCConsoleProps {
  cameras: CameraNode[];
  signals: TrafficSignal[];
  incidents: SystemIncident[];
  config: SystemConfig;
  density: RoadDensityState;
}

export const BossPCConsole: React.FC<BossPCConsoleProps> = ({
  cameras,
  signals,
  incidents,
  config,
  density
}) => {
  const [commandText, setCommandText] = useState('');
  const [selectedCrossing, setSelectedCrossing] = useState<1 | 2>(1);
  const [selectedDirection, setSelectedDirection] = useState<'North' | 'South' | 'East' | 'West'>('North');

  const handleManualSignalOverride = (color: 'GREEN' | 'RED') => {
    trafficSimulator.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'DELL-3310-BOSS-CONTROLLER',
      receiver: `CROSSING-${selectedCrossing}`,
      payload: {
        command: 'MANUAL_SIGNAL_OVERRIDE',
        crossing: selectedCrossing,
        direction: selectedDirection,
        forced_color: color,
        operator: 'Admin / Dell 3310 Boss'
      }
    });

    const signal = signals.find(s => s.crossing_id === selectedCrossing && s.direction === selectedDirection);
    if (signal) {
      signal.color = color;
      signal.timer_s = 6;
      signal.priority_reason = `Boss PC Dell 3310 Manual Override (${color})`;
    }
  };

  const handleEmergencyStopAll = () => {
    trafficSimulator.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'DELL-3310-BOSS-CONTROLLER',
      receiver: 'ALL-CAMERAS',
      payload: {
        command: 'EMERGENCY_LOCKDOWN_ALL_RED',
        reason: 'Boss PC Dell 3310 Operator Emergency Lockdown'
      }
    });

    signals.forEach(s => {
      s.color = 'RED';
      s.timer_s = 10;
      s.priority_reason = 'Boss PC Lockdown Red';
    });

    trafficSimulator.addIncident({
      type: 'ACCIDENT',
      severity: 'CRITICAL',
      location: 'NH-299 Global Network',
      description: 'Dell 3310 Boss Controller issued Global Red Halt to all 10 cameras.',
      action_taken: 'All intersections halted.'
    });
  };

  const handleCustomAnnouncement = () => {
    if (!commandText.trim()) return;
    trafficSimulator.announce(commandText, 'RULES');
    trafficSimulator.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'DELL-3310-BOSS-CONTROLLER',
      receiver: 'CROSSING-SPEAKERS',
      payload: {
        command: 'BROADCAST_AUDIO_MIC',
        text: commandText
      }
    });
    setCommandText('');
  };

  return (
    <div className="space-y-6">
      {/* Header telemetry ribbon */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  Boss PC — Dell 3310 Main Controller
                </h2>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-mono font-medium ${
                    config.boss_pc_connected
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                      : 'bg-rose-950/80 text-rose-300 border border-rose-800'
                  }`}
                >
                  {config.boss_pc_connected ? 'CENTRAL ACTIVE (LEVEL 2)' : 'DISCONNECTED (EDGE AUTONOMY)'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Dell Latitude 3310 Core Controller · Ubuntu 24.04 LTS · FastAPI Backend · Mosquitto MQTT Broker
              </p>
            </div>
          </div>

          {/* Connection Switch Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => trafficSimulator.toggleBossConnection()}
              className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all flex items-center gap-2 shadow-sm ${
                config.boss_pc_connected
                  ? 'bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border-rose-700/80'
                  : 'bg-emerald-900 hover:bg-emerald-800 text-emerald-100 border-emerald-600'
              }`}
            >
              <Power className="w-4 h-4" />
              {config.boss_pc_connected ? 'Simulate Boss Disconnect (Test Edge AI)' : 'Reconnect Boss PC Dell 3310'}
            </button>
          </div>
        </div>

        {/* Hardware & Daemon Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800/80">
          <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="flex items-center gap-1"><Cpu className="w-3.5 h-3.5 text-blue-400" /> CPU Load</span>
              <span className="font-mono text-white tabular-nums">28.4%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-blue-500 h-full rounded-full" style={{ width: '28.4%' }} />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Intel Core i3-8145U @ 2.10GHz</span>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="flex items-center gap-1"><Activity className="w-3.5 h-3.5 text-emerald-400" /> RAM Usage</span>
              <span className="font-mono text-white tabular-nums">4.2 / 8.0 GB</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full" style={{ width: '52%' }} />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">52% Allocated · Buffers Clean</span>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="flex items-center gap-1"><Radio className="w-3.5 h-3.5 text-amber-400" /> Connected Edges</span>
              <span className="font-mono text-white tabular-nums">
                {cameras.filter(c => c.status === 'ONLINE').length} / 10
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-amber-500 h-full rounded-full" style={{ width: '100%' }} />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Metadata Only (No Video Stream)</span>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span className="flex items-center gap-1"><HardDrive className="w-3.5 h-3.5 text-purple-400" /> MQTT Broker</span>
              <span className="font-mono text-white tabular-nums">Port 1883</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-purple-500 h-full rounded-full" style={{ width: '85%' }} />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">Local WiFi / LAN Low Latency</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Command & Override Console */}
        <div className="lg:col-span-5 space-y-6">
          {/* Signal Override Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-white tracking-tight flex items-center gap-2 mb-3">
              <Terminal className="w-4 h-4 text-amber-400" />
              Boss Command Dispatcher
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Dell 3310 can send immediate signal overrides, green corridor commands, or sound announcements to all 10 cameras.
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Target Crossing:</label>
                  <select
                    value={selectedCrossing}
                    onChange={e => setSelectedCrossing(Number(e.target.value) as 1 | 2)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                  >
                    <option value={1}>Crossing 1 (Kashi Chowk)</option>
                    <option value={2}>Crossing 2 (Ganga Junction)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Direction Arm:</label>
                  <select
                    value={selectedDirection}
                    onChange={e => setSelectedDirection(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200"
                  >
                    <option value="North">North Arm</option>
                    <option value="East">East Arm</option>
                    <option value="South">South Arm</option>
                    <option value="West">West Arm</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleManualSignalOverride('GREEN')}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-700 transition-colors"
                >
                  Force GREEN
                </button>
                <button
                  onClick={() => handleManualSignalOverride('RED')}
                  className="flex-1 py-2 text-xs font-semibold rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-700 transition-colors"
                >
                  Force RED
                </button>
              </div>

              <button
                onClick={handleEmergencyStopAll}
                className="w-full py-2.5 text-xs font-bold rounded-lg bg-red-950 hover:bg-red-900 text-red-100 border border-red-700 transition-colors flex items-center justify-center gap-2 shadow"
              >
                <AlertOctagon className="w-4 h-4 text-red-400" />
                Emergency Lockdown (All Red Across NH-299)
              </button>
            </div>

            {/* Custom Mic Announcement */}
            <div className="mt-5 pt-4 border-t border-slate-800">
              <label className="text-xs text-slate-400 block mb-1.5 font-medium">
                Broadcast Crossing Speaker Announcement (Hindi / English):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commandText}
                  onChange={e => setCommandText(e.target.value)}
                  placeholder="Kripya lane me chalein, speed limit 60 km/h hai..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={handleCustomAnnouncement}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  Speak
                </button>
              </div>
            </div>
          </div>

          {/* Disconnected Mode Rule Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-semibold">
              <ShieldAlert className="w-4 h-4" />
              Hierarchical Architecture Rule
            </div>
            <p className="text-slate-400 leading-relaxed">
              <strong>Normal Mode:</strong> Cameras follow Boss PC Dell 3310 signals and global corridors.
            </p>
            <p className="text-slate-400 leading-relaxed">
              <strong>Disconnected Mode:</strong> If Boss PC loses network/power, each Crossing automatically executes collaborative P2P consensus with zero downtime.
            </p>
          </div>
        </div>

        {/* Right Column: Live Incident Log & Consensus Matrix */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Incidents & Decision Stream */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  Boss PC Incident Dispatch & Event Stream
                </h3>
                <span className="text-xs font-mono text-slate-400">({incidents.length} logs)</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Real-time
              </span>
            </div>

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {incidents.map(inc => (
                <div
                  key={inc.id}
                  className={`p-3 rounded-lg border text-xs ${
                    inc.severity === 'CRITICAL'
                      ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                      : inc.severity === 'HIGH'
                      ? 'bg-amber-950/40 border-amber-800/80 text-amber-200'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-white">{inc.location}</span>
                    <span className="font-mono text-[10px] text-slate-400">{inc.timestamp}</span>
                  </div>
                  <p className="text-slate-300 leading-snug">{inc.description}</p>
                  <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Action: <span className="text-white">{inc.action_taken}</span></span>
                    <span className="font-mono text-[10px] text-slate-400">{inc.type}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Collaborative Distributed Random Decision Matrix */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">
              Crossing Collaborative Decision Matrix
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {signals.map(s => (
                <div key={`${s.crossing_id}-${s.direction}`} className="bg-slate-950 p-2.5 rounded border border-slate-800">
                  <div className="flex justify-between items-center text-[11px] text-slate-400 mb-1">
                    <span>C{s.crossing_id} {s.direction}</span>
                    <span className={`font-mono font-bold ${
                      s.color === 'GREEN' ? 'text-emerald-400' : s.color === 'YELLOW' ? 'text-amber-400' : 'text-rose-400'
                    }`}>
                      {s.color}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 space-y-0.5">
                    <div>ETA: <strong className="text-slate-200 font-mono">{s.earliest_eta_s}s</strong></div>
                    <div>Vehicles: <strong className="text-slate-200 font-mono">{s.vehicle_count}</strong></div>
                    <div className="truncate text-amber-300 font-mono">{s.priority_reason || 'Normal Flow'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

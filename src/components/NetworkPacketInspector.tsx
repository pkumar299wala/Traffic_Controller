import React, { useState } from 'react';
import { JSONPacket } from '../types/traffic';
import {
  Code2,
  Filter,
  Copy,
  Check,
  Radio,
  ArrowRight,
  TrendingDown,
  Wifi,
  Terminal,
  Activity
} from 'lucide-react';

interface NetworkPacketInspectorProps {
  packets: JSONPacket[];
  bossConnected: boolean;
}

export const NetworkPacketInspector: React.FC<NetworkPacketInspectorProps> = ({
  packets,
  bossConnected
}) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [selectedPacket, setSelectedPacket] = useState<JSONPacket | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredPackets = packets.filter(p => {
    if (filterType === 'ALL') return true;
    return p.type === filterType;
  });

  const activePacket = selectedPacket || filteredPackets[0] || null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner explaining Bandwidth Optimization */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>COMMUNICATION PROTOCOL</span>
              <span aria-hidden="true">·</span>
              <span>SECTION 10 SPECIFICATION</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400">METADATA ONLY (NO VIDEO STREAMING)</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
              P2P & Dell 3310 Live JSON Message Bus
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Standard 1080p video streams consume ~4 Mbps per camera (40 Mbps aggregate). By running edge inference and broadcasting only compact JSON metadata, NH-299 operates at ~24 Kbps aggregate—saving <strong>99.9% bandwidth</strong> with sub-50ms latency.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-right">
              <span className="text-[10px] text-slate-400 block">Bandwidth Saved</span>
              <span className="text-base font-bold font-mono text-emerald-400">99.94%</span>
            </div>
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-right">
              <span className="text-[10px] text-slate-400 block">Bus Frequency</span>
              <span className="text-base font-bold font-mono text-white tabular-nums">~8 Pkts/sec</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Packet Stream on Left, JSON Inspector on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Packet Stream List (Left 7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-white tracking-tight">
                Live Broadcast Stream
              </h3>
              <span className="text-xs font-mono text-slate-400">({filteredPackets.length})</span>
            </div>

            {/* Filter Dropdown */}
            <div className="flex items-center gap-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-300 text-xs focus:outline-none focus:border-amber-400"
              >
                <option value="ALL">All Packets</option>
                <option value="CAMERA_BROADCAST">Camera Broadcast (OCR)</option>
                <option value="EARLY_WARNING">Early Warning (Mid Cameras)</option>
                <option value="EMERGENCY_ALERT">Emergency Alert (Siren/Crash)</option>
                <option value="BOSS_COMMAND">Boss Command (Dell 3310)</option>
                <option value="CHALLAN_NOTICE">Challan Notice</option>
                <option value="CONSENSUS_VOTE">Consensus Vote (P2P)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredPackets.map(pkt => {
              const isSelected = activePacket?.id === pkt.id;
              return (
                <div
                  key={pkt.id}
                  onClick={() => setSelectedPacket(pkt)}
                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-800/90 border-amber-500/80 shadow-md'
                      : 'bg-slate-900/80 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                        pkt.type === 'EMERGENCY_ALERT'
                          ? 'bg-rose-950 text-rose-300 border border-rose-800'
                          : pkt.type === 'BOSS_COMMAND'
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : pkt.type === 'EARLY_WARNING'
                          ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                          : pkt.type === 'CHALLAN_NOTICE'
                          ? 'bg-purple-950 text-purple-300 border border-purple-800'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {pkt.type}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {pkt.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-slate-300 font-mono text-[11px] mb-1">
                    <span className="text-cyan-400 font-bold">{pkt.sender}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                    <span className="text-amber-400 font-bold">{pkt.receiver}</span>
                  </div>

                  <div className="text-[10px] font-mono text-slate-400 truncate bg-slate-950/60 p-1.5 rounded border border-slate-800/60">
                    {JSON.stringify(pkt.payload)}
                  </div>
                </div>
              );
            })}
            {filteredPackets.length === 0 && (
              <div className="p-8 text-center text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-xl">
                No JSON packets matching filter.
              </div>
            )}
          </div>
        </div>

        {/* JSON Detail Inspector (Right 5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white tracking-tight">
                  Packet Payload Inspector
                </h3>
              </div>

              {activePacket && (
                <button
                  onClick={() => handleCopy(JSON.stringify(activePacket.payload, null, 2), activePacket.id)}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded transition-colors flex items-center gap-1 font-mono"
                >
                  {copiedId === activePacket.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedId === activePacket.id ? 'Copied' : 'Copy JSON'}
                </button>
              )}
            </div>

            {activePacket ? (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">PACKET ID</span>
                    <span className="text-white font-bold">{activePacket.id}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">TIMESTAMP</span>
                    <span className="text-white">{activePacket.timestamp}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">SOURCE</span>
                    <span className="text-cyan-400 truncate block">{activePacket.sender}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <span className="text-slate-500 block text-[10px]">DESTINATION</span>
                    <span className="text-amber-400 truncate block">{activePacket.receiver}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-mono text-slate-400 block mb-1">
                    JSON DATA PAYLOAD:
                  </span>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 overflow-x-auto max-h-80">
                    <pre>{JSON.stringify(activePacket.payload, null, 2)}</pre>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs">
                Select a packet from the stream to view its payload.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

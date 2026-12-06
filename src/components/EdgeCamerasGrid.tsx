import React, { useState } from 'react';
import { CameraNode, Vehicle } from '../types/traffic';
import {
  Smartphone,
  Eye,
  Camera,
  Activity,
  Mic,
  Cpu,
  Wifi,
  Battery,
  AlertTriangle,
  Radio
} from 'lucide-react';

interface EdgeCamerasGridProps {
  cameras: CameraNode[];
  vehicles: Vehicle[];
  onSelectCamera: (cameraId: string) => void;
}

export const EdgeCamerasGrid: React.FC<EdgeCamerasGridProps> = ({
  cameras,
  vehicles,
  onSelectCamera
}) => {
  const [filterCrossing, setFilterCrossing] = useState<'ALL' | 1 | 2 | 'mid'>('ALL');

  const filteredCameras = cameras.filter(cam => {
    if (filterCrossing === 'ALL') return true;
    return cam.crossing_id === filterCrossing;
  });

  return (
    <div className="space-y-6">
      {/* Top filter and summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>HARDWARE FLEET</span>
            <span aria-hidden="true">·</span>
            <span>LEVEL 1 EDGE AI</span>
            <span aria-hidden="true">·</span>
            <span className="text-cyan-400 font-semibold">10x SAMSUNG A04e</span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
            NH-299 Autonomous AI Camera Array
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Running local YOLOv8-Nano + EasyOCR + MFCC audio detection. Emits metadata only (zero heavy video streaming).
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setFilterCrossing('ALL')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterCrossing === 'ALL' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All 10 Cameras
          </button>
          <button
            onClick={() => setFilterCrossing(1)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterCrossing === 1 ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Crossing 1 (4)
          </button>
          <button
            onClick={() => setFilterCrossing('mid')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterCrossing === 'mid' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Middle Segment (2)
          </button>
          <button
            onClick={() => setFilterCrossing(2)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterCrossing === 2 ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Crossing 2 (4)
          </button>
        </div>
      </div>

      {/* Grid of 10 Cameras */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCameras.map(cam => {
          const isGreen = cam.assigned_signal === 'GREEN';
          const isYellow = cam.assigned_signal === 'YELLOW';
          const isRed = cam.assigned_signal === 'RED';

          return (
            <div
              key={cam.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-white text-sm bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {cam.id}
                    </span>
                    <span className="text-xs text-slate-300 font-medium truncate">
                      {cam.location}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                      cam.status === 'ONLINE'
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {cam.status}
                  </span>
                </div>

                <div className="text-xs text-slate-400 mb-3 flex items-center justify-between">
                  <span>Direction: <strong className="text-slate-200">{cam.direction}</strong></span>
                  <span className="text-[11px] font-mono text-cyan-400">{cam.device_model}</span>
                </div>

                {/* Simulated Quick View HUD */}
                <div className="bg-slate-950 rounded-lg p-2.5 border border-slate-800/80 mb-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Signal Assigned:</span>
                    <span className={`font-bold px-1.5 py-0.2 rounded ${
                      isGreen ? 'text-emerald-400 bg-emerald-950' : isYellow ? 'text-amber-400 bg-amber-950' : 'text-rose-400 bg-rose-950'
                    }`}>
                      {cam.assigned_signal} ({cam.time_remaining_s}s)
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Latest Plate Read:</span>
                    <span className="font-bold text-white bg-slate-900 px-1 rounded border border-slate-800">
                      {cam.last_plate_read || 'UP61AB1234'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Mic className="w-3 h-3 text-amber-400" /> Audio MFCC:
                    </span>
                    <span className={`font-bold ${cam.audio_decibels > 85 ? 'text-rose-400' : 'text-slate-300'}`}>
                      {cam.audio_decibels} dB {cam.siren_detected && '(SIREN)'} {cam.crash_sound_detected && '(CRASH)'}
                    </span>
                  </div>
                </div>

                {/* Hardware Telemetry Strip */}
                <div className="grid grid-cols-4 gap-1 text-center text-[10px] text-slate-400 pt-2 border-t border-slate-800/80">
                  <div>
                    <span className="block font-mono text-white">{cam.battery_percent}%</span>
                    <span>Bat</span>
                  </div>
                  <div>
                    <span className="block font-mono text-white">{cam.temp_c}°C</span>
                    <span>Temp</span>
                  </div>
                  <div>
                    <span className="block font-mono text-white">{cam.cpu_percent}%</span>
                    <span>CPU</span>
                  </div>
                  <div>
                    <span className="block font-mono text-white">{cam.wifi_rssi_dbm}dBm</span>
                    <span>WiFi</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => onSelectCamera(cam.id)}
                className="mt-4 w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                Inspect Samsung A04e Edge HUD
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

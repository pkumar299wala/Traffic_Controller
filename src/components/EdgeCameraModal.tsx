import React from 'react';
import { CameraNode, Vehicle } from '../types/traffic';
import {
  Smartphone,
  Cpu,
  Mic,
  Wifi,
  Battery,
  Thermometer,
  ShieldCheck,
  Radio,
  X,
  Code2,
  Scan,
  AlertTriangle
} from 'lucide-react';

interface EdgeCameraModalProps {
  camera: CameraNode | null;
  vehicles: Vehicle[];
  onClose: () => void;
}

export const EdgeCameraModal: React.FC<EdgeCameraModalProps> = ({
  camera,
  vehicles,
  onClose
}) => {
  if (!camera) return null;

  // Find vehicles in this camera's sector
  const sectorVehicles = vehicles.filter(v => {
    if (camera.crossing_id === 'mid') {
      return v.crossing_id === 'mid';
    }
    return v.crossing_id === camera.crossing_id && v.direction === camera.direction;
  });

  const activePlate = camera.last_plate_read || sectorVehicles[0]?.vehicle_no || 'UP61AB1234';
  const activeSpeed = camera.last_speed_kmh || sectorVehicles[0]?.speed_kmh || 48;
  const targetVehicle = sectorVehicles[0];

  const generatedJSON = {
    camera_id: camera.id,
    vehicle_no: activePlate,
    type: targetVehicle?.type || 'Car',
    speed_kmh: Math.round(activeSpeed),
    helmet: targetVehicle?.type === 'Bike' ? targetVehicle.helmet : undefined,
    seatbelt: targetVehicle?.type === 'Car' ? targetVehicle.seatbelt : undefined,
    black_film: targetVehicle?.type === 'Car' ? targetVehicle.black_film : undefined,
    audio_decibels: camera.audio_decibels,
    siren_detected: camera.siren_detected,
    crash_sound_detected: camera.crash_sound_detected,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    direction: `${camera.direction}-In`,
    autonomous_decision: camera.status === 'STANDALONE' ? 'LOCAL_P2P' : 'BOSS_PC_SYNC'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  {camera.id} — Edge AI Camera Feed
                </h3>
                <span className="text-[11px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                  {camera.device_model}
                </span>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-semibold ${
                  camera.status === 'ONLINE' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  {camera.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Location: {camera.location} ({camera.direction}) · Metadata Stream Only (No Video Streaming)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left Column: Simulated Mobile HUD Feed */}
          <div className="space-y-4">
            <div className="relative aspect-video bg-slate-950 rounded-xl border border-slate-800 p-3 overflow-hidden flex flex-col justify-between">
              {/* Simulated Camera Overlay Marks */}
              <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 z-10">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> REC
                </span>
                <span>YOLOv8-Nano (18ms)</span>
                <span>FHD @ 30 FPS</span>
              </div>

              {/* Bounding Box Visualizer */}
              <div className="relative my-auto flex flex-col items-center justify-center py-4">
                <div className="border-2 border-cyan-400/80 rounded-md p-3 bg-cyan-950/20 backdrop-blur-[1px] relative w-56 text-center">
                  <div className="absolute -top-3 left-2 bg-cyan-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.2 rounded font-mono">
                    {targetVehicle?.type || 'VEHICLE'} · 98.4%
                  </div>
                  <div className="text-lg font-mono font-bold text-white tracking-widest mt-1 bg-slate-900/90 py-1 px-2 rounded border border-cyan-500/40">
                    {activePlate}
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-300 mt-2 pt-1 border-t border-cyan-500/30">
                    <span>Speed: {Math.round(activeSpeed)} km/h</span>
                    {targetVehicle?.type === 'Bike' && (
                      <span className={targetVehicle.helmet ? 'text-emerald-400' : 'text-rose-400 font-bold'}>
                        Helmet: {targetVehicle.helmet ? 'YES' : 'NO (Fine ₹1000)'}
                      </span>
                    )}
                    {targetVehicle?.type === 'Car' && (
                      <span className={targetVehicle.black_film ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                        Tint: {targetVehicle.black_film ? 'BLACK FILM' : 'CLEAR'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Audio Microphone Spectrum Bar */}
              <div className="bg-slate-900/90 rounded p-2 border border-slate-800 text-[10px] flex items-center justify-between z-10">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mic (MFCC):</span>
                  <strong className="font-mono text-white">{camera.audio_decibels} dB</strong>
                </div>
                <div className="flex items-center gap-1 text-[9px]">
                  <span className={camera.siren_detected ? 'text-red-400 font-bold animate-pulse' : 'text-slate-500'}>
                    SIREN: {camera.siren_detected ? 'DETECTED' : 'CLEAR'}
                  </span>
                  <span>·</span>
                  <span className={camera.crash_sound_detected ? 'text-rose-400 font-bold animate-pulse' : 'text-slate-500'}>
                    CRASH: {camera.crash_sound_detected ? 'ALERT' : 'NONE'}
                  </span>
                </div>
              </div>
            </div>

            {/* Hardware Telemetry Bar */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <Battery className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                <span className="font-mono text-white text-[11px] block">{camera.battery_percent}%</span>
                <span className="text-[9px] text-slate-400">Battery</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <Thermometer className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <span className="font-mono text-white text-[11px] block">{camera.temp_c}°C</span>
                <span className="text-[9px] text-slate-400">Temp</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <Cpu className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                <span className="font-mono text-white text-[11px] block">{camera.cpu_percent}%</span>
                <span className="text-[9px] text-slate-400">CPU</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <Wifi className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
                <span className="font-mono text-white text-[11px] block">{camera.wifi_rssi_dbm} dBm</span>
                <span className="text-[9px] text-slate-400">WiFi RSSI</span>
              </div>
            </div>
          </div>

          {/* Right Column: Outgoing JSON Metadata (Bandwidth Saving Architecture) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-amber-400" />
                Edge AI JSON Broadcast Payload
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800">
                &lt; 500 Bytes / Packet
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-snug">
              As per specification, the camera transmits <strong>no video streaming</strong> over the air. All YOLO and EasyOCR inferences are done inside the Samsung A04e, sharing lightweight JSON with peer cameras and Boss PC Dell 3310.
            </p>

            <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-56">
              <pre>{JSON.stringify(generatedJSON, null, 2)}</pre>
            </div>

            <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-800 text-xs space-y-1">
              <div className="text-slate-300 font-medium">Local AI Model Pipeline:</div>
              <div className="text-[10px] text-slate-400 space-y-0.5">
                <div>• Detection: <span className="text-white">{camera.ai_models.object_detection}</span></div>
                <div>• Plate OCR: <span className="text-white">{camera.ai_models.ocr}</span></div>
                <div>• Audio DSP: <span className="text-white">{camera.ai_models.audio_mfcc}</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 flex justify-between items-center text-xs text-slate-400">
          <span>Signal State: <strong className="text-white font-mono">{camera.assigned_signal} ({camera.time_remaining_s}s)</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

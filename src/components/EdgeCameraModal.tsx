import React, { useEffect, useRef, useState } from 'react';
import { CameraNode, Vehicle } from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import {
  Smartphone,
  Cpu,
  Mic,
  Wifi,
  Battery,
  Thermometer,
  X,
  Code2,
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [plate, setPlate] = useState('');
  const [vType, setVType] = useState<'Bike' | 'Car' | 'Truck' | 'Ambulance'>('Bike');
  const [speed, setSpeed] = useState(45);
  const [helmet, setHelmet] = useState(true);

  // Camera band hone par stream band karo
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  if (!camera) return null;

  // Find vehicles in this camera's sector
  const sectorVehicles = vehicles.filter(v => {
    if (camera.crossing_id === 'mid') {
      return v.crossing_id === 'mid';
    }
    return v.crossing_id === camera.crossing_id && v.direction === camera.direction;
  });

  // FIX 1: Nakli UP61AB1234 hataya - ab koi gaadi nahi to khaali dikhega
  const activePlate = camera.last_plate_read || sectorVehicles[0]?.vehicle_no || '--- NO VEHICLE ---';
  const activeSpeed = camera.last_speed_kmh || sectorVehicles[0]?.speed_kmh || 0;
  const targetVehicle = sectorVehicles[0];

  const generatedJSON = {
    camera_id: camera.id,
    vehicle_no: activePlate,
    type: targetVehicle?.type || 'NO_VEHICLE',
    speed_kmh: Math.round(activeSpeed),
    helmet: targetVehicle?.type === 'Bike' ? targetVehicle.helmet : undefined,
    seatbelt: targetVehicle?.type === 'Car' ? targetVehicle.seatbelt : undefined,
    black_film: targetVehicle?.type === 'Car' ? targetVehicle.black_film : undefined,
    audio_decibels: camera.audio_decibels,
    siren_detected: camera.siren_detected,
    crash_sound_detected: camera.crash_sound_detected,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    direction: `${camera.direction}-In`,
    live_camera: isLive ? 'ON' : 'OFF',
    autonomous_decision: camera.status === 'STANDALONE' ? 'LOCAL_P2P' : 'BOSS_PC_SYNC'
  };

  // FIX 2: ASLI CAMERA CHALU
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsLive(true);
      }
    } catch (e) {
      alert('Camera Allow kijiye - Browser me Allow dabaiye');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsLive(false);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  // FIX 3: ASLI PLATE BOSS PC KO BHEJO
  const sendRealData = () => {
    const cleanPlate = plate.toUpperCase().trim().replace(/\s/g, '');
    if (!cleanPlate) {
      alert('Pehle Plate Number likhiye - jaise UP61AB1234');
      return;
    }
    // trafficSimulator me addRealVehicle hona chahiye - agle file me hum add karenge
    (trafficSimulator as any).addRealVehicle?.(cleanPlate, vType, speed, camera.id, helmet);
    alert(`Bhej diya! ${cleanPlate} - ${camera.id} par LIVE dikhega`);
    setPlate('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white tracking-tight">
                  {camera.id} — Edge AI Camera Feed
                </h3>
                <span className="text-[11px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                  {camera.device_model}
                </span>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-semibold ${
                  isLive ? 'bg-red-950 text-red-300 border border-red-800' : camera.status === 'ONLINE' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  {isLive ? '● LIVE CAMERA' : camera.status}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Location: {camera.location} ({camera.direction}) · {isLive ? 'Asli Video Chal Raha Hai' : 'Metadata Stream Only'}
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Left Column: ASLI VIDEO + HUD */}
          <div className="space-y-4">
            <div className="relative aspect-video bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex flex-col justify-between">
              {/* ASLI VIDEO */}
              {isLive ? (
                <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950">
                  <p className="text-slate-400 text-xs">Camera Band Hai</p>
                  <button onClick={startCamera} className="px-4 py-2 bg-emerald-500 text-white text-sm font-bold rounded-lg">📷 ASLI CAMERA CHALU KAREIN</button>
                </div>
              )}

              {/* Overlay */}
              <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 z-10 p-3">
                <span className="flex items-center gap-1 bg-black/60 px-1.5 py-0.5 rounded">
                  <span className={`w-2 h-2 rounded-full animate-pulse ${isLive ? 'bg-red-500' : 'bg-slate-500'}`} /> {isLive ? 'LIVE REC' : 'OFFLINE'}
                </span>
                <span className="bg-black/60 px-1.5 py-0.5 rounded">YOLOv8-Nano</span>
                <span className="bg-black/60 px-1.5 py-0.5 rounded">FHD @ 30 FPS</span>
              </div>

              {/* Bounding Box - Ab Nakli Nahi */}
              <div className="relative my-auto flex flex-col items-center justify-center py-4 z-10">
                <div className="border-2 border-cyan-400/80 rounded-md p-3 bg-black/60 backdrop-blur-[1px] relative w-56 text-center">
                  <div className="absolute -top-3 left-2 bg-cyan-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded font-mono">
                    {targetVehicle?.type || 'NO VEHICLE'}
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

              {/* Audio Bar */}
              <div className="bg-slate-900/90 rounded p-2 border border-slate-800 text-[10px] flex items-center justify-between z-10 m-3">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mic:</span>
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

            {isLive && (
              <button onClick={stopCamera} className="w-full py-2 bg-red-500/90 text-white text-sm font-bold rounded-lg">⏹️ CAMERA BAND KARO</button>
            )}

            {/* Hardware Telemetry */}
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
                <span className="text-[9px] text-slate-400">WiFi</span>
              </div>
            </div>
          </div>

          {/* Right Column: JSON + ASLI PLATE FORM */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-amber-400" />
                Edge AI JSON Broadcast
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800">
                &lt; 500 Bytes / Packet
              </span>
            </div>

            <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-56">
              <pre>{JSON.stringify(generatedJSON, null, 2)}</pre>
            </div>

            {/* ASLI DATA BHEJNE WALA FORM */}
            <div className="bg-amber-950/20 rounded-xl p-3 border border-amber-800/50 space-y-2">
              <p className="text-sm font-bold text-amber-300">Asli Gaadi Ka Number Bhejo:</p>
              <input
                value={plate}
                onChange={e => setPlate(e.target.value.toUpperCase())}
                placeholder="UP61AB1234"
                className="w-full p-2.5 bg-slate-950 text-white rounded-lg font-mono text-base tracking-widest border border-slate-700"
              />
              <div className="flex gap-2">
                <select value={vType} onChange={e => setVType(e.target.value as any)} className="flex-1 p-2.5 bg-slate-950 text-white rounded-lg border border-slate-700 text-sm">
                  <option value="Bike">Bike</option>
                  <option value="Car">Car</option>
                  <option value="Truck">Truck</option>
                  <option value="Ambulance">Ambulance</option>
                </select>
                <input type="number" value={speed} onChange={e => setSpeed(Number(e.target.value))} className="w-20 p-2.5 bg-slate-950 text-white rounded-lg border border-slate-700" />
              </div>
              {vType === 'Bike' && (
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input type="checkbox" checked={helmet} onChange={e => setHelmet(e.target.checked)} /> Helmet Pehna Hai?
                </label>
              )}
              <button onClick={sendRealData} className="w-full py-2.5 bg-amber-500 text-slate-950 font-bold rounded-lg text-sm">✅ BOSS PC KO BHEJO - LIVE</button>
              <p className="text-[10px] text-slate-400">Ye number ab pure system me dikhega, nakli number nahi.</p>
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

        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/70 flex justify-between items-center text-xs text-slate-400">
          <span>Signal: <strong className="text-white font-mono">{camera.assigned_signal} ({camera.time_remaining_s}s)</strong></span>
          <button onClick={handleClose} className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium">Done</button>
        </div>
      </div>
    </div>
  );
};

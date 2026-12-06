import React, { useState, useEffect } from 'react';
import { trafficSimulator, TrafficSimulationState } from './services/trafficSimulation';
import { TopNav, ActiveTab } from './components/TopNav';
import { HighwaySimulationView } from './components/HighwaySimulationView';
import { BossPCConsole } from './components/BossPCConsole';
import { EdgeCamerasGrid } from './components/EdgeCamerasGrid';
import { EdgeCameraModal } from './components/EdgeCameraModal';
import { DensityJamView } from './components/DensityJamView';
import { ChallanSystemView } from './components/ChallanSystemView';
import { NetworkPacketInspector } from './components/NetworkPacketInspector';
import { SpeakerAnnouncementWidget } from './components/SpeakerAnnouncementWidget';
import { AdminConfigModal } from './components/AdminConfigModal';

export default function App() {
  const [simState, setSimState] = useState<TrafficSimulationState>(trafficSimulator.getState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('highway');
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  // FIX: Quick Entry ke liye state
  const [quickPlate, setQuickPlate] = useState('');
  const [quickCamera, setQuickCamera] = useState('NH299-2');
  const [quickType, setQuickType] = useState<'Bike' | 'Car' | 'Truck' | 'Ambulance'>('Bike');
  const [quickSpeed, setQuickSpeed] = useState(45);
  const [quickHelmet, setQuickHelmet] = useState(true);

  useEffect(() => {
    // Start simulation loop
    trafficSimulator.start();

    // Subscribe to state updates
    const unsubscribe = trafficSimulator.subscribe(newState => {
      setSimState(newState);
    });

    return () => {
      unsubscribe();
      trafficSimulator.stop();
    };
  }, []);

  const selectedCamera = simState.cameras.find(c => c.id === selectedCameraId) || null;

  // FIX: Quick Entry se asli gaadi bhejo
  const sendQuickRealVehicle = () => {
    const clean = quickPlate.toUpperCase().trim().replace(/\s/g, '');
    if (!clean) { alert('Pehle Plate Number likhiye - jaise UP61AB1234'); return; }
    trafficSimulator.addRealVehicle(clean, quickType, quickSpeed, quickCamera, quickHelmet);
    setQuickPlate('');
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans">
      {/* Top Bar Contract */}
      <TopNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        bossConnected={simState.config.boss_pc_connected}
        soundEnabled={simState.config.sound_announcements_enabled}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
      />

      {/* FIX: REAL MODE PATTI - Sabse upar */}
      <div className="bg-emerald-950/80 border-b border-emerald-800 px-4 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2 justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-emerald-300">● REAL MODE ON</span>
            <span className="text-emerald-200/70">Nakli Gaadi Band - Sirf Asli Camera Data</span>
            <span className="bg-emerald-900 text-emerald-200 px-2 py-0.5 rounded font-mono">Gaadi: {simState.vehicles.length} | Challan: {simState.challans.length}</span>
          </div>
          <button
            onClick={() => { trafficSimulator.clearFakeVehicles(); alert('Saaf ho gaya - Ab road khaali hai'); }}
            className="text-[11px] px-3 py-1 bg-red-500 text-white font-bold rounded-lg"
          >
            🧹 Clear Fake / Saaf Karo
          </button>
        </div>
      </div>

      {/* FIX: QUICK ENTRY - Bina Camera Khole Gaadi Bhejo */}
      <div className="bg-slate-950/80 border-b border-slate-800 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-amber-300 whitespace-nowrap">🚗 Asli Gaadi Bhejo:</span>
          <input
            value={quickPlate}
            onChange={e => setQuickPlate(e.target.value.toUpperCase())}
            placeholder="UP61AB1234"
            className="flex-1 min-w-[140px] p-2 bg-slate-800 text-white rounded-lg font-mono tracking-widest border border-slate-700 text-sm"
          />
          <select value={quickCamera} onChange={e => setQuickCamera(e.target.value)} className="p-2 bg-slate-800 text-white rounded-lg border border-slate-700 text-sm">
            <option value="NH299-1">NH299-1 - C1 North</option>
            <option value="NH299-2">NH299-2 - C1 East</option>
            <option value="NH299-3">NH299-3 - C1 South</option>
            <option value="NH299-4">NH299-4 - C1 West</option>
            <option value="NH299-5">NH299-5 - C2 North</option>
            <option value="NH299-6">NH299-6 - C2 East</option>
            <option value="NH299-7">NH299-7 - C2 South</option>
            <option value="NH299-8">NH299-8 - C2 West</option>
            <option value="NH299-9">NH299-9 - Mid East</option>
            <option value="NH299-10">NH299-10 - Mid West</option>
          </select>
          <select value={quickType} onChange={e => setQuickType(e.target.value as any)} className="p-2 bg-slate-800 text-white rounded-lg border border-slate-700 text-sm">
            <option value="Bike">Bike</option>
            <option value="Car">Car</option>
            <option value="Truck">Truck</option>
            <option value="Ambulance">Ambulance</option>
          </select>
          <input type="number" value={quickSpeed} onChange={e => setQuickSpeed(Number(e.target.value))} className="w-20 p-2 bg-slate-800 text-white rounded-lg border border-slate-700 text-sm" placeholder="Speed" />
          {quickType === 'Bike' && (
            <label className="flex items-center gap-1 text-xs text-slate-300 whitespace-nowrap">
              <input type="checkbox" checked={quickHelmet} onChange={e => setQuickHelmet(e.target.checked)} /> Helmet?
            </label>
          )}
          <button onClick={sendQuickRealVehicle} className="px-4 py-2 bg-amber-500 text-slate-950 font-bold rounded-lg text-sm whitespace-nowrap">✅ BOSS PC KO BHEJO</button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Persistent Crossing Speaker Announcement Bar */}
        <SpeakerAnnouncementWidget
          lastAnnouncement={simState.lastAnnouncement}
          soundEnabled={simState.config.sound_announcements_enabled}
          announcementsList={simState.activeAnnouncements}
        />

        {/* Dynamic View Router */}
        {activeTab === 'highway' && (
          <HighwaySimulationView
            vehicles={simState.vehicles}
            cameras={simState.cameras}
            signals={simState.signals}
            density={simState.density}
            incidents={simState.incidents}
            bossConnected={simState.config.boss_pc_connected}
            onSelectCamera={id => setSelectedCameraId(id)}
            accidentActive={simState.accidentActive}
            jamActive={simState.jamActive}
          />
        )}

        {activeTab === 'boss_pc' && (
          <BossPCConsole
            cameras={simState.cameras}
            signals={simState.signals}
            incidents={simState.incidents}
            config={simState.config}
            density={simState.density}
          />
        )}

        {activeTab === 'edge_cameras' && (
          <EdgeCamerasGrid
            cameras={simState.cameras}
            vehicles={simState.vehicles}
            onSelectCamera={id => setSelectedCameraId(id)}
          />
        )}

        {activeTab === 'density_jam' && (
          <DensityJamView
            density={simState.density}
            vehicles={simState.vehicles}
            cameras={simState.cameras}
          />
        )}

        {activeTab === 'challans' && (
          <ChallanSystemView
            challans={simState.challans}
            stolenRegistry={simState.stolenRegistry}
            driverLicenses={simState.driverLicenses}
            speedLimit={simState.config.speed_limit_kmh}
          />
        )}

        {activeTab === 'network_packets' && (
          <NetworkPacketInspector
            packets={simState.packets}
            bossConnected={simState.config.boss_pc_connected}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            NH-299 Smart Traffic Management System · Dell 3310 Boss Controller + 10 Samsung A04e Edge AI Nodes
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Bandwidth Protocol: JSON Metadata · YOLOv8-Nano · EasyOCR · MFCC
          </div>
        </div>
      </footer>

      {/* Samsung A04e Edge Camera HUD Modal */}
      <EdgeCameraModal
        camera={selectedCamera}
        vehicles={simState.vehicles}
        onClose={() => setSelectedCameraId(null)}
      />

      {/* Admin Configuration & Signal Time Control Modal */}
      <AdminConfigModal
        config={simState.config}
        signals={simState.signals}
        cameras={simState.cameras}
        vehicles={simState.vehicles}
        density={simState.density}
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </div>
  );
}

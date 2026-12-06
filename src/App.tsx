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

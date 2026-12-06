import React, { useState } from 'react';
import {
  Vehicle,
  CameraNode,
  TrafficSignal,
  RoadDensityState,
  SignalColor,
  SystemIncident
} from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import {
  Car,
  Bike,
  Truck,
  AlertTriangle,
  Siren,
  Shield,
  Camera,
  Play,
  RotateCcw,
  Volume2,
  Radio,
  Zap,
  CheckCircle2,
  Info,
  ChevronRight
} from 'lucide-react';

interface HighwaySimulationViewProps {
  vehicles: Vehicle[];
  cameras: CameraNode[];
  signals: TrafficSignal[];
  density: RoadDensityState;
  incidents: SystemIncident[];
  bossConnected: boolean;
  onSelectCamera: (cameraId: string) => void;
  accidentActive: boolean;
  jamActive: boolean;
}

export const HighwaySimulationView: React.FC<HighwaySimulationViewProps> = ({
  vehicles,
  cameras,
  signals,
  density,
  incidents,
  bossConnected,
  onSelectCamera,
  accidentActive,
  jamActive
}) => {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Helper to get signal for crossing and direction
  const getSignal = (crossingId: 1 | 2, direction: 'North' | 'South' | 'East' | 'West'): TrafficSignal | undefined => {
    return signals.find(s => s.crossing_id === crossingId && s.direction === direction);
  };

  // Helper to get camera
  const getCamera = (id: string): CameraNode | undefined => {
    return cameras.find(c => c.id === id);
  };

  return (
    <div className="space-y-6">
      {/* Simulation Command Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>HIGHWAY SEGMENT</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 font-semibold">NH-299</span>
              <span aria-hidden="true">·</span>
              <span>2 CROSSINGS (CHAURAHA)</span>
              <span aria-hidden="true">·</span>
              <span>10 AI CAMERAS</span>
            </div>
            <h2 className="text-lg font-semibold text-white tracking-tight mt-0.5">
              Live Corridor Traffic & Edge Consensus
            </h2>
          </div>

          {/* Quick Simulation Injectors */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => trafficSimulator.spawnVehicle('Car')}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <Car className="w-3.5 h-3.5 text-blue-400" />
              + Car
            </button>
            <button
              onClick={() => trafficSimulator.spawnVehicle('Bike')}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5"
            >
              <Bike className="w-3.5 h-3.5 text-cyan-400" />
              + Bike
            </button>
            <button
              onClick={() => trafficSimulator.spawnVehicle('Ambulance', true)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-950/70 hover:bg-red-900/80 text-red-300 border border-red-700/80 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Siren className="w-3.5 h-3.5 text-red-400 animate-pulse" />
              Ambulance Siren (Corridor)
            </button>
            <button
              onClick={() => trafficSimulator.spawnVehicle('VIP', true)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-amber-950/70 hover:bg-amber-900/80 text-amber-300 border border-amber-700/80 transition-colors flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              VIP Convoy
            </button>
            <button
              onClick={() => trafficSimulator.spawnVehicle('Bike', false, true)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-purple-950/70 hover:bg-purple-900/80 text-purple-300 border border-purple-700/80 transition-colors flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-purple-400" />
              Stolen Vehicle
            </button>
            {accidentActive ? (
              <button
                onClick={() => trafficSimulator.clearAccident()}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-900 hover:bg-emerald-800 text-emerald-200 border border-emerald-600 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Accident
              </button>
            ) : (
              <button
                onClick={() => trafficSimulator.triggerAccident()}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-700 transition-colors flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-rose-400" />
                Simulate Accident (96dB)
              </button>
            )}
          </div>
        </div>

        {/* Emergency Alert Banner if Accident or Jam */}
        {accidentActive && (
          <div className="mt-3 p-3 rounded-lg bg-rose-950/70 border border-rose-800 flex items-center justify-between text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-rose-400 shrink-0 animate-bounce" />
              <span>
                <strong>CRITICAL COLLISION AT CROSSING 1:</strong> 96dB Crash Sound Detected · Auto Red Lock · Medical Dispatch Active · Double Safety: Camera NH299-1 + Dell 3310 Acting Simultaneously.
              </span>
            </div>
            <button
              onClick={() => trafficSimulator.clearAccident()}
              className="px-2 py-1 bg-rose-800 hover:bg-rose-700 text-white rounded text-[11px] font-medium"
            >
              Reset
            </button>
          </div>
        )}

        {jamActive && !accidentActive && (
          <div className="mt-3 p-3 rounded-lg bg-amber-950/70 border border-amber-800 flex items-center justify-between text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>TRAFFIC JAM DETECTED:</strong> Density ({density.current_density} veh/1000m²) exceeded limit ({density.max_density_threshold}). Speaker Announcing: <em>"Jam se nikalne me 15 minute lagenge, jaldi hai to dusre route se jayein"</em>.
              </span>
            </div>
            <span className="font-mono text-amber-400 text-[11px]">DIVERSION ACTIVE</span>
          </div>
        )}
      </div>

      {/* Main Schematic Representation of NH-299 */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 relative overflow-hidden">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              NH-299 Corridor Architecture
            </span>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Green (Pass)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Yellow (2s)
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Red (3s)
              </span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">Core Rule: Max 5s Wait Cap</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Operating Mode:</span>
            <span className={`font-mono font-medium ${bossConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
              {bossConnected ? 'Boss PC Dell 3310 Managed' : 'Autonomous P2P Standalone'}
            </span>
          </div>
        </div>

        {/* 2-Crossing Corridor Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch min-h-[520px]">
          {/* Crossing 1 (Chauraha 1) - Columns 1-4 */}
          <div className="lg:col-span-4 bg-slate-950/80 rounded-xl border border-slate-800/80 p-4 flex flex-col justify-between relative">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white tracking-wide">CROSSING 1</span>
                <span className="text-[11px] text-slate-400">Kashi Chowk</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Cameras: NH299-1 to 4</span>
            </div>

            {/* 4-Way Intersection Schematic */}
            <div className="relative w-full h-80 my-auto bg-slate-900/60 rounded-lg border border-slate-800 flex items-center justify-center overflow-hidden">
              {/* Road Asphalt Cross */}
              <div className="absolute inset-y-0 w-24 bg-slate-800/90 border-x border-dashed border-slate-700/60 flex justify-center">
                <div className="w-[1px] h-full border-r border-amber-500/40" />
              </div>
              <div className="absolute inset-x-0 h-24 bg-slate-800/90 border-y border-dashed border-slate-700/60 flex items-center">
                <div className="h-[1px] w-full border-b border-amber-500/40" />
              </div>

              {/* Center Box */}
              <div className="absolute w-24 h-24 bg-slate-800 border border-slate-700/50 flex flex-col items-center justify-center text-[10px] text-slate-400 z-10 pointer-events-none">
                <span className="font-semibold text-slate-200">CHAURAHA 1</span>
                <span className="text-[9px] text-slate-400">Consensus Box</span>
              </div>

              {/* NORTH ARM (NH299-1) */}
              <div className="absolute top-2 inset-x-0 flex flex-col items-center z-20">
                <div className="flex items-center gap-2">
                  <SignalDisplay signal={getSignal(1, 'North')} />
                  <CameraBadge
                    camera={getCamera('NH299-1')}
                    onClick={() => onSelectCamera('NH299-1')}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400 mt-1">North In (NH299-1)</span>
              </div>

              {/* SOUTH ARM (NH299-3) */}
              <div className="absolute bottom-2 inset-x-0 flex flex-col items-center z-20">
                <span className="text-[10px] font-mono text-slate-400 mb-1">South In (NH299-3)</span>
                <div className="flex items-center gap-2">
                  <SignalDisplay signal={getSignal(1, 'South')} />
                  <CameraBadge
                    camera={getCamera('NH299-3')}
                    onClick={() => onSelectCamera('NH299-3')}
                  />
                </div>
              </div>

              {/* WEST ARM (NH299-4) */}
              <div className="absolute left-2 inset-y-0 flex flex-col justify-center items-start z-20">
                <div className="flex items-center gap-1.5">
                  <CameraBadge
                    camera={getCamera('NH299-4')}
                    onClick={() => onSelectCamera('NH299-4')}
                  />
                  <SignalDisplay signal={getSignal(1, 'West')} vertical />
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-1">West In</span>
              </div>

              {/* EAST ARM (NH299-2) -> Connects to Middle Highway */}
              <div className="absolute right-2 inset-y-0 flex flex-col justify-center items-end z-20">
                <div className="flex items-center gap-1.5">
                  <SignalDisplay signal={getSignal(1, 'East')} vertical />
                  <CameraBadge
                    camera={getCamera('NH299-2')}
                    onClick={() => onSelectCamera('NH299-2')}
                  />
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-1">East (To Mid)</span>
              </div>

              {/* Render Vehicles on Crossing 1 */}
              {vehicles
                .filter(v => v.crossing_id === 1)
                .map(v => (
                  <VehicleNode
                    key={`${v.id}-c1`}
                    vehicle={v}
                    onClick={() => setSelectedVehicle(v)}
                  />
                ))}
            </div>

            {/* Bottom Status bar for Crossing 1 */}
            <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">P2P Mesh: 4 Nodes Sync</span>
              <span className="text-[11px] text-amber-400">
                Active Priority: {signals.find(s => s.crossing_id === 1 && s.color === 'GREEN')?.direction || 'North'}
              </span>
            </div>
          </div>

          {/* MIDDLE HIGHWAY CORRIDOR (NH299-9 & NH299-10) - Columns 5-7 */}
          <div className="lg:col-span-3 bg-slate-950/80 rounded-xl border border-slate-800/80 p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white tracking-wide">MIDDLE CORRIDOR</span>
                  <span className="text-[10px] text-slate-400">500m Stretch</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">NH299-9 & 10</span>
              </div>

              {/* Density Formula Display */}
              <div className="bg-slate-900/80 rounded-lg p-2.5 border border-slate-800 mb-3 text-xs space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Stranded Vehicles:</span>
                  <span className="font-mono font-bold text-white">{density.current_stranded_count}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Road Area:</span>
                  <span className="font-mono text-slate-300">{density.road_area_sqm} m²</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-slate-800">
                  <span className="text-slate-400">Density (veh/1000m²):</span>
                  <span className={`font-mono font-bold ${density.is_jammed ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {density.current_density} / {density.max_density_threshold}
                  </span>
                </div>
              </div>
            </div>

            {/* Middle Highway Lanes Schematic */}
            <div className="relative w-full h-56 bg-slate-900/90 rounded-lg border border-slate-800 p-2 flex flex-col justify-around overflow-hidden">
              {/* Lane A: Eastbound (Crossing 1 -> Crossing 2) */}
              <div className="relative h-20 bg-slate-800/90 rounded border-y border-dashed border-slate-700 p-1 flex items-center justify-between">
                <div className="absolute left-2 top-1 flex items-center gap-1 z-10">
                  <CameraBadge
                    camera={getCamera('NH299-9')}
                    onClick={() => onSelectCamera('NH299-9')}
                  />
                  <span className="text-[9px] font-mono text-cyan-300">NH299-9 (Lane A Eastbound)</span>
                </div>
                <div className="w-full h-[1px] bg-amber-500/30" />
                <span className="absolute right-2 bottom-1 text-[9px] text-slate-400 flex items-center gap-0.5">
                  Towards Crossing 2 <ChevronRight className="w-2.5 h-2.5" />
                </span>
              </div>

              {/* Lane B: Westbound (Crossing 2 -> Crossing 1) */}
              <div className="relative h-20 bg-slate-800/90 rounded border-y border-dashed border-slate-700 p-1 flex items-center justify-between mt-2">
                <div className="absolute right-2 top-1 flex items-center gap-1 z-10">
                  <span className="text-[9px] font-mono text-cyan-300">NH299-10 (Lane B Westbound)</span>
                  <CameraBadge
                    camera={getCamera('NH299-10')}
                    onClick={() => onSelectCamera('NH299-10')}
                  />
                </div>
                <div className="w-full h-[1px] bg-amber-500/30" />
                <span className="absolute left-2 bottom-1 text-[9px] text-slate-400 flex items-center gap-0.5">
                  Towards Crossing 1 <ChevronRight className="w-2.5 h-2.5 rotate-180" />
                </span>
              </div>

              {/* Middle Vehicles Render */}
              {vehicles
                .filter(v => v.crossing_id === 'mid')
                .map((v, i) => (
                  <div
                    key={`${v.id}-mid`}
                    onClick={() => setSelectedVehicle(v)}
                    className="absolute cursor-pointer transition-all duration-700 z-20"
                    style={{
                      left: `${Math.min(85, Math.max(10, v.x))}%`,
                      top: v.direction === 'Mid-Eastbound' ? '28%' : '72%',
                      transform: 'translate(-50%, -50%)'
                    }}
                  >
                    <div className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono flex items-center gap-1 text-slate-200 hover:border-amber-400 shadow">
                      {v.type === 'Car' && <Car className="w-3 h-3 text-blue-400" />}
                      {v.type === 'Bike' && <Bike className="w-3 h-3 text-cyan-400" />}
                      {v.type === 'Truck' && <Truck className="w-3 h-3 text-slate-400" />}
                      {v.vehicle_no.slice(0, 6)}
                    </div>
                  </div>
                ))}
            </div>

            {/* Early Warning Feed Pill */}
            <div className="mt-3 bg-slate-900/60 rounded p-2 border border-slate-800 text-[11px] text-slate-300 space-y-1">
              <div className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                <Radio className="w-3 h-3 animate-pulse" />
                Early Warning Telemetry
              </div>
              <p className="text-slate-400 text-[10px] leading-tight">
                Middle cameras send speed & platoon ETA warnings to Crossing 1 & 2 before vehicles arrive.
              </p>
            </div>
          </div>

          {/* Crossing 2 (Chauraha 2) - Columns 8-11 */}
          <div className="lg:col-span-4 bg-slate-950/80 rounded-xl border border-slate-800/80 p-4 flex flex-col justify-between relative">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white tracking-wide">CROSSING 2</span>
                <span className="text-[11px] text-slate-400">Ganga Junction</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Cameras: NH299-5 to 8</span>
            </div>

            {/* 4-Way Intersection Schematic */}
            <div className="relative w-full h-80 my-auto bg-slate-900/60 rounded-lg border border-slate-800 flex items-center justify-center overflow-hidden">
              {/* Road Asphalt Cross */}
              <div className="absolute inset-y-0 w-24 bg-slate-800/90 border-x border-dashed border-slate-700/60 flex justify-center">
                <div className="w-[1px] h-full border-r border-amber-500/40" />
              </div>
              <div className="absolute inset-x-0 h-24 bg-slate-800/90 border-y border-dashed border-slate-700/60 flex items-center">
                <div className="h-[1px] w-full border-b border-amber-500/40" />
              </div>

              {/* Center Box */}
              <div className="absolute w-24 h-24 bg-slate-800 border border-slate-700/50 flex flex-col items-center justify-center text-[10px] text-slate-400 z-10 pointer-events-none">
                <span className="font-semibold text-slate-200">CHAURAHA 2</span>
                <span className="text-[9px] text-slate-400">Consensus Box</span>
              </div>

              {/* NORTH ARM (NH299-5) */}
              <div className="absolute top-2 inset-x-0 flex flex-col items-center z-20">
                <div className="flex items-center gap-2">
                  <SignalDisplay signal={getSignal(2, 'North')} />
                  <CameraBadge
                    camera={getCamera('NH299-5')}
                    onClick={() => onSelectCamera('NH299-5')}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400 mt-1">North In (NH299-5)</span>
              </div>

              {/* SOUTH ARM (NH299-7) */}
              <div className="absolute bottom-2 inset-x-0 flex flex-col items-center z-20">
                <span className="text-[10px] font-mono text-slate-400 mb-1">South In (NH299-7)</span>
                <div className="flex items-center gap-2">
                  <SignalDisplay signal={getSignal(2, 'South')} />
                  <CameraBadge
                    camera={getCamera('NH299-7')}
                    onClick={() => onSelectCamera('NH299-7')}
                  />
                </div>
              </div>

              {/* WEST ARM (NH299-8) -> Connects from Middle Corridor */}
              <div className="absolute left-2 inset-y-0 flex flex-col justify-center items-start z-20">
                <div className="flex items-center gap-1.5">
                  <CameraBadge
                    camera={getCamera('NH299-8')}
                    onClick={() => onSelectCamera('NH299-8')}
                  />
                  <SignalDisplay signal={getSignal(2, 'West')} vertical />
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-1">West (From Mid)</span>
              </div>

              {/* EAST ARM (NH299-6) */}
              <div className="absolute right-2 inset-y-0 flex flex-col justify-center items-end z-20">
                <div className="flex items-center gap-1.5">
                  <SignalDisplay signal={getSignal(2, 'East')} vertical />
                  <CameraBadge
                    camera={getCamera('NH299-6')}
                    onClick={() => onSelectCamera('NH299-6')}
                  />
                </div>
                <span className="text-[9px] font-mono text-slate-400 mt-1">East In (NH299-6)</span>
              </div>

              {/* Render Vehicles on Crossing 2 */}
              {vehicles
                .filter(v => v.crossing_id === 2)
                .map(v => (
                  <VehicleNode
                    key={`${v.id}-c2`}
                    vehicle={v}
                    onClick={() => setSelectedVehicle(v)}
                  />
                ))}
            </div>

            {/* Bottom Status bar for Crossing 2 */}
            <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">P2P Mesh: 4 Nodes Sync</span>
              <span className="text-[11px] text-amber-400">
                Active Priority: {signals.find(s => s.crossing_id === 2 && s.color === 'GREEN')?.direction || 'North'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Vehicle OCR Inspector Modal / Drawer */}
      {selectedVehicle && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
              {selectedVehicle.type === 'Bike' && <Bike className="w-5 h-5 text-cyan-400" />}
              {selectedVehicle.type === 'Car' && <Car className="w-5 h-5 text-blue-400" />}
              {selectedVehicle.type === 'Truck' && <Truck className="w-5 h-5 text-slate-400" />}
              {selectedVehicle.type === 'Ambulance' && <Siren className="w-5 h-5 text-red-400 animate-pulse" />}
              {selectedVehicle.type === 'VIP' && <Shield className="w-5 h-5 text-amber-400" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-white text-sm bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  {selectedVehicle.vehicle_no}
                </span>
                <span className="text-xs text-slate-400">{selectedVehicle.type}</span>
                {selectedVehicle.is_stolen && (
                  <span className="text-xs font-semibold text-rose-400 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800">
                    MATCHED STOLEN LIST
                  </span>
                )}
                {selectedVehicle.is_emergency && (
                  <span className="text-xs font-semibold text-red-400 bg-red-950/60 px-1.5 py-0.5 rounded border border-red-800">
                    EMERGENCY PRIORITY
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1">
                <span>Speed: <strong className="text-white font-mono">{Math.round(selectedVehicle.speed_kmh)} km/h</strong></span>
                <span>·</span>
                <span>Direction: <strong className="text-white">{selectedVehicle.direction}</strong></span>
                <span>·</span>
                {selectedVehicle.type === 'Bike' && (
                  <span>Helmet: <strong className={selectedVehicle.helmet ? 'text-emerald-400' : 'text-rose-400'}>{selectedVehicle.helmet ? 'WORN' : 'NOT WORN (Challan)'}</strong></span>
                )}
                {selectedVehicle.type === 'Car' && (
                  <>
                    <span>Seatbelt: <strong className={selectedVehicle.seatbelt ? 'text-emerald-400' : 'text-rose-400'}>{selectedVehicle.seatbelt ? 'FASTENED' : 'NOT FASTENED'}</strong></span>
                    <span>·</span>
                    <span>Black Film: <strong className={selectedVehicle.black_film ? 'text-rose-400' : 'text-slate-300'}>{selectedVehicle.black_film ? 'VIOLATION' : 'CLEAN'}</strong></span>
                  </>
                )}
                <span>·</span>
                <span>Stopped Time: <strong className="text-white font-mono">{selectedVehicle.stopped_time_s}s</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedVehicle(null)}
              className="px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-components
const SignalDisplay: React.FC<{ signal?: TrafficSignal; vertical?: boolean }> = ({ signal, vertical }) => {
  if (!signal) return null;
  const isGreen = signal.color === 'GREEN';
  const isYellow = signal.color === 'YELLOW';
  const isRed = signal.color === 'RED';

  return (
    <div className={`p-1 bg-slate-950 border border-slate-800 rounded-md shadow flex ${vertical ? 'flex-col' : 'flex-row'} items-center gap-1`}>
      <span className={`w-2.5 h-2.5 rounded-full transition-all ${isRed ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]' : 'bg-rose-950/40'}`} />
      <span className={`w-2.5 h-2.5 rounded-full transition-all ${isYellow ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'bg-amber-950/40'}`} />
      <span className={`w-2.5 h-2.5 rounded-full transition-all ${isGreen ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-emerald-950/40'}`} />
      <span className="font-mono text-[9px] text-slate-300 font-bold px-0.5 tabular-nums">
        {signal.timer_s}s
      </span>
    </div>
  );
};

const CameraBadge: React.FC<{ camera?: CameraNode; onClick: () => void }> = ({ camera, onClick }) => {
  if (!camera) return null;
  return (
    <button
      onClick={onClick}
      title={`${camera.name} (${camera.device_model}) - Click to inspect Samsung A04e Edge HUD`}
      className="p-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-400 hover:text-cyan-300 transition-colors shadow-sm"
    >
      <Camera className="w-3.5 h-3.5" />
    </button>
  );
};

const VehicleNode: React.FC<{ vehicle: Vehicle; onClick: () => void }> = ({ vehicle, onClick }) => {
  // Compute screen coordinates inside crossing box
  let x = vehicle.x;
  let y = vehicle.y;

  return (
    <div
      onClick={onClick}
      title={`${vehicle.vehicle_no} (${vehicle.type}) - ${vehicle.speed_kmh} km/h - Click to view OCR`}
      className="absolute cursor-pointer transition-all duration-700 z-30"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: 'translate(-50%, -50%)'
      }}
    >
      <div
        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-medium flex items-center gap-1 shadow-md border ${
          vehicle.status === 'ACCIDENT'
            ? 'bg-rose-950 border-rose-500 text-rose-200 animate-pulse'
            : vehicle.is_emergency
            ? 'bg-red-900 border-red-400 text-white animate-bounce'
            : vehicle.is_stolen
            ? 'bg-purple-950 border-purple-500 text-purple-200'
            : vehicle.status === 'WAITING'
            ? 'bg-amber-950/90 border-amber-600 text-amber-200'
            : 'bg-slate-900/95 border-slate-700 text-slate-200 hover:border-amber-400'
        }`}
      >
        {vehicle.type === 'Bike' && <Bike className="w-2.5 h-2.5 text-cyan-400" />}
        {vehicle.type === 'Car' && <Car className="w-2.5 h-2.5 text-blue-400" />}
        {vehicle.type === 'Truck' && <Truck className="w-2.5 h-2.5 text-slate-400" />}
        {vehicle.type === 'Ambulance' && <Siren className="w-2.5 h-2.5 text-red-300" />}
        {vehicle.type === 'VIP' && <Shield className="w-2.5 h-2.5 text-amber-300" />}
        <span>{vehicle.vehicle_no.slice(0, 6)}</span>
        {vehicle.stopped_time_s > 0 && (
          <span className="text-[8px] text-amber-400 font-bold">({vehicle.stopped_time_s}s)</span>
        )}
      </div>
    </div>
  );
};

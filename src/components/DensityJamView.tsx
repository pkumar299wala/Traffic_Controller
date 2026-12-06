import React from 'react';
import { RoadDensityState, Vehicle, CameraNode } from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import {
  Gauge,
  AlertTriangle,
  Radio,
  Compass,
  ArrowRight,
  TrendingUp,
  Volume2,
  CheckCircle,
  Car
} from 'lucide-react';

interface DensityJamViewProps {
  density: RoadDensityState;
  vehicles: Vehicle[];
  cameras: CameraNode[];
}

export const DensityJamView: React.FC<DensityJamViewProps> = ({
  density,
  vehicles,
  cameras
}) => {
  const strandedVehicles = vehicles.filter(v => v.crossing_id === 'mid');
  const cam9 = cameras.find(c => c.id === 'NH299-9');
  const cam10 = cameras.find(c => c.id === 'NH299-10');

  const handleSimulateJam = () => {
    // Spawn 6 vehicles in the middle to breach the density threshold
    for (let i = 0; i < 6; i++) {
      trafficSimulator.spawnVehicle('Car');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner explaining the math formula */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>ALGORITHMIC DENSITY ENGINE</span>
              <span aria-hidden="true">·</span>
              <span>SECTION 4 & 6 SPECIFICATION</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight mt-0.5">
              Vehicle Density & Middle Early Warning System
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Formula: <code className="text-amber-400 bg-slate-950 px-1.5 py-0.5 rounded font-mono">Vehicle_Density = Stranded_Vehicles / Road_Area</code>.
              When Camera NH299-1 sees a vehicle entering, count increments by +1. When the destination camera logs the vehicle exit, it sends a P2P "Minus 1" signal.
            </p>
          </div>

          <button
            onClick={handleSimulateJam}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            <Car className="w-4 h-4" />
            + Flood Segment (Test Jam & Diversion)
          </button>
        </div>
      </div>

      {/* Main Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stranded Count */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Stranded Vehicles</span>
            <Car className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tabular-nums">
            {density.current_stranded_count}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Vehicles between Crossing 1 and 2
          </span>
        </div>

        {/* Road Area */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Road Segment Area</span>
            <Compass className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white tabular-nums">
            {density.road_area_sqm} <span className="text-xs text-slate-400 font-sans">m²</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            500m length × 4 lanes width
          </span>
        </div>

        {/* Current Density */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Current Density</span>
            <Gauge className={`w-4 h-4 ${density.is_jammed ? 'text-rose-400' : 'text-emerald-400'}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${density.is_jammed ? 'text-rose-400' : 'text-emerald-400'}`}>
            {density.current_density} <span className="text-xs text-slate-400 font-sans">veh/1000m²</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            Max Limit: {density.max_density_threshold} veh/1000m²
          </span>
        </div>

        {/* Jam Status */}
        <div className={`border rounded-xl p-4 ${
          density.is_jammed
            ? 'bg-rose-950/40 border-rose-800 text-rose-200'
            : 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
        }`}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span>Highway State</span>
            {density.is_jammed ? <AlertTriangle className="w-4 h-4 text-rose-400" /> : <CheckCircle className="w-4 h-4 text-emerald-400" />}
          </div>
          <div className="text-lg font-bold tracking-tight">
            {density.is_jammed ? 'TRAFFIC JAM DETECTED' : 'FLOWING NOMINAL'}
          </div>
          <span className="text-[10px] opacity-80 mt-1 block">
            {density.is_jammed ? `Diversion active (${density.jam_duration_s}s)` : 'Zero congestion observed'}
          </span>
        </div>
      </div>

      {/* Middle Cameras Early Warning Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-white tracking-tight flex items-center gap-2 mb-3">
          <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
          Middle Monitoring Cameras (NH299-9 & NH299-10) Early Warning Protocol
        </h3>
        <p className="text-xs text-slate-400 mb-4 leading-relaxed">
          Positioned at the midpoint of NH-299, these two cameras detect vehicle speed and platoon size in advance. They broadcast early ETA signals to the incoming Crossing Boss Camera so signals can clear lanes before vehicles even arrive.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Camera NH299-9 Box */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono font-bold text-white text-xs">NH299-9 (Lane A Eastbound)</span>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
                Facing Crossing 2
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Monitors vehicles moving from Crossing 1 towards Crossing 2.
            </p>
            <div className="mt-3 bg-slate-900 p-2.5 rounded border border-slate-800 font-mono text-[11px] text-emerald-300">
              <code>
                {`"Prepare: ${Math.max(1, strandedVehicles.length)} vehicles coming from West, Speed 48 km/h, ETA 8 sec"`}
              </code>
            </div>
          </div>

          {/* Camera NH299-10 Box */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono font-bold text-white text-xs">NH299-10 (Lane B Westbound)</span>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
                Facing Crossing 1
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Monitors vehicles moving from Crossing 2 towards Crossing 1.
            </p>
            <div className="mt-3 bg-slate-900 p-2.5 rounded border border-slate-800 font-mono text-[11px] text-emerald-300">
              <code>
                {`"Prepare: 2 vehicles coming from East, Speed 52 km/h, ETA 7 sec"`}
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* Traffic Jam & Route Diversion Card */}
      <div className={`p-5 rounded-xl border ${
        density.is_jammed
          ? 'bg-amber-950/30 border-amber-800'
          : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-5 h-5 ${density.is_jammed ? 'text-amber-400' : 'text-slate-500'}`} />
            <h4 className="text-sm font-semibold text-white">
              Traffic Jam Route Diversion & Crossing Speaker Announcement
            </h4>
          </div>
          <span className="text-xs font-mono text-slate-400">Section 4 Logic</span>
        </div>

        <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
          <p>
            When <code className="text-amber-400">Vehicle_Density &gt; MAX_DENSITY</code>:
          </p>
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-amber-300">
            <strong>Speaker Announcement Triggered:</strong><br />
            "Jam se nikalne me 15 minute lagenge, jaldi hai to dusre route se jayein"
          </div>
          <p className="text-slate-400">
            Automated Signal Action: Crossing 1 and Crossing 2 upstream signals automatically throttle incoming traffic while green time is maximized for vehicles clearing out of the congested corridor.
          </p>
        </div>
      </div>
    </div>
  );
};

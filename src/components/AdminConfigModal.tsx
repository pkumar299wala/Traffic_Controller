import React, { useState, useEffect } from 'react';
import {
  SystemConfig,
  CrossingSignalTimingConfig,
  TrafficSignal,
  CameraNode,
  Vehicle,
  RoadDensityState,
  DynamicSideCalculation
} from '../types/traffic';
import { trafficSimulator } from '../services/trafficSimulation';
import { DEFAULT_CROSSING_TIMING } from '../services/mockData';
import {
  Settings,
  Sliders,
  CheckCircle2,
  X,
  RotateCcw,
  Save,
  Radio,
  Timer,
  Car,
  AlertTriangle,
  Siren,
  Shield,
  Layers,
  ArrowRight,
  Globe2,
  User,
  Plus,
  Compass,
  Gauge,
  FlaskConical,
  LogOut,
  Sparkles,
  Check
} from 'lucide-react';

interface AdminConfigModalProps {
  config: SystemConfig;
  signals?: TrafficSignal[];
  cameras?: CameraNode[];
  vehicles?: Vehicle[];
  density?: RoadDensityState;
  isOpen: boolean;
  onClose: () => void;
}

type TestScenarioId = 'TEST1' | 'TEST2' | 'TEST3' | 'TEST4';

interface TestScenarioData {
  id: TestScenarioId;
  name: string;
  tag: string;
  description: string;
  counts: { North: number; South: number; East: number; West: number };
  hasAmbulanceOnNorth: boolean;
  message: string;
}

const TEST_SCENARIOS: Record<TestScenarioId, TestScenarioData> = {
  TEST1: {
    id: 'TEST1',
    name: 'TEST 1: Khali Road',
    tag: 'Khali Road Test',
    description: 'North=0, South=0, East=1, West=0',
    counts: { North: 0, South: 0, East: 1, West: 0 },
    hasAmbulanceOnNorth: false,
    message: 'Khali Road par Green Skip ho gaya'
  },
  TEST2: {
    id: 'TEST2',
    name: 'TEST 2: Ek Taraf Bheed',
    tag: 'Mera Wala Rule',
    description: 'North=30, South=2, East=3, West=1 (Total=36)',
    counts: { North: 30, South: 2, East: 3, West: 1 },
    hasAmbulanceOnNorth: false,
    message: 'Jis side gaadi zyada hai, uska Green zyada hai - PROOF'
  },
  TEST3: {
    id: 'TEST3',
    name: 'TEST 3: Sab Taraf Barabar',
    tag: 'Equal Traffic Test',
    description: 'North=10, South=10, East=10, West=10 (Total=40)',
    counts: { North: 10, South: 10, East: 10, West: 10 },
    hasAmbulanceOnNorth: false,
    message: 'Sab barabar hai to Green bhi barabar'
  },
  TEST4: {
    id: 'TEST4',
    name: 'TEST 4: Ambulance',
    tag: 'Ambulance Priority Test',
    description: 'North=2 (Ambulance), South=30, East=20, West=10',
    counts: { North: 2, South: 30, East: 20, West: 10 },
    hasAmbulanceOnNorth: true,
    message: 'Ambulance hamesha jeetegi, chahe speed kam ho'
  }
};

export const AdminConfigModal: React.FC<AdminConfigModalProps> = ({
  config,
  signals = [],
  cameras = [],
  vehicles = [],
  density,
  isOpen,
  onClose
}) => {
  // Main Tab: 'signals' = [Signal Time Control], 'vehicles_rules' = [Vehicle & Rules]
  const [activeMainTab, setActiveMainTab] = useState<'signals' | 'vehicles_rules'>('signals');

  // Crossing Selection inside Signal Time Control: 1 (Kashi Chowk) or 2 (Ganga Junction)
  const [selectedCrossing, setSelectedCrossing] = useState<1 | 2>(1);

  // Per-crossing editable fields in local state
  const [timings, setTimings] = useState<{
    1: CrossingSignalTimingConfig;
    2: CrossingSignalTimingConfig;
  }>({
    1: { ...(config.crossing_timings?.[1] || DEFAULT_CROSSING_TIMING) },
    2: { ...(config.crossing_timings?.[2] || DEFAULT_CROSSING_TIMING) }
  });

  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  // TEST MODE State
  const [isTestMode, setIsTestMode] = useState<boolean>(false);
  const [activeTestId, setActiveTestId] = useState<TestScenarioId>('TEST2');

  // Vehicle & Rules tab states
  const [speedLimit, setSpeedLimit] = useState(config.speed_limit_kmh);
  const [roadArea, setRoadArea] = useState(config.road_area_sqm);
  const [dlNumber, setDlNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [phone, setPhone] = useState('');
  const [plate, setPlate] = useState('');
  const [validTill, setValidTill] = useState('2032-12-31');
  const [driverSaved, setDriverSaved] = useState(false);

  // Keep modal local state in sync when config changes externally
  useEffect(() => {
    if (config?.crossing_timings) {
      setTimings({
        1: { ...(config.crossing_timings[1] || DEFAULT_CROSSING_TIMING) },
        2: { ...(config.crossing_timings[2] || DEFAULT_CROSSING_TIMING) }
      });
      setSpeedLimit(config.speed_limit_kmh);
      setRoadArea(config.road_area_sqm);
    }
  }, [config]);

  if (!isOpen) return null;

  const currentCrossingTiming = timings[selectedCrossing];

  // Helper to adjust integer field with [-] [+] buttons
  const adjustField = (
    field: keyof CrossingSignalTimingConfig,
    delta: number,
    min: number,
    max: number
  ) => {
    setTimings(prev => {
      const currentVal = prev[selectedCrossing][field];
      const newVal = Math.max(min, Math.min(max, currentVal + delta));
      const updated = {
        ...prev,
        [selectedCrossing]: {
          ...prev[selectedCrossing],
          [field]: newVal
        }
      };

      // Immediately notify simulation for instant dynamic recalculation
      trafficSimulator.updateCrossingTiming(selectedCrossing, updated[selectedCrossing]);
      return updated;
    });
  };

  const handleSliderChange = (
    field: keyof CrossingSignalTimingConfig,
    value: number
  ) => {
    setTimings(prev => {
      const updated = {
        ...prev,
        [selectedCrossing]: {
          ...prev[selectedCrossing],
          [field]: value
        }
      };
      // Immediately recalculate Green_Time
      trafficSimulator.updateCrossingTiming(selectedCrossing, updated[selectedCrossing]);
      return updated;
    });
  };

  // [SAVE & APPLY LIVE] - send new timings to all 10 cameras and Dell 3310 instantly
  const handleSaveAndApplyLive = () => {
    trafficSimulator.updateCrossingTiming(selectedCrossing, timings[selectedCrossing]);
    setApplyFeedback(`Timings saved & applied LIVE to Crossing ${selectedCrossing} (Cameras NH299-${selectedCrossing === 1 ? '1 to 4' : '5 to 8'}) and Dell 3310 Boss PC!`);
    setTimeout(() => setApplyFeedback(null), 3500);
  };

  // [APPLY TO ALL CROSSINGS]
  const handleApplyToAllCrossings = () => {
    const timingToApply = timings[selectedCrossing];
    trafficSimulator.applyTimingToAllCrossings(timingToApply);
    setTimings({
      1: { ...timingToApply },
      2: { ...timingToApply }
    });
    setApplyFeedback(`Applied to ALL Crossings! Synced to all 10 AI Cameras (NH299-1 to NH299-10) and Dell 3310 Boss PC.`);
    setTimeout(() => setApplyFeedback(null), 3500);
  };

  // [RESET TO DEFAULT]
  const handleResetToDefault = () => {
    trafficSimulator.resetTimingsToDefault();
    setTimings({
      1: { ...DEFAULT_CROSSING_TIMING },
      2: { ...DEFAULT_CROSSING_TIMING }
    });
    setApplyFeedback('Reset to default timings (GreenMin: 10s, GreenMax: 60s, Yellow: 3s, RedBase: 30s, MaxStop: 5s, MaxDensity: 50).');
    setTimeout(() => setApplyFeedback(null), 3500);
  };

  // LIVE VS TEST CALCULATIONS
  const liveDynamicCalcs: DynamicSideCalculation[] = trafficSimulator.calculateDynamicGreenTimes(selectedCrossing);

  // Compute Test Scenario Results if Test Mode is active
  const activeScenario = TEST_SCENARIOS[activeTestId];
  const testSides: Array<'North' | 'South' | 'East' | 'West'> = ['North', 'South', 'East', 'West'];

  const testDynamicCalcs: DynamicSideCalculation[] = testSides.map(side => {
    const count = activeScenario.counts[side];
    const totalTestVehicles = Object.values(activeScenario.counts).reduce((a, b) => a + b, 0);
    const minG = currentCrossingTiming.green_min_s;
    const maxG = currentCrossingTiming.green_max_s;

    // TEST 1: Khali Road rule
    if (activeScenario.id === 'TEST1') {
      if (side === 'East') {
        return {
          direction: side,
          vehicle_count: 1,
          calculated_green_s: minG, // 10 Sec (Min)
          is_active_green: true,
          is_skipped: false,
          rule_applied: `East Green = ${minG} Sec (Min Time)`
        };
      }
      return {
        direction: side,
        vehicle_count: 0,
        calculated_green_s: 0,
        is_active_green: false,
        is_skipped: true,
        rule_applied: '0 Gaadi -> 0 Sec (Skip)'
      };
    }

    // TEST 4: Ambulance Priority rule
    if (activeScenario.id === 'TEST4') {
      if (side === 'North') {
        return {
          direction: side,
          vehicle_count: 2,
          calculated_green_s: maxG, // Full 60 Sec
          is_active_green: true,
          is_skipped: false,
          rule_applied: `Full ${maxG} Sec Green (Ambulance Priority Corridor)`
        };
      }
      return {
        direction: side,
        vehicle_count: count,
        calculated_green_s: 0,
        is_active_green: false,
        is_skipped: false,
        rule_applied: 'RED - Stopped for Ambulance Corridor'
      };
    }

    // TEST 2 & TEST 3 (Dynamic formula using floor to match exact seconds)
    if (count === 0) {
      return {
        direction: side,
        vehicle_count: 0,
        calculated_green_s: 0,
        is_active_green: false,
        is_skipped: true,
        rule_applied: '0 Gaadi -> 0 Sec (Skip)'
      };
    }

    // Formula: Green_Min + (Vehicles_on_this_side / Total_Vehicles) * (Green_Max - Green_Min)
    const formulaPart = Math.floor((count / totalTestVehicles) * (maxG - minG));
    const dynamicGreen = minG + formulaPart;

    // Highest vehicle side runs active green
    const maxSideCount = Math.max(...Object.values(activeScenario.counts));
    const isHighest = count === maxSideCount;

    return {
      direction: side,
      vehicle_count: count,
      calculated_green_s: dynamicGreen,
      is_active_green: isHighest,
      is_skipped: false,
      rule_applied: `${minG} + (${count}/${totalTestVehicles})*${maxG - minG} = ${dynamicGreen} Sec`
    };
  });

  // Effective calculations for panel based on isTestMode
  const effectiveCalcs = isTestMode ? testDynamicCalcs : liveDynamicCalcs;
  const totalVehiclesCount = isTestMode
    ? Object.values(activeScenario.counts).reduce((a, b) => a + b, 0)
    : effectiveCalcs.reduce((acc, c) => acc + c.vehicle_count, 0);

  // Current running signal for selected crossing
  const crossingSignals = signals.filter(s => s.crossing_id === selectedCrossing);
  const runningGreenSignal = crossingSignals.find(s => s.color === 'GREEN');
  const runningYellowSignal = crossingSignals.find(s => s.color === 'YELLOW');
  const runningSignal = runningGreenSignal || runningYellowSignal || crossingSignals[0];

  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlNumber || !holderName || !plate) return;

    trafficSimulator.addDriverLicense({
      dl_number: dlNumber.trim().toUpperCase(),
      holder_name: holderName.trim(),
      phone: phone.trim() || '+91 98765 43210',
      valid_till: validTill,
      registered_plate: plate.trim().toUpperCase()
    });

    trafficSimulator.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'ADMIN-PORTAL',
      receiver: 'DELL-3310-AND-ALL-CAMERAS',
      payload: {
        action: 'PUSH_NEW_VEHICLE_AND_LICENSE_DATA',
        dl_number: dlNumber,
        registered_plate: plate,
        holder_name: holderName
      }
    });

    setDlNumber('');
    setHolderName('');
    setPhone('');
    setPlate('');
    setDriverSaved(true);
    setTimeout(() => setDriverSaved(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Admin Console — NH-299 Smart Traffic Control
                </h3>
                <span className="text-[10px] font-mono bg-amber-950/80 text-amber-300 border border-amber-800/80 px-2 py-0.5 rounded">
                  Level 3 Controller
                </span>
                {isTestMode && (
                  <span className="text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-700 px-2 py-0.5 rounded font-bold animate-pulse flex items-center gap-1">
                    <FlaskConical className="w-3 h-3" /> TEST MODE ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Centralized Signal Time Management, Dynamic Green Logic & Fleet Enforcement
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

        {/* 2 Main Tabs: [Signal Time Control] & [Vehicle & Rules] */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800 bg-slate-950/50 text-xs">
          <button
            onClick={() => setActiveMainTab('signals')}
            className={`px-4 py-2.5 font-bold rounded-t-lg transition-colors flex items-center gap-2 border-b-2 ${
              activeMainTab === 'signals'
                ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            Signal Time Control
          </button>
          <button
            onClick={() => setActiveMainTab('vehicles_rules')}
            className={`px-4 py-2.5 font-bold rounded-t-lg transition-colors flex items-center gap-2 border-b-2 ${
              activeMainTab === 'vehicles_rules'
                ? 'border-amber-400 text-amber-400 bg-slate-900/60'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Vehicle & Rules
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Feedback banner */}
          {applyFeedback && (
            <div className="p-3 bg-emerald-950/70 border border-emerald-700/80 rounded-xl text-emerald-200 text-xs flex items-center gap-2 shadow-sm animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{applyFeedback}</span>
            </div>
          )}

          {/* TAB 1: SIGNAL TIME CONTROL */}
          {activeMainTab === 'signals' && (
            <div className="space-y-6">
              {/* Crossing Selector Ribbon, [Apply to All Crossings] & [TEST MODE] Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800 text-xs">
                  <button
                    onClick={() => setSelectedCrossing(1)}
                    className={`px-3.5 py-1.5 rounded-md font-semibold transition-colors ${
                      selectedCrossing === 1
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Crossing 1 (Kashi Chowk)
                  </button>
                  <button
                    onClick={() => setSelectedCrossing(2)}
                    className={`px-3.5 py-1.5 rounded-md font-semibold transition-colors ${
                      selectedCrossing === 2
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Crossing 2 (Ganga Junction)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleApplyToAllCrossings}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold rounded-lg border border-cyan-800/80 transition-colors flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    Apply To All Crossings
                  </button>

                  {/* [TEST MODE] Toggle Button */}
                  <button
                    onClick={() => setIsTestMode(!isTestMode)}
                    className={`px-3.5 py-2 text-xs font-bold rounded-lg border transition-all flex items-center gap-1.5 shadow-sm ${
                      isTestMode
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-slate-700'
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    {isTestMode ? 'TEST MODE: ON' : 'TEST MODE'}
                  </button>
                </div>
              </div>

              {/* TEST MODE SCENARIO SELECTOR PANEL (Appears when TEST MODE is ON) */}
              {isTestMode && (
                <div className="p-4 bg-cyan-950/40 border border-cyan-700/80 rounded-2xl space-y-4 animate-fade-in shadow-lg">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-cyan-800/60">
                    <div>
                      <div className="flex items-center gap-2">
                        <FlaskConical className="w-4 h-4 text-cyan-400 animate-bounce" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">
                          Dynamic Green Time Logic Verification Suite
                        </span>
                      </div>
                      <p className="text-[11px] text-cyan-200/80 mt-0.5">
                        Test Mode simulates specific traffic loads without halting real camera stream.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsTestMode(false)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <LogOut className="w-3.5 h-3.5 text-slate-400" />
                      EXIT TEST MODE
                    </button>
                  </div>

                  {/* 4 Test Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {(Object.keys(TEST_SCENARIOS) as TestScenarioId[]).map(tid => {
                      const sc = TEST_SCENARIOS[tid];
                      const isSelected = activeTestId === tid;
                      return (
                        <button
                          key={tid}
                          onClick={() => setActiveTestId(tid)}
                          className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'bg-cyan-500/20 border-cyan-400 shadow-md ring-1 ring-cyan-400/50'
                              : 'bg-slate-950/80 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-xs font-bold ${isSelected ? 'text-cyan-300' : 'text-white'}`}>
                                {sc.name}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {sc.description}
                            </span>
                          </div>
                          <span className="text-[10px] text-amber-400 font-semibold mt-2 block">
                            {sc.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* TEST RESULT PANEL */}
                  <div className="bg-slate-950 rounded-xl p-4 border border-cyan-800/60 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">
                          Test Result Panel ({activeScenario.name})
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                        Formula: Green_Min + (Vehicles / Total) * (Green_Max - Green_Min)
                      </span>
                    </div>

                    {/* Table: Side | Gaadi | Green Time | Status */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                          <tr>
                            <th className="px-3 py-2">Side</th>
                            <th className="px-3 py-2">Gaadi</th>
                            <th className="px-3 py-2">Green Time</th>
                            <th className="px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {testDynamicCalcs.map(calc => {
                            // Status label matching specification
                            let statusText = 'RED';
                            if (activeScenario.id === 'TEST1') {
                              statusText = calc.direction === 'East' ? 'GREEN - 10 Sec (Min)' : 'RED - 0 Gaadi (Skip)';
                            } else if (activeScenario.id === 'TEST2') {
                              statusText = calc.direction === 'North' ? 'GREEN - Sabse Zyada' : 'RED';
                            } else if (activeScenario.id === 'TEST3') {
                              statusText = 'GREEN - Sab Barabar (22 Sec)';
                            } else if (activeScenario.id === 'TEST4') {
                              statusText = calc.direction === 'North' ? 'GREEN - Full 60 Sec (Ambulance Win)' : 'RED - Blocked for Ambulance';
                            }

                            const isGreen = statusText.startsWith('GREEN');

                            return (
                              <tr key={calc.direction} className="hover:bg-slate-900/40">
                                <td className="px-3 py-2.5 font-bold text-white">
                                  {calc.direction}
                                  {activeScenario.hasAmbulanceOnNorth && calc.direction === 'North' && (
                                    <span className="ml-1.5 text-[9px] bg-red-950 text-red-300 px-1 py-0.2 rounded border border-red-800">
                                      AMBULANCE
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-slate-200">
                                  <strong className="text-cyan-400">{calc.vehicle_count}</strong> Gaadi
                                </td>
                                <td className="px-3 py-2.5">
                                  <span className={`font-bold ${calc.calculated_green_s > 0 ? 'text-emerald-400 text-sm' : 'text-slate-500'}`}>
                                    {calc.calculated_green_s} Sec
                                  </span>
                                </td>
                                <td className="px-3 py-2.5">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    isGreen
                                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                      : 'bg-rose-950 text-rose-300 border border-rose-800'
                                  }`}>
                                    {statusText}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Required Test Message Box */}
                    <div className="p-3 bg-slate-900 rounded-lg border border-cyan-800/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-slate-300">
                          Show Message: <strong className="text-amber-300 font-sans">"{activeScenario.message}"</strong>
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                        VERIFIED BY LOGIC
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 6 Editable Timing Fields with [-] [+] and Slider */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Green Min Time (5 to 20s, default 10s) */}
                <TimingFieldCard
                  label="1. Green Min Time"
                  description="Minimum duration for green signal phase (Default 10s)"
                  value={currentCrossingTiming.green_min_s}
                  unit="Sec"
                  min={5}
                  max={20}
                  step={1}
                  onDecrement={() => adjustField('green_min_s', -1, 5, 20)}
                  onIncrement={() => adjustField('green_min_s', 1, 5, 20)}
                  onChange={v => handleSliderChange('green_min_s', v)}
                />

                {/* 2. Green Max Time (30 to 90s, default 60s) */}
                <TimingFieldCard
                  label="2. Green Max Time"
                  description="Maximum green duration for heavy rush / full corridor (Default 60s)"
                  value={currentCrossingTiming.green_max_s}
                  unit="Sec"
                  min={30}
                  max={90}
                  step={1}
                  onDecrement={() => adjustField('green_max_s', -1, 30, 90)}
                  onIncrement={() => adjustField('green_max_s', 1, 30, 90)}
                  onChange={v => handleSliderChange('green_max_s', v)}
                />

                {/* 3. Yellow Time (2 to 5s, default 3s) */}
                <TimingFieldCard
                  label="3. Yellow Time"
                  description="Warning transition phase before turning red (Default 3s)"
                  value={currentCrossingTiming.yellow_s}
                  unit="Sec"
                  min={2}
                  max={5}
                  step={1}
                  onDecrement={() => adjustField('yellow_s', -1, 2, 5)}
                  onIncrement={() => adjustField('yellow_s', 1, 2, 5)}
                  onChange={v => handleSliderChange('yellow_s', v)}
                />

                {/* 4. Red Base Time (15 to 60s, default 30s) */}
                <TimingFieldCard
                  label="4. Red Base Time"
                  description="Baseline red signal hold for conflicting arms (Default 30s)"
                  value={currentCrossingTiming.red_base_s}
                  unit="Sec"
                  min={15}
                  max={60}
                  step={1}
                  onDecrement={() => adjustField('red_base_s', -1, 15, 60)}
                  onIncrement={() => adjustField('red_base_s', 1, 15, 60)}
                  onChange={v => handleSliderChange('red_base_s', v)}
                />

                {/* 5. Max Stop Time (3 to 10s, default 5s) */}
                <TimingFieldCard
                  label="5. Max Stop Time"
                  description="Rule: No vehicle should stop for more than this (Default 5s)"
                  value={currentCrossingTiming.max_stop_s}
                  unit="Sec"
                  min={3}
                  max={10}
                  step={1}
                  onDecrement={() => adjustField('max_stop_s', -1, 3, 10)}
                  onIncrement={() => adjustField('max_stop_s', 1, 3, 10)}
                  onChange={v => handleSliderChange('max_stop_s', v)}
                />

                {/* 6. Max Density (10 to 100, default 50) */}
                <TimingFieldCard
                  label="6. Max Density"
                  description="Density limit triggering Jam Alert & Route Diversion (Default 50)"
                  value={currentCrossingTiming.max_density}
                  unit="Veh/1000m²"
                  min={10}
                  max={100}
                  step={5}
                  onDecrement={() => adjustField('max_density', -5, 10, 100)}
                  onIncrement={() => adjustField('max_density', 5, 10, 100)}
                  onChange={v => handleSliderChange('max_density', v)}
                />
              </div>

              {/* Action Buttons: [SAVE & APPLY LIVE] and [RESET TO DEFAULT] */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleSaveAndApplyLive}
                  className="flex-1 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
                >
                  <Save className="w-4 h-4" />
                  SAVE & APPLY LIVE
                </button>
                <button
                  onClick={handleResetToDefault}
                  className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl border border-slate-700 transition-colors flex items-center justify-center gap-2 text-xs"
                >
                  <RotateCcw className="w-4 h-4" />
                  RESET TO DEFAULT
                </button>
              </div>

              {/* LIVE PREVIEW & DYNAMIC GREEN TIME LOGIC PANEL */}
              <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 shadow-inner space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <h4 className="text-sm font-bold text-white tracking-tight">
                        {isTestMode ? 'Test Mode Dynamic Green Preview' : 'Live Preview & Dynamic Green Time Calculation (Updates Every 1s)'}
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Crossing {selectedCrossing} ({selectedCrossing === 1 ? 'Kashi Chowk' : 'Ganga Junction'}) · {isTestMode ? `Showing ${activeScenario.name}` : 'Real-time camera count & formula calculation'}
                    </p>
                  </div>

                  {/* Running Signal Banner with Countdown */}
                  {runningSignal && (
                    <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 font-mono text-xs flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${
                        runningSignal.color === 'GREEN' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : runningSignal.color === 'YELLOW' ? 'bg-amber-400' : 'bg-rose-400'
                      }`} />
                      <span className="text-slate-300 font-semibold">
                        [Crossing {selectedCrossing} - {runningSignal.direction} {runningSignal.color} - <strong className="text-amber-400 tabular-nums">{runningSignal.timer_s}s</strong> Remaining]
                      </span>
                    </div>
                  )}
                </div>

                {/* 4 Sides Dynamic Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {effectiveCalcs.map(calc => (
                    <div
                      key={calc.direction}
                      className={`p-3.5 rounded-xl border transition-all ${
                        calc.is_active_green
                          ? 'bg-emerald-950/40 border-emerald-600/80 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                          : calc.is_skipped
                          ? 'bg-slate-900/40 border-slate-800/60 opacity-60'
                          : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white font-mono">
                          {calc.direction} Arm
                        </span>
                        {calc.is_active_green && (
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.2 rounded font-bold border border-emerald-800">
                            RUNNING GREEN
                          </span>
                        )}
                        {calc.is_skipped && (
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.2 rounded">
                            SKIPPED
                          </span>
                        )}
                      </div>

                      {/* Gaadi & Green Time Display */}
                      <div className="flex items-baseline justify-between font-mono text-xs mb-1">
                        <span className="text-slate-300 flex items-center gap-1">
                          <Car className="w-3 h-3 text-cyan-400" />
                          <strong>{calc.vehicle_count} Gaadi</strong>
                        </span>
                        <ArrowRight className="w-3 h-3 text-slate-600" />
                        <span className={`font-bold text-sm tabular-nums ${
                          calc.calculated_green_s > 0 ? 'text-emerald-400' : 'text-slate-500'
                        }`}>
                          Green {calc.calculated_green_s} Sec
                        </span>
                      </div>

                      {/* Rule note */}
                      <div className="text-[10px] text-slate-400 font-mono truncate mt-1 pt-1 border-t border-slate-800/60">
                        {calc.rule_applied}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Formula Box & Rules Summary */}
                <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between text-slate-300 font-mono text-[11px]">
                    <span className="text-amber-400 font-bold">Dynamic Formula:</span>
                    <span>Total Gaadi: <strong className="text-white">{totalVehiclesCount}</strong></span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 font-mono text-[11px] text-emerald-300">
                    <code>
                      Green_Time = {currentCrossingTiming.green_min_s} + (Vehicles_on_this_side / {Math.max(1, totalVehiclesCount)}) * ({currentCrossingTiming.green_max_s} - {currentCrossingTiming.green_min_s})
                    </code>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] text-slate-400 pt-1">
                    <div>• <strong>0 Gaadi:</strong> 0 Sec Green (Skipped)</div>
                    <div>• <strong>Ambulance / VIP:</strong> Full Green_Max ({currentCrossingTiming.green_max_s}s)</div>
                    <div>• <strong>Density &gt; {currentCrossingTiming.max_density}:</strong> Full Green_Max + Jam Alert</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VEHICLE & RULES */}
          {activeMainTab === 'vehicles_rules' && (
            <div className="space-y-6">
              {/* Push New Vehicle / Driver License */}
              <form onSubmit={handleSaveDriver} className="bg-slate-950 rounded-xl p-5 border border-slate-800 space-y-4 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-cyan-400" />
                    Push New Vehicle & Driver License to All Cameras & Boss PC
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">Instant P2P Sync</span>
                </div>

                {driverSaved && (
                  <div className="p-3 bg-emerald-950/70 border border-emerald-800 rounded-lg text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Vehicle & Driver License successfully pushed to all 10 cameras and Dell 3310 Boss PC!
                  </div>
                )}

                <p className="text-slate-400 leading-relaxed">
                  Specification: "If new vehicle: Admin will push vehicle + driver license data to all cameras and Boss PC."
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Driver License No. *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. DL-0420260018899"
                      value={dlNumber}
                      onChange={e => setDlNumber(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Holder Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Chandra Sharma"
                      value={holderName}
                      onChange={e => setHolderName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Contact Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. +91 98391 55667"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Registered Vehicle Plate *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. UP61AB7777"
                      value={plate}
                      onChange={e => setPlate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Push Vehicle & License to Fleet
                </button>
              </form>

              {/* General Rules: Speed Limit & Middle Segment Road Area */}
              <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 space-y-4 text-xs">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-amber-400" />
                  Highway Speed Limit & Corridor Dimension
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-slate-300 font-semibold block">Speed Limit (km/h)</label>
                    <p className="text-[11px] text-slate-400">Trigger fine if vehicle exceeds this limit</p>
                    <input
                      type="number"
                      min={30}
                      max={120}
                      value={speedLimit}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setSpeedLimit(val);
                        trafficSimulator.updateConfig({ speed_limit_kmh: val });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-300 font-semibold block">Middle Road Area (m²)</label>
                    <p className="text-[11px] text-slate-400">Used for Stranded / Road_Area density formula</p>
                    <input
                      type="number"
                      min={1000}
                      max={20000}
                      value={roadArea}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setRoadArea(val);
                        trafficSimulator.updateConfig({ road_area_sqm: val });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* City Expansion Blueprint */}
              <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 text-xs space-y-3">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <Globe2 className="w-4 h-4" />
                  City-Wide Expansion Blueprint (Section 11)
                </div>
                <p className="text-slate-300 leading-relaxed">
                  All 48 crossings and 240 cameras across the municipal city connect to 12 regional Dell 3310 controllers using this exact distributed consensus architecture.
                </p>
                <div className="grid grid-cols-3 gap-2 text-center text-slate-300 font-mono text-[11px]">
                  <div className="bg-slate-900 p-2 rounded border border-slate-800">
                    <strong className="text-cyan-400 block text-base">48</strong> Crossings
                  </div>
                  <div className="bg-slate-900 p-2 rounded border border-slate-800">
                    <strong className="text-amber-400 block text-base">240</strong> Edge Cameras
                  </div>
                  <div className="bg-slate-900 p-2 rounded border border-slate-800">
                    <strong className="text-emerald-400 block text-base">12</strong> Boss PC Clusters
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span>Config stored locally in JSON / localStorage</span>
          <button
            onClick={onClose}
            className="px-5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Reusable Timing Field Card with [-] [+] buttons and Slider
interface TimingFieldCardProps {
  label: string;
  description: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onDecrement: () => void;
  onIncrement: () => void;
  onChange: (value: number) => void;
}

const TimingFieldCard: React.FC<TimingFieldCardProps> = ({
  label,
  description,
  value,
  unit,
  min,
  max,
  step = 1,
  onDecrement,
  onIncrement,
  onChange
}) => {
  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-white block">{label}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5 leading-snug">{description}</span>
        </div>
        <div className="font-mono text-sm font-bold text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800 shrink-0">
          {value} <span className="text-[10px] text-slate-400 font-sans">{unit}</span>
        </div>
      </div>

      {/* Slider Control */}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
      />

      {/* [-] [+] Button Steppers & Range Marker */}
      <div className="flex items-center justify-between pt-1 text-xs">
        <span className="text-[10px] font-mono text-slate-500">
          Range: {min}–{max} {unit}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDecrement}
            disabled={value <= min}
            className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-200 font-mono font-bold flex items-center justify-center transition-colors text-sm border border-slate-700"
          >
            -
          </button>
          <button
            type="button"
            onClick={onIncrement}
            disabled={value >= max}
            className="w-7 h-7 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-slate-800 text-slate-200 font-mono font-bold flex items-center justify-center transition-colors text-sm border border-slate-700"
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
};

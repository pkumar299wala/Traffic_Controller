import {
  Vehicle,
  VehicleType,
  CameraNode,
  TrafficSignal,
  Challan,
  JSONPacket,
  StolenVehicleRecord,
  DriverLicenseRecord,
  RoadDensityState,
  SystemIncident,
  SystemConfig,
  SignalColor,
  Direction,
  CrossingSignalTimingConfig,
  DynamicSideCalculation
} from '../types/traffic';
import {
  INITIAL_CAMERAS,
  INITIAL_TRAFFIC_SIGNALS,
  INITIAL_STOLEN_VEHICLES,
  INITIAL_DRIVER_LICENSES,
  DEFAULT_CONFIG,
  DEFAULT_CROSSING_TIMING
} from './mockData';
import { soundSynth } from './soundSynth';

// Common Indian state plate prefixes
const PLATE_PREFIXES = ['UP61', 'UP65', 'DL04', 'HR26', 'BR01', 'MP04'];

export interface TrafficSimulationState {
  vehicles: Vehicle[];
  cameras: CameraNode[];
  signals: TrafficSignal[];
  challans: Challan[];
  packets: JSONPacket[];
  stolenRegistry: StolenVehicleRecord[];
  driverLicenses: DriverLicenseRecord[];
  density: RoadDensityState;
  incidents: SystemIncident[];
  config: SystemConfig;
  selectedCameraId: string | null;
  activeAnnouncements: string[];
  lastAnnouncement: { text: string; time: string } | null;
  accidentActive: boolean;
  jamActive: boolean;
  activeCorridor: { crossing_id: 1 | 2; direction: Direction; reason: string } | null;
}

export class TrafficSimulator {
  private state: TrafficSimulationState;
  private listeners: Array<(state: TrafficSimulationState) => void> = [];
  private tickInterval: number | null = null;
  private vehicleCounter: number = 100;
  private packetCounter: number = 1;
  private challanCounter: number = 1000;
  private crossingPhaseTimers: Record<number, number> = { 1: 0, 2: 0 };

  constructor() {
    const initialConfig = this.loadInitialConfig();
    this.state = {
      vehicles: this.createInitialVehicles(),
      cameras: JSON.parse(JSON.stringify(INITIAL_CAMERAS)),
      signals: JSON.parse(JSON.stringify(INITIAL_TRAFFIC_SIGNALS)),
      challans: this.createInitialChallans(),
      packets: [],
      stolenRegistry: [...INITIAL_STOLEN_VEHICLES],
      driverLicenses: [...INITIAL_DRIVER_LICENSES],
      density: {
        road_name: 'NH-299 Corridor (Crossing 1 to Crossing 2)',
        segment_length_m: 500,
        road_area_sqm: initialConfig.road_area_sqm,
        max_density_threshold: initialConfig.crossing_timings[1].max_density,
        current_stranded_count: 2,
        current_density: 0.57, // (2 / 3500) * 1000
        is_jammed: false,
        jam_duration_s: 0,
        diversion_active: false,
      },
      incidents: [
        {
          id: 'INC-INIT-01',
          timestamp: new Date().toLocaleTimeString(),
          type: 'TRAFFIC_JAM',
          severity: 'INFO',
          location: 'NH-299 System Boot',
          description: 'Boss PC Dell 3310 connected. 10 Edge AI Cameras synchronized via P2P LAN.',
          action_taken: 'Autonomous monitoring active.',
          active: false
        }
      ],
      config: initialConfig,
      selectedCameraId: 'NH299-1',
      activeAnnouncements: [
        'NH-299 Smart Traffic System Online. All 10 Cameras Operating Normal Mode.'
      ],
      lastAnnouncement: {
        text: 'NH-299 Smart Traffic System Online. All 10 Cameras Operating Normal Mode.',
        time: new Date().toLocaleTimeString()
      },
      accidentActive: false,
      jamActive: false,
      activeCorridor: null,
    };
  }

  private loadInitialConfig(): SystemConfig {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const saved = window.localStorage.getItem('NH299_ADMIN_CONFIG');
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            ...DEFAULT_CONFIG,
            ...parsed,
            crossing_timings: {
              1: { ...DEFAULT_CROSSING_TIMING, ...(parsed.crossing_timings?.[1] || {}) },
              2: { ...DEFAULT_CROSSING_TIMING, ...(parsed.crossing_timings?.[2] || {}) }
            }
          };
        }
      } catch {
        // fallback
      }
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  private saveConfigToStorage(config: SystemConfig) {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem('NH299_ADMIN_CONFIG', JSON.stringify(config));
      } catch {
        // ignore
      }
    }
  }

  private createInitialVehicles(): Vehicle[] {
    return [
      {
        id: 'v-init-101',
        vehicle_no: 'UP61AB1234',
        type: 'Bike',
        speed_kmh: 44,
        helmet: false, // will trigger challan
        is_stolen: false,
        is_emergency: false,
        crossing_id: 1,
        direction: 'North',
        lane: 'North',
        distance_to_stopline_m: 25,
        stopped_time_s: 0,
        x: 48,
        y: 15,
        has_passed_stopline: false,
        status: 'APPROACHING'
      },
      {
        id: 'v-init-102',
        vehicle_no: 'DL04CD5678',
        type: 'Car',
        speed_kmh: 52,
        seatbelt: true,
        black_film: false,
        is_stolen: false,
        is_emergency: false,
        crossing_id: 1,
        direction: 'East',
        lane: 'East',
        distance_to_stopline_m: 35,
        stopped_time_s: 2,
        x: 65,
        y: 50,
        has_passed_stopline: false,
        status: 'WAITING'
      },
      {
        id: 'v-init-103',
        vehicle_no: 'UP65XY1100',
        type: 'Bike',
        speed_kmh: 68, // over speeding + stolen!
        helmet: true,
        is_stolen: true,
        is_emergency: false,
        crossing_id: 2,
        direction: 'West',
        lane: 'West',
        distance_to_stopline_m: 40,
        stopped_time_s: 0,
        x: 35,
        y: 50,
        has_passed_stopline: false,
        status: 'APPROACHING'
      },
      {
        id: 'v-init-104',
        vehicle_no: 'UP65CD4567',
        type: 'Car',
        speed_kmh: 46,
        seatbelt: false,
        black_film: true, // violation
        is_stolen: false,
        is_emergency: false,
        crossing_id: 'mid',
        direction: 'Mid-Eastbound',
        lane: 'Mid-Lane1',
        distance_to_stopline_m: 120,
        stopped_time_s: 0,
        x: 50,
        y: 48,
        target_crossing: 2,
        has_passed_stopline: false,
        status: 'STRANDED'
      },
      {
        id: 'v-init-105',
        vehicle_no: 'HR26DK9001',
        type: 'Truck',
        speed_kmh: 38,
        seatbelt: true,
        black_film: false,
        is_stolen: false,
        is_emergency: false,
        crossing_id: 'mid',
        direction: 'Mid-Westbound',
        lane: 'Mid-Lane2',
        distance_to_stopline_m: 80,
        stopped_time_s: 0,
        x: 60,
        y: 52,
        target_crossing: 1,
        has_passed_stopline: false,
        status: 'STRANDED'
      }
    ];
  }

  private createInitialChallans(): Challan[] {
    return [
      {
        id: 'CH-20261108-0101',
        vehicle_no: 'UP61AB1234',
        violation: 'NO_HELMET',
        violation_name: 'Two-Wheeler Rider Without Helmet (Sec 129 MV Act)',
        camera_id: 'NH299-1',
        fine_amount: 1000,
        notify_next_crossing: true,
        speed_kmh: 44,
        timestamp: '09:28:15',
        status: 'ISSUED',
        location: 'NH-299 Crossing 1 North Approach',
        driver_name: 'Amit Kumar Singh'
      },
      {
        id: 'CH-20261108-0102',
        vehicle_no: 'UP65CD4567',
        violation: 'BLACK_FILM',
        violation_name: 'Dark Window Tint / Black Film Violation (Supreme Court Directive)',
        camera_id: 'NH299-9',
        fine_amount: 1500,
        notify_next_crossing: true,
        speed_kmh: 46,
        timestamp: '09:29:40',
        status: 'ISSUED',
        location: 'NH-299 Mid-Highway Monitoring',
        driver_name: 'Pooja Tiwari'
      }
    ];
  }

  public subscribe(callback: (state: TrafficSimulationState) => void) {
    this.listeners.push(callback);
    callback(this.state);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  private notify() {
    this.listeners.forEach(cb => cb({ ...this.state }));
  }

  public getState(): TrafficSimulationState {
    return this.state;
  }

  public start() {
    if (this.tickInterval) return;
    this.tickInterval = window.setInterval(() => {
      this.tick();
    }, 1000);
  }

  public stop() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  /**
   * Main Simulation Loop (runs once per second)
   */
  private tick() {
    // 1. Update crossing phase timers & signal consensus
    this.updateTrafficSignals();

    // 2. Move active vehicles along road lanes
    this.updateVehiclesMovement();

    // 3. Middle cameras early warning logic (NH299-9, NH299-10)
    this.processMiddleCamerasEarlyWarning();

    // 4. Calculate vehicle density in middle corridor & handle jams
    this.updateVehicleDensity();

    // 5. Check 5-second wait cap and trigger priority if needed
    this.enforceMaxWaitTimeCap();

    // 6. Natural vehicle spawner (keeps highway active)
    if (Math.random() < 0.25 && this.state.vehicles.length < 12) {
      this.spawnVehicle('Car', false, false);
    }

    this.notify();
  }

  /**
   * Dynamic Traffic Signal Algorithm:
   * Rule: No vehicle should stop at crossing for more than Max_Stop_Time (Default 5s).
   * Priority: Ambulance & VIP always win -> Full Green_Max time.
   * Dynamic Green Time = Green_Min + (Vehicles_on_this_side / Total_Vehicles) * (Green_Max - Green_Min)
   * If Vehicles_on_side = 0 -> Green_Time = 0 Sec, Skip that side.
   * Yellow: Admin Yellow_Time, Red: Admin Red_Base_Time
   */
  private updateTrafficSignals() {
    const crossings: Array<1 | 2> = [1, 2];

    crossings.forEach(crossingId => {
      const timingConfig = this.state.config.crossing_timings[crossingId] || DEFAULT_CROSSING_TIMING;
      const crossingSignals = this.state.signals.filter(s => s.crossing_id === crossingId);
      const crossingVehicles = this.state.vehicles.filter(v => v.crossing_id === crossingId && !v.has_passed_stopline);

      // Check for Ambulance or VIP at this crossing
      const emergencyVeh = crossingVehicles.find(v => v.is_emergency);

      if (emergencyVeh) {
        // Special Green Corridor Mode: Rule - Give Full Green_Max time
        crossingSignals.forEach(sig => {
          if (sig.direction === emergencyVeh.direction) {
            sig.color = 'GREEN';
            sig.timer_s = timingConfig.green_max_s;
            sig.priority_reason = emergencyVeh.type === 'Ambulance'
              ? `🚨 AMBULANCE GREEN CORRIDOR (${timingConfig.green_max_s}s Full Green_Max)`
              : `🛡️ VIP CONVOY PRIORITY (${timingConfig.green_max_s}s Full Green_Max)`;
          } else {
            sig.color = 'RED';
            sig.timer_s = timingConfig.green_max_s;
            sig.priority_reason = 'STOPPED FOR EMERGENCY CORRIDOR';
          }
        });

        this.state.activeCorridor = {
          crossing_id: crossingId,
          direction: emergencyVeh.direction,
          reason: emergencyVeh.type === 'Ambulance' ? 'Ambulance Siren Corridor' : 'VIP Convoy Corridor'
        };

        // Emit packet
        this.emitPacket({
          type: 'EMERGENCY_ALERT',
          sender: `NH299-${crossingId === 1 ? '1' : '5'}`,
          receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-CROSSING-BUS',
          payload: {
            alert: 'SPECIAL_GREEN_CORRIDOR_ACTIVE',
            crossing_id: crossingId,
            direction: emergencyVeh.direction,
            vehicle: emergencyVeh.vehicle_no,
            type: emergencyVeh.type,
            green_duration_s: timingConfig.green_max_s
          }
        });

        this.syncSignalsToCameras(crossingId, crossingSignals);
        return;
      }

      // Check for stalled/waiting vehicles hitting >= Max Stop Time (default 5s)
      const overdueVehicle = crossingVehicles.find(v => v.stopped_time_s >= timingConfig.max_stop_s);

      // Current Green signal
      const currentGreen = crossingSignals.find(s => s.color === 'GREEN');
      const currentYellow = crossingSignals.find(s => s.color === 'YELLOW');

      if (currentYellow) {
        currentYellow.timer_s -= 1;
        if (currentYellow.timer_s <= 0) {
          // Yellow finished -> turn RED, switch next priority to GREEN
          currentYellow.color = 'RED';
          currentYellow.timer_s = timingConfig.red_base_s;

          // Calculate Dynamic Green Times for all sides
          const dynamicCalcs = this.calculateDynamicGreenTimes(crossingId);

          // Decide next direction by collaborative consensus:
          // 1. Overdue waiting vehicle
          // 2. Filter out sides with 0 vehicles (Skipped) unless all sides are 0
          let nextDirection: Direction = 'North';
          if (overdueVehicle) {
            nextDirection = overdueVehicle.direction;
          } else {
            // Non-zero vehicle candidates
            const activeCandidates = dynamicCalcs.filter(c => !c.is_skipped && c.vehicle_count > 0);
            if (activeCandidates.length > 0) {
              // Find the candidate with earliest ETA or highest vehicle queue
              const directionETAs = activeCandidates.map(c => {
                const dirVehicles = crossingVehicles.filter(v => v.direction === c.direction);
                const minETA = dirVehicles.length > 0
                  ? Math.min(...dirVehicles.map(v => (v.distance_to_stopline_m / Math.max(1, v.speed_kmh / 3.6))))
                  : 10;
                return { dir: c.direction, eta: minETA, count: c.vehicle_count };
              });
              directionETAs.sort((a, b) => a.eta - b.eta);
              nextDirection = directionETAs[0].dir;
            } else {
              // Cycle through sides if all are 0
              const allSides: Direction[] = ['North', 'East', 'South', 'West'];
              const currentIdx = allSides.indexOf(currentYellow.direction);
              nextDirection = allSides[(currentIdx + 1) % allSides.length];
            }
          }

          const nextSignal = crossingSignals.find(s => s.direction === nextDirection);
          if (nextSignal) {
            const nextCalc = dynamicCalcs.find(c => c.direction === nextDirection);
            const dynamicTime = nextCalc && nextCalc.calculated_green_s > 0
              ? nextCalc.calculated_green_s
              : timingConfig.green_min_s;

            nextSignal.color = 'GREEN';
            nextSignal.timer_s = dynamicTime;
            nextSignal.priority_reason = overdueVehicle
              ? `Max ${timingConfig.max_stop_s}s Wait Enforced`
              : (nextCalc?.rule_applied || `Dynamic Green: ${dynamicTime}s`);
            soundSynth.playSignalBeep();
          }

          // Emit consensus packet
          this.emitPacket({
            type: 'CONSENSUS_VOTE',
            sender: `CROSSING-${crossingId}-P2P-COLLAB`,
            receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-LOCAL-NODES',
            payload: {
              crossing: crossingId,
              winner_direction: nextDirection,
              rule: overdueVehicle ? 'MAX_STOP_ENFORCED' : 'DYNAMIC_GREEN_FORMULA',
              calculated_time: nextSignal?.timer_s,
              autonomous_edge: !this.state.config.boss_pc_connected
            }
          });
        }
      } else if (currentGreen) {
        currentGreen.timer_s -= 1;
        // If overdue vehicle waiting in another lane or timer expired
        if (currentGreen.timer_s <= 0 || (overdueVehicle && overdueVehicle.direction !== currentGreen.direction)) {
          currentGreen.color = 'YELLOW';
          currentGreen.timer_s = timingConfig.yellow_s;
          currentGreen.priority_reason = `Warning Phase (${timingConfig.yellow_s}s)`;
        }
      } else {
        // Fallback: pick North
        const dynamicCalcs = this.calculateDynamicGreenTimes(crossingId);
        const northCalc = dynamicCalcs.find(c => c.direction === 'North');
        crossingSignals[0].color = 'GREEN';
        crossingSignals[0].timer_s = northCalc && northCalc.calculated_green_s > 0 ? northCalc.calculated_green_s : timingConfig.green_min_s;
      }

      this.syncSignalsToCameras(crossingId, crossingSignals);
    });
  }

  private syncSignalsToCameras(crossingId: 1 | 2, crossingSignals: TrafficSignal[]) {
    crossingSignals.forEach(sig => {
      const camera = this.state.cameras.find(c => c.crossing_id === crossingId && c.direction === sig.direction);
      if (camera) {
        camera.assigned_signal = sig.color;
        camera.time_remaining_s = sig.timer_s;
      }
    });
  }

  /**
   * Vehicles movement, OCR scan, stopline passage & Fine detection
   */
  private updateVehiclesMovement() {
    const updatedVehicles: Vehicle[] = [];

    this.state.vehicles.forEach(vehicle => {
      // Find signal for this vehicle if approaching crossing
      let currentSignalColor: SignalColor = 'GREEN';

      if (vehicle.crossing_id === 1 || vehicle.crossing_id === 2) {
        const sig = this.state.signals.find(s => s.crossing_id === vehicle.crossing_id && s.direction === vehicle.direction);
        if (sig) currentSignalColor = sig.color;
      }

      // Check distance & stopped state
      if (!vehicle.has_passed_stopline && vehicle.status !== 'ACCIDENT') {
        if (vehicle.distance_to_stopline_m > 0) {
          // Approaching stop line
          if (currentSignalColor === 'RED' && vehicle.distance_to_stopline_m <= 10) {
            // Must stop at Red light (unless emergency vehicle or accidental red light jump)
            if (vehicle.is_emergency) {
              // Emergency vehicles proceed through
              vehicle.distance_to_stopline_m -= (vehicle.speed_kmh / 3.6);
            } else {
              // Stopped at RED
              vehicle.status = 'WAITING';
              vehicle.stopped_time_s += 1;
            }
          } else {
            // Moving towards stopline
            vehicle.status = 'APPROACHING';
            vehicle.stopped_time_s = 0;
            const distanceMoved = (vehicle.speed_kmh / 3.6);
            vehicle.distance_to_stopline_m -= distanceMoved;

            // Update 2D spatial coordinate for visual map
            if (vehicle.direction === 'North') vehicle.y += 4;
            if (vehicle.direction === 'South') vehicle.y -= 4;
            if (vehicle.direction === 'East') vehicle.x -= 4;
            if (vehicle.direction === 'West') vehicle.x += 4;
          }
        } else {
          // Crossed stopline!
          vehicle.has_passed_stopline = true;
          vehicle.status = 'PASSING';

          // Trigger OCR & fine inspection at the moment of crossing
          this.inspectVehicleAtCrossing(vehicle, currentSignalColor);

          // If crossed from Crossing 1 towards East, it enters Middle Highway Corridor!
          if (vehicle.crossing_id === 1 && vehicle.direction === 'West') {
            vehicle.crossing_id = 'mid';
            vehicle.direction = 'Mid-Eastbound';
            vehicle.target_crossing = 2;
            vehicle.status = 'STRANDED'; // Stranded until it exits at Crossing 2
            vehicle.distance_to_stopline_m = 250;
            vehicle.has_passed_stopline = false;
          }
        }
      } else if (vehicle.crossing_id === 'mid') {
        // Vehicle in middle corridor
        vehicle.status = 'STRANDED';
        const distanceMoved = (vehicle.speed_kmh / 3.6);
        vehicle.distance_to_stopline_m -= distanceMoved;

        if (vehicle.direction === 'Mid-Eastbound') {
          vehicle.x += 3;
        } else {
          vehicle.x -= 3;
        }

        if (vehicle.distance_to_stopline_m <= 0) {
          // Reached target crossing!
          const nextCrossing = vehicle.target_crossing || 2;
          vehicle.crossing_id = nextCrossing;
          vehicle.direction = vehicle.direction === 'Mid-Eastbound' ? 'East' : 'West';
          vehicle.distance_to_stopline_m = 30;
          vehicle.has_passed_stopline = false;
          vehicle.status = 'APPROACHING';

          // Minus 1 message from middle segment!
          this.emitPacket({
            type: 'CAMERA_BROADCAST',
            sender: vehicle.direction === 'East' ? 'NH299-9' : 'NH299-10',
            receiver: `CROSSING-${nextCrossing}`,
            payload: {
              event: 'VEHICLE_EXITED_MIDDLE_CORRIDOR',
              vehicle_no: vehicle.vehicle_no,
              decrement_stranded_count: true
            }
          });
        }
      } else if (vehicle.has_passed_stopline) {
        // Continuing exit
        if (vehicle.direction === 'North') vehicle.y += 5;
        if (vehicle.direction === 'South') vehicle.y -= 5;
        if (vehicle.direction === 'East') vehicle.x -= 5;
        if (vehicle.direction === 'West') vehicle.x += 5;

        // Once far away, exit simulation
        if (vehicle.x < 5 || vehicle.x > 95 || vehicle.y < 5 || vehicle.y > 95) {
          vehicle.status = 'EXITED';
        }
      }

      if (vehicle.status !== 'EXITED') {
        updatedVehicles.push(vehicle);
      }
    });

    this.state.vehicles = updatedVehicles;
  }

  /**
   * Vehicle Inspection & Challan Generation at Edge Camera
   */
  private inspectVehicleAtCrossing(vehicle: Vehicle, signalColor: SignalColor) {
    const camera = this.findCameraForVehicle(vehicle);
    const cameraId = camera ? camera.id : 'NH299-1';

    // Broadcast Vehicle Data in required JSON format
    const broadcastJSON = {
      camera_id: cameraId,
      vehicle_no: vehicle.vehicle_no,
      type: vehicle.type,
      speed_kmh: Math.round(vehicle.speed_kmh),
      helmet: vehicle.helmet,
      seatbelt: vehicle.seatbelt,
      black_film: vehicle.black_film,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      direction: `${vehicle.direction}-In`
    };

    this.emitPacket({
      type: 'CAMERA_BROADCAST',
      sender: cameraId,
      receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P_MESH_ALL_CAMERAS',
      payload: broadcastJSON
    });

    if (camera) {
      camera.last_plate_read = vehicle.vehicle_no;
      camera.last_speed_kmh = vehicle.speed_kmh;
      camera.current_detections_count = Math.max(1, (camera.current_detections_count || 1));
    }

    // 1. Red Light Jump
    if (signalColor === 'RED' && !vehicle.is_emergency) {
      this.issueChallan(
        vehicle.vehicle_no,
        'RED_LIGHT_JUMP',
        'Red Light Signal Violation (Dangerous Driving Sec 184)',
        cameraId,
        1000,
        false,
        vehicle.speed_kmh
      );
    }

    // 2. No Helmet for Bike
    if (vehicle.type === 'Bike' && vehicle.helmet === false) {
      this.issueChallan(
        vehicle.vehicle_no,
        'NO_HELMET',
        'Two-Wheeler Rider Without Helmet (Sec 129 MV Act)',
        cameraId,
        1000,
        true,
        vehicle.speed_kmh
      );
    }

    // 3. No Seatbelt for Car
    if (vehicle.type === 'Car' && vehicle.seatbelt === false) {
      this.issueChallan(
        vehicle.vehicle_no,
        'NO_SEATBELT',
        'Driver/Passenger Without Seatbelt (Sec 194B MV Act)',
        cameraId,
        1000,
        true,
        vehicle.speed_kmh
      );
    }

    // 4. Black Film on 4-wheeler
    if ((vehicle.type === 'Car' || vehicle.type === 'Truck') && vehicle.black_film === true) {
      this.issueChallan(
        vehicle.vehicle_no,
        'BLACK_FILM',
        'Tinted Glass / Dark Sun Film On Windows (CMVR Rule 100)',
        cameraId,
        1500,
        false,
        vehicle.speed_kmh
      );
    }

    // 5. Over Speeding
    if (vehicle.speed_kmh > this.state.config.speed_limit_kmh) {
      this.issueChallan(
        vehicle.vehicle_no,
        'OVER_SPEEDING',
        `Speed Limit Violation (${Math.round(vehicle.speed_kmh)} km/h in ${this.state.config.speed_limit_kmh} km/h Zone)`,
        cameraId,
        2000,
        false,
        vehicle.speed_kmh
      );
    }

    // 6. Stolen Vehicle Match
    const stolenMatch = this.state.stolenRegistry.find(s => s.plate === vehicle.vehicle_no);
    if (stolenMatch || vehicle.is_stolen) {
      this.handleStolenVehicleDetected(vehicle, cameraId, stolenMatch);
    }
  }

  private handleStolenVehicleDetected(vehicle: Vehicle, cameraId: string, record?: StolenVehicleRecord) {
    // Immediate RED signal to stop vehicle, alert Boss PC
    const camera = this.state.cameras.find(c => c.id === cameraId);
    if (camera) {
      camera.assigned_signal = 'RED';
    }

    this.issueChallan(
      vehicle.vehicle_no,
      'STOLEN_VEHICLE',
      `STOLEN VEHICLE DETECTED: Plate ${vehicle.vehicle_no} (FIR ${record?.fir_number || 'ACTIVE'})`,
      cameraId,
      10000,
      true,
      vehicle.speed_kmh
    );

    // Announce via speaker
    this.announce(
      'Yahin se chori ki gaadi paas hui hai. Police barricade alerted.',
      'STOLEN_VEHICLE'
    );

    // Alert Boss PC
    this.addIncident({
      type: 'STOLEN_INTERCEPT',
      severity: 'CRITICAL',
      location: `Camera ${cameraId}`,
      description: `Stolen Vehicle ${vehicle.vehicle_no} (${record?.model || 'Matched Plate'}) intercepted.`,
      action_taken: 'Red Light forced. Police PCR and Dell 3310 Boss Controller notified.'
    });
  }

  /**
   * Middle Cameras (NH299-9, NH299-10) Early Warning System
   */
  private processMiddleCamerasEarlyWarning() {
    const midVehiclesEast = this.state.vehicles.filter(v => v.crossing_id === 'mid' && v.direction === 'Mid-Eastbound');
    const midVehiclesWest = this.state.vehicles.filter(v => v.crossing_id === 'mid' && v.direction === 'Mid-Westbound');

    if (midVehiclesEast.length > 0) {
      const avgSpeed = Math.round(midVehiclesEast.reduce((acc, v) => acc + v.speed_kmh, 0) / midVehiclesEast.length);
      const estETA = Math.round(Math.min(...midVehiclesEast.map(v => v.distance_to_stopline_m / (v.speed_kmh / 3.6))));

      // Camera NH299-9 sends early warning to Crossing 2
      this.emitPacket({
        type: 'EARLY_WARNING',
        sender: 'NH299-9',
        receiver: 'CROSSING-2-BOSS-CAMERA (NH299-5)',
        payload: {
          message: `Prepare: ${midVehiclesEast.length} vehicles coming from Mid/West, Speed ${avgSpeed} km/h, ETA ${estETA} sec`,
          vehicle_count: midVehiclesEast.length,
          avg_speed_kmh: avgSpeed,
          eta_seconds: estETA,
          target_crossing: 2
        }
      });
    }

    if (midVehiclesWest.length > 0) {
      const avgSpeed = Math.round(midVehiclesWest.reduce((acc, v) => acc + v.speed_kmh, 0) / midVehiclesWest.length);
      const estETA = Math.round(Math.min(...midVehiclesWest.map(v => v.distance_to_stopline_m / (v.speed_kmh / 3.6))));

      // Camera NH299-10 sends early warning to Crossing 1
      this.emitPacket({
        type: 'EARLY_WARNING',
        sender: 'NH299-10',
        receiver: 'CROSSING-1-BOSS-CAMERA (NH299-1)',
        payload: {
          message: `Prepare: ${midVehiclesWest.length} vehicles coming from East, Speed ${avgSpeed} km/h, ETA ${estETA} sec`,
          vehicle_count: midVehiclesWest.length,
          avg_speed_kmh: avgSpeed,
          eta_seconds: estETA,
          target_crossing: 1
        }
      });
    }
  }

  /**
   * Vehicle Density Calculation:
   * Stranded_Vehicles / Road_Area
   */
  private updateVehicleDensity() {
    // Stranded count is all vehicles currently between Crossing 1 and Crossing 2
    const stranded = this.state.vehicles.filter(v => v.crossing_id === 'mid' || (v.status === 'WAITING' && v.stopped_time_s > 3));
    const strandedCount = stranded.length;
    const roadArea = this.state.config.road_area_sqm;

    // Density expressed per 1000 square meters
    const densityVal = Number(((strandedCount / roadArea) * 1000).toFixed(2));
    const isJammed = densityVal > this.state.config.max_density_threshold;

    this.state.density = {
      ...this.state.density,
      current_stranded_count: strandedCount,
      current_density: densityVal,
      is_jammed: isJammed,
      jam_duration_s: isJammed ? this.state.density.jam_duration_s + 1 : 0,
      diversion_active: isJammed
    };

    if (isJammed && !this.state.jamActive) {
      this.state.jamActive = true;
      this.announce(
        'Jam se nikalne me 15 minute lagenge, jaldi hai to dusre route se jayein',
        'TRAFFIC_JAM'
      );

      this.addIncident({
        type: 'TRAFFIC_JAM',
        severity: 'HIGH',
        location: 'NH-299 Mid-Highway Segment',
        description: `Traffic Density (${densityVal} veh/1000m²) exceeded Max Limit (${this.state.config.max_density_threshold}).`,
        action_taken: 'Divert Route triggered. Upstream signals throttled. Audio announcement broadcast.'
      });

      this.emitPacket({
        type: 'BOSS_COMMAND',
        sender: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-DENSITY-CONSENSUS',
        receiver: 'ALL-CAMERAS',
        payload: {
          command: 'ACTIVATE_TRAFFIC_JAM_DIVERSION',
          density: densityVal,
          max_density: this.state.config.max_density_threshold,
          suggested_detour: 'NH-299 Bypass Lane / Service Road Link'
        }
      });
    } else if (!isJammed && this.state.jamActive) {
      this.state.jamActive = false;
    }
  }

  /**
   * Enforce Core Rule: No vehicle should stop at crossing for more than 5 Seconds.
   */
  private enforceMaxWaitTimeCap() {
    this.state.vehicles.forEach(vehicle => {
      if (vehicle.stopped_time_s >= this.state.config.max_wait_time_s && (vehicle.crossing_id === 1 || vehicle.crossing_id === 2)) {
        // Force signal update on next tick
        const signal = this.state.signals.find(s => s.crossing_id === vehicle.crossing_id && s.direction === vehicle.direction);
        if (signal && signal.color !== 'GREEN') {
          // Switch to priority
          signal.priority_reason = `Overdue Wait (${vehicle.stopped_time_s}s >= ${this.state.config.max_wait_time_s}s)`;
        }
      }
    });
  }

  private findCameraForVehicle(vehicle: Vehicle): CameraNode | undefined {
    if (vehicle.crossing_id === 'mid') {
      return this.state.cameras.find(c => c.id === (vehicle.direction === 'Mid-Eastbound' ? 'NH299-9' : 'NH299-10'));
    }
    return this.state.cameras.find(c => c.crossing_id === vehicle.crossing_id && c.direction === vehicle.direction);
  }

  public issueChallan(
    vehicle_no: string,
    violation: Challan['violation'],
    violation_name: string,
    camera_id: string,
    fine_amount: number,
    notify_next_crossing: boolean,
    speed_kmh?: number
  ) {
    this.challanCounter += 1;
    const dlMatch = this.state.driverLicenses.find(d => d.registered_plate === vehicle_no);

    const newChallan: Challan = {
      id: `CH-20261108-${this.challanCounter}`,
      vehicle_no,
      violation,
      violation_name,
      camera_id,
      fine_amount,
      notify_next_crossing,
      speed_kmh: speed_kmh ? Math.round(speed_kmh) : undefined,
      speed_limit_kmh: this.state.config.speed_limit_kmh,
      timestamp: new Date().toLocaleTimeString(),
      status: 'ISSUED',
      location: `NH-299 Camera ${camera_id}`,
      driver_name: dlMatch ? dlMatch.holder_name : 'Registered Vehicle Owner'
    };

    this.state.challans = [newChallan, ...this.state.challans.slice(0, 49)];
    soundSynth.playChallanChime();

    // Broadcast challan notice
    this.emitPacket({
      type: 'CHALLAN_NOTICE',
      sender: camera_id,
      receiver: notify_next_crossing ? 'NEXT_CROSSING_CAMERA' : 'DELL-3310-BOSS-CENTRAL-RECORDS',
      payload: {
        challan_id: newChallan.id,
        vehicle_no,
        violation,
        fine_amount,
        notify_next_crossing
      }
    });
  }

  public emitPacket(packet: Omit<JSONPacket, 'id' | 'timestamp'>) {
    this.packetCounter += 1;
    const newPacket: JSONPacket = {
      id: `PKT-${String(this.packetCounter).padStart(5, '0')}`,
      timestamp: new Date().toLocaleTimeString() + '.' + String(Math.floor(Math.random() * 900) + 100),
      ...packet
    };
    this.state.packets = [newPacket, ...this.state.packets.slice(0, 79)];
  }

  public addIncident(incident: Omit<SystemIncident, 'id' | 'timestamp' | 'active'>) {
    const newInc: SystemIncident = {
      id: `INC-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toLocaleTimeString(),
      active: true,
      ...incident
    };
    this.state.incidents = [newInc, ...this.state.incidents.slice(0, 19)];
  }

  public announce(text: string, type: 'RULES' | 'TRAFFIC_JAM' | 'STOLEN_VEHICLE' | 'AMBULANCE' | 'ACCIDENT') {
    this.state.lastAnnouncement = {
      text,
      time: new Date().toLocaleTimeString()
    };
    this.state.activeAnnouncements = [text, ...this.state.activeAnnouncements.slice(0, 9)];

    if (this.state.config.sound_announcements_enabled) {
      soundSynth.speakAnnouncement(text, 'hi-IN');
    }
  }

  // User Actions / Simulation Controls
  public spawnVehicle(type: VehicleType, isEmergency: boolean = false, isStolen: boolean = false) {
    this.vehicleCounter += 1;
    const prefix = PLATE_PREFIXES[Math.floor(Math.random() * PLATE_PREFIXES.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const l1 = letters[Math.floor(Math.random() * letters.length)];
    const l2 = letters[Math.floor(Math.random() * letters.length)];
    const vehicle_no = isStolen ? 'UP61AB9999' : `${prefix}${l1}${l2}${num}`;

    const crossing: 1 | 2 = Math.random() > 0.5 ? 1 : 2;
    const directions: Direction[] = ['North', 'East', 'South', 'West'];
    const direction = directions[Math.floor(Math.random() * directions.length)];

    let speed = 40 + Math.floor(Math.random() * 25);
    if (type === 'Ambulance') speed = 55;
    if (isStolen) speed = 72; // speeding

    const helmet = type === 'Bike' ? (Math.random() > 0.35) : undefined;
    const seatbelt = type === 'Car' ? (Math.random() > 0.3) : undefined;
    const black_film = type === 'Car' ? (Math.random() < 0.25) : false;

    let initX = 50;
    let initY = 50;
    if (direction === 'North') { initX = 48; initY = 10; }
    if (direction === 'South') { initX = 52; initY = 90; }
    if (direction === 'East') { initX = 90; initY = 52; }
    if (direction === 'West') { initX = 10; initY = 48; }

    const newVeh: Vehicle = {
      id: `v-${Date.now()}-${this.vehicleCounter}-${Math.random().toString(36).slice(2, 7)}`,
      vehicle_no,
      type,
      speed_kmh: speed,
      helmet,
      seatbelt,
      black_film,
      is_stolen: isStolen,
      is_emergency: isEmergency,
      crossing_id: crossing,
      direction,
      lane: direction as any,
      distance_to_stopline_m: 45,
      stopped_time_s: 0,
      x: initX,
      y: initY,
      has_passed_stopline: false,
      status: 'APPROACHING'
    };

    this.state.vehicles.push(newVeh);

    if (isEmergency) {
      soundSynth.playSiren(3000);
      this.announce('Ambulance aa rahi hai, rasta khali karein', 'AMBULANCE');
      this.addIncident({
        type: 'AMBULANCE_CORRIDOR',
        severity: 'HIGH',
        location: `Crossing ${crossing} Approach (${direction})`,
        description: `Emergency Ambulance ${vehicle_no} detected with siren active. Special Green Corridor generated.`,
        action_taken: 'All intersecting signals set to RED. Ambulance lane set to continuous GREEN.'
      });
    }

    this.notify();
  }

  /**
   * Simulate Accident at Crossing or Middle
   */
  public triggerAccident() {
    this.state.accidentActive = true;
    soundSynth.playCrash();

    // Spawn crashed vehicle stopped abruptly
    const crashVehicle: Vehicle = {
      id: `v-crash-${Date.now()}`,
      vehicle_no: 'UP61CR0001',
      type: 'Car',
      speed_kmh: 0, // Sudden stop!
      seatbelt: false,
      black_film: false,
      is_stolen: false,
      is_emergency: false,
      crossing_id: 1,
      direction: 'North',
      lane: 'North',
      distance_to_stopline_m: 5,
      stopped_time_s: 1,
      x: 50,
      y: 50,
      has_passed_stopline: false,
      status: 'ACCIDENT'
    };

    this.state.vehicles.unshift(crashVehicle);

    // Camera NH299-1 triggers emergency
    const camera = this.state.cameras.find(c => c.id === 'NH299-1');
    if (camera) {
      camera.crash_sound_detected = true;
      camera.audio_decibels = 96; // Decibel spike!
      camera.assigned_signal = 'RED';
    }

    // Double Safety: Both Camera and Boss PC can act
    this.announce(
      'Emergency: Kripya rasta chhod dein, durghatna hui hai. Emergency medical dispatch on the way.',
      'ACCIDENT'
    );

    this.addIncident({
      type: 'ACCIDENT',
      severity: 'CRITICAL',
      location: 'NH-299 Crossing 1 Intersection',
      description: 'Severe Collision Detected (Loud Crash 96dB + Instant Vehicle Stop 0 km/h + Impact Alert).',
      action_taken: 'Signals switched to Emergency RED. Medical & Police PCR dispatched via Boss PC Dell 3310.'
    });

    this.emitPacket({
      type: 'EMERGENCY_ALERT',
      sender: 'NH299-1',
      receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-LOCAL-SPEAKERS',
      payload: {
        alert: 'CRITICAL_ACCIDENT_DETECTED',
        decibels: 96,
        vehicle_stopped: 'UP61CR0001',
        impact_speed: 62,
        action: 'HALT_ALL_TRAFFIC_AND_CALL_AMBULANCE',
        double_safety: 'Local Camera + Boss PC Dell 3310 Activated'
      }
    });

    this.notify();
  }

  public clearAccident() {
    this.state.accidentActive = false;
    this.state.vehicles = this.state.vehicles.filter(v => v.status !== 'ACCIDENT');
    const camera = this.state.cameras.find(c => c.id === 'NH299-1');
    if (camera) {
      camera.crash_sound_detected = false;
      camera.audio_decibels = 54;
    }
    this.addIncident({
      type: 'ACCIDENT',
      severity: 'INFO',
      location: 'Crossing 1',
      description: 'Accident cleared. Normal traffic signals resumed.',
      action_taken: 'Resumed Normal Rule on Dell 3310 Boss PC.'
    });
    this.notify();
  }

  public toggleBossConnection() {
    const newStatus = !this.state.config.boss_pc_connected;
    this.state.config.boss_pc_connected = newStatus;

    this.state.cameras.forEach(cam => {
      cam.status = newStatus ? 'ONLINE' : 'STANDALONE';
    });

    this.addIncident({
      type: 'BOSS_DISCONNECTED',
      severity: newStatus ? 'INFO' : 'HIGH',
      location: 'Central Network',
      description: newStatus
        ? 'Boss PC Dell 3310 reconnected to all 10 cameras.'
        : 'Boss PC Dell 3310 DISCONNECTED! Dual Mode: Cameras switched to Autonomous Standalone / P2P Consensus.',
      action_taken: newStatus
        ? 'Central coordination resumed.'
        : 'Rule: Disconnected Mode = Camera takes own decision independently.'
    });

    this.notify();
  }

  public setSoundEnabled(enabled: boolean) {
    this.state.config.sound_announcements_enabled = enabled;
    soundSynth.setMuted(!enabled);
    this.notify();
  }

  public updateConfig(newConfig: Partial<SystemConfig>) {
    this.state.config = { ...this.state.config, ...newConfig };
    this.saveConfigToStorage(this.state.config);
    this.recalculateActiveSignals(1);
    this.recalculateActiveSignals(2);
    this.notify();
  }

  public getSideVehicleCount(crossingId: 1 | 2, direction: Direction): number {
    const camera = this.state.cameras.find(c => c.crossing_id === crossingId && c.direction === direction);
    const activeVehicles = this.state.vehicles.filter(
      v => v.crossing_id === crossingId && v.direction === direction && !v.has_passed_stopline
    );
    const camCount = camera?.current_detections_count ?? 0;
    return Math.max(activeVehicles.length, camCount);
  }

  public calculateDynamicGreenTimes(crossingId: 1 | 2): DynamicSideCalculation[] {
    const timingConfig = this.state.config.crossing_timings[crossingId] || DEFAULT_CROSSING_TIMING;
    const directions: Array<'North' | 'South' | 'East' | 'West'> = ['North', 'South', 'East', 'West'];

    const crossingVehicles = this.state.vehicles.filter(v => v.crossing_id === crossingId && !v.has_passed_stopline);
    const emergencyVeh = crossingVehicles.find(v => v.is_emergency);
    const isJammed = this.state.density.current_density > timingConfig.max_density || this.state.density.is_jammed;

    // Step 1: Count vehicles on each side from camera data: North, South, East, West
    const counts: Record<string, number> = {};
    directions.forEach(dir => {
      counts[dir] = this.getSideVehicleCount(crossingId, dir);
    });

    const totalVehicles = Object.values(counts).reduce((sum, c) => sum + c, 0);

    // Step 2: Calculate Green Time for each side using Admin values
    // Green_Time = Green_Min + (Vehicles_on_this_side / Total_Vehicles) * (Green_Max - Green_Min)
    return directions.map(dir => {
      const count = counts[dir];
      const currentSignal = this.state.signals.find(s => s.crossing_id === crossingId && s.direction === dir);
      const isActiveGreen = currentSignal?.color === 'GREEN';

      // Rule: If Vehicles_on_side = 0 -> Green_Time = 0 Sec, Skip that side
      if (count === 0 && !emergencyVeh) {
        return {
          direction: dir,
          vehicle_count: 0,
          calculated_green_s: 0,
          is_active_green: isActiveGreen,
          is_skipped: true,
          rule_applied: '0 Gaadi -> Green 0 Sec (Skipped)'
        };
      }

      // Rule: If Ambulance / VIP detected -> Ignore formula, Give Full Green_Max time
      if (emergencyVeh && emergencyVeh.direction === dir) {
        return {
          direction: dir,
          vehicle_count: count,
          calculated_green_s: timingConfig.green_max_s,
          is_active_green: isActiveGreen,
          is_skipped: false,
          rule_applied: `Full Green_Max (${timingConfig.green_max_s}s) - ${emergencyVeh.type} Priority`
        };
      }

      // Rule: If Vehicle_Density > Max_Density -> Give Green_Max + Show Jam Alert + Divert Route
      if (isJammed) {
        return {
          direction: dir,
          vehicle_count: count,
          calculated_green_s: timingConfig.green_max_s,
          is_active_green: isActiveGreen,
          is_skipped: false,
          rule_applied: `Full Green_Max (${timingConfig.green_max_s}s) - Density Jam Alert`
        };
      }

      // Dynamic calculation formula
      const ratio = totalVehicles > 0 ? count / totalVehicles : 0.25;
      const dynamicGreen = Math.round(
        timingConfig.green_min_s + ratio * (timingConfig.green_max_s - timingConfig.green_min_s)
      );
      const clampedGreen = Math.min(timingConfig.green_max_s, Math.max(timingConfig.green_min_s, dynamicGreen));

      return {
        direction: dir,
        vehicle_count: count,
        calculated_green_s: clampedGreen,
        is_active_green: isActiveGreen,
        is_skipped: false,
        rule_applied: `Green: ${clampedGreen}s (Min ${timingConfig.green_min_s}s + ${count}/${totalVehicles} ratio)`
      };
    });
  }

  public recalculateActiveSignals(crossingId: 1 | 2) {
    const calculations = this.calculateDynamicGreenTimes(crossingId);
    const crossingSignals = this.state.signals.filter(s => s.crossing_id === crossingId);
    const greenSignal = crossingSignals.find(s => s.color === 'GREEN');

    if (greenSignal) {
      const calc = calculations.find(c => c.direction === greenSignal.direction);
      if (calc && calc.calculated_green_s > 0) {
        greenSignal.timer_s = Math.min(greenSignal.timer_s, calc.calculated_green_s);
        if (greenSignal.timer_s <= 0) {
          greenSignal.timer_s = calc.calculated_green_s;
        }
        greenSignal.priority_reason = calc.rule_applied;
      }
    }

    this.syncSignalsToCameras(crossingId, crossingSignals);
  }

  public updateCrossingTiming(crossingId: 1 | 2, newTiming: CrossingSignalTimingConfig) {
    this.state.config.crossing_timings[crossingId] = { ...newTiming };
    this.state.config.max_wait_time_s = newTiming.max_stop_s;
    this.state.config.yellow_duration_s = newTiming.yellow_s;
    this.state.config.red_min_duration_s = newTiming.red_base_s;
    this.state.config.max_density_threshold = newTiming.max_density;

    this.saveConfigToStorage(this.state.config);

    // Rule: If Admin changes any time in Admin Console, recalculate Green_Time immediately using new values
    this.recalculateActiveSignals(crossingId);

    // Send new timings to all 10 cameras NH299-1 to NH299-10 and Boss PC Dell 3310 instantly, without page reload
    this.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'ADMIN-CONSOLE',
      receiver: 'ALL-10-CAMERAS-AND-DELL-3310',
      payload: {
        action: 'TIME_UPDATE_APPLIED_LIVE',
        crossing_id: crossingId,
        new_timings: newTiming,
        affected_cameras: crossingId === 1 ? ['NH299-1', 'NH299-2', 'NH299-3', 'NH299-4'] : ['NH299-5', 'NH299-6', 'NH299-7', 'NH299-8'],
        boss_pc: 'DELL-3310'
      }
    });

    this.addIncident({
      type: 'BOSS_COMMAND',
      severity: 'INFO',
      location: `Crossing ${crossingId}`,
      description: `Admin updated signal timings: GreenMin=${newTiming.green_min_s}s, GreenMax=${newTiming.green_max_s}s, Yellow=${newTiming.yellow_s}s, RedBase=${newTiming.red_base_s}s, MaxStop=${newTiming.max_stop_s}s, MaxDensity=${newTiming.max_density}.`,
      action_taken: 'Sent live to 10 cameras and Dell 3310 without reload.'
    });

    this.notify();
  }

  public applyTimingToAllCrossings(newTiming: CrossingSignalTimingConfig) {
    this.state.config.crossing_timings[1] = { ...newTiming };
    this.state.config.crossing_timings[2] = { ...newTiming };
    this.state.config.max_wait_time_s = newTiming.max_stop_s;
    this.state.config.yellow_duration_s = newTiming.yellow_s;
    this.state.config.red_min_duration_s = newTiming.red_base_s;
    this.state.config.max_density_threshold = newTiming.max_density;

    this.saveConfigToStorage(this.state.config);

    this.recalculateActiveSignals(1);
    this.recalculateActiveSignals(2);

    this.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'ADMIN-CONSOLE',
      receiver: 'ALL-10-CAMERAS-AND-DELL-3310',
      payload: {
        action: 'APPLY_TO_ALL_CROSSINGS_LIVE',
        new_timings: newTiming,
        affected_cameras: ['NH299-1', 'NH299-2', 'NH299-3', 'NH299-4', 'NH299-5', 'NH299-6', 'NH299-7', 'NH299-8', 'NH299-9', 'NH299-10'],
        boss_pc: 'DELL-3310'
      }
    });

    this.addIncident({
      type: 'BOSS_COMMAND',
      severity: 'INFO',
      location: 'NH-299 All Crossings',
      description: `Admin applied timings to ALL crossings: GreenMin=${newTiming.green_min_s}s, GreenMax=${newTiming.green_max_s}s, Yellow=${newTiming.yellow_s}s, RedBase=${newTiming.red_base_s}s.`,
      action_taken: 'Global broadcast to 10 Edge Cameras and Dell 3310.'
    });

    this.notify();
  }

  public resetTimingsToDefault() {
    this.state.config.crossing_timings = {
      1: { ...DEFAULT_CROSSING_TIMING },
      2: { ...DEFAULT_CROSSING_TIMING }
    };
    this.state.config.max_wait_time_s = DEFAULT_CROSSING_TIMING.max_stop_s;
    this.state.config.yellow_duration_s = DEFAULT_CROSSING_TIMING.yellow_s;
    this.state.config.red_min_duration_s = DEFAULT_CROSSING_TIMING.red_base_s;
    this.state.config.max_density_threshold = DEFAULT_CROSSING_TIMING.max_density;

    this.saveConfigToStorage(this.state.config);
    this.recalculateActiveSignals(1);
    this.recalculateActiveSignals(2);

    this.emitPacket({
      type: 'BOSS_COMMAND',
      sender: 'ADMIN-CONSOLE',
      receiver: 'ALL-10-CAMERAS-AND-DELL-3310',
      payload: {
        action: 'RESET_TIMINGS_TO_DEFAULT',
        timings: DEFAULT_CROSSING_TIMING
      }
    });

    this.addIncident({
      type: 'BOSS_COMMAND',
      severity: 'INFO',
      location: 'Admin Console',
      description: 'Reset all signal timings to defaults (GreenMin=10s, GreenMax=60s, Yellow=3s, RedBase=30s, MaxStop=5s, MaxDensity=50).',
      action_taken: 'Restored default timing configurations.'
    });

    this.notify();
  }

  public setSelectedCamera(id: string | null) {
    this.state.selectedCameraId = id;
    this.notify();
  }

  public addStolenVehicle(record: StolenVehicleRecord) {
    this.state.stolenRegistry = [record, ...this.state.stolenRegistry];
    this.notify();
  }

  public removeStolenVehicle(plate: string) {
    this.state.stolenRegistry = this.state.stolenRegistry.filter(s => s.plate !== plate);
    this.notify();
  }

  public addDriverLicense(record: DriverLicenseRecord) {
    this.state.driverLicenses = [record, ...this.state.driverLicenses];
    this.notify();
  }
}

export const trafficSimulator = new TrafficSimulator();

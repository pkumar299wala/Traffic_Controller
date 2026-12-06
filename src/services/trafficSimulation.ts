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
  // FIX: Asli mode ON - nakli band
  public realMode: boolean = true;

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
        current_stranded_count: 0,
        current_density: 0,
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
          description: 'Boss PC Dell 3310 connected. 10 Edge AI Cameras synchronized via P2P LAN. REAL MODE ON - Nakli gaadi band.',
          action_taken: 'Autonomous monitoring active.',
          active: false
        }
      ],
      config: initialConfig,
      selectedCameraId: 'NH299-1',
      activeAnnouncements: ['NH-299 Smart Traffic System Online. REAL MODE - Asli Camera Data Only.'],
      lastAnnouncement: { text: 'NH-299 Smart Traffic System Online. REAL MODE - Asli Camera Data Only.', time: new Date().toLocaleTimeString() },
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
      } catch {}
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  private saveConfigToStorage(config: SystemConfig) {
    if (typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem('NH299_ADMIN_CONFIG', JSON.stringify(config)); } catch {}
    }
  }

  // FIX 1: Shuru me koi nakli gaadi nahi - khaali road
  private createInitialVehicles(): Vehicle[] {
    return [];
  }

  private createInitialChallans(): Challan[] {
    return [];
  }

  public subscribe(callback: (state: TrafficSimulationState) => void) {
    this.listeners.push(callback);
    callback(this.state);
    return () => { this.listeners = this.listeners.filter(cb => cb !== callback); };
  }

  private notify() {
    this.listeners.forEach(cb => cb({ ...this.state }));
  }

  public getState(): TrafficSimulationState {
    return this.state;
  }

  public start() {
    if (this.tickInterval) return;
    this.tickInterval = window.setInterval(() => { this.tick(); }, 1000);
  }

  public stop() {
    if (this.tickInterval) { clearInterval(this.tickInterval); this.tickInterval = null; }
  }

  private tick() {
    this.updateTrafficSignals();
    this.updateVehiclesMovement();
    this.processMiddleCamerasEarlyWarning();
    this.updateVehicleDensity();
    this.enforceMaxWaitTimeCap();
    // FIX 2: Nakli spawner BAND - ab sirf asli gaadi aayegi
    // if (Math.random() < 0.25 && this.state.vehicles.length < 12) {
    //   this.spawnVehicle('Car', false, false);
    // }
    this.notify();
  }

  // ============ FIX 3: ASLI CAMERA SE GAADI ============
  public addRealVehicle(plate: string, type: VehicleType, speed: number, cameraId: string, helmet: boolean = true) {
    const cleanPlate = plate.toUpperCase().trim().replace(/\s/g, '');
    if (!cleanPlate) return;
    // Double entry roko
    if (this.state.vehicles.some(v => v.vehicle_no === cleanPlate)) {
      alert('Ye gaadi pehle se list me hai: ' + cleanPlate);
      return;
    }

    const cam = this.state.cameras.find(c => c.id === cameraId);
    if (!cam) return;

    const isMid = cam.crossing_id === 'mid';
    const crossingId: 1 | 2 | 'mid' = isMid ? 'mid' : (typeof cam.crossing_id === 'number' ? cam.crossing_id : 1);
    let direction: Direction = cam.direction;
    if (direction === 'Mid-Eastbound' || direction === 'Mid-Westbound') {
      // mid me rehne do
    } else if (!['North','South','East','West'].includes(direction)) {
      direction = 'North';
    }

    const stolenMatch = this.state.stolenRegistry.find(s => s.plate === cleanPlate);
    const isStolen = !!stolenMatch;
    const isEmergency = type === 'Ambulance' || type === 'VIP';

    let initX = 50, initY = 50;
    if (direction === 'North') { initX = 48; initY = 10; }
    if (direction === 'South') { initX = 52; initY = 90; }
    if (direction === 'East') { initX = 90; initY = 52; }
    if (direction === 'West') { initX = 10; initY = 48; }

    this.vehicleCounter += 1;
    const newVeh: Vehicle = {
      id: `v-real-${Date.now()}-${this.vehicleCounter}`,
      vehicle_no: cleanPlate,
      type,
      speed_kmh: speed,
      helmet: type === 'Bike' ? helmet : undefined,
      seatbelt: type === 'Car' ? true : undefined,
      black_film: false,
      is_stolen: isStolen,
      is_emergency: isEmergency,
      crossing_id: crossingId,
      direction,
      lane: (direction === 'Mid-Eastbound' ? 'Mid-Lane1' : direction === 'Mid-Westbound' ? 'Mid-Lane2' : direction) as any,
      distance_to_stopline_m: 45,
      stopped_time_s: 0,
      x: initX,
      y: initY,
      has_passed_stopline: false,
      status: 'APPROACHING'
    };

    this.state.vehicles.push(newVeh);

    // Camera me update
    cam.last_plate_read = cleanPlate;
    cam.last_speed_kmh = speed;
    cam.current_detections_count = this.state.vehicles.filter(v => {
      if (cam.crossing_id === 'mid') return v.crossing_id === 'mid';
      return v.crossing_id === cam.crossing_id && v.direction === cam.direction;
    }).length;

    // JSON Packet Boss PC ko
    this.emitPacket({
      type: 'CAMERA_BROADCAST',
      sender: cameraId,
      receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P_MESH_ALL_CAMERAS',
      payload: {
        camera_id: cameraId,
        vehicle_no: cleanPlate,
        type,
        speed_kmh: Math.round(speed),
        helmet: newVeh.helmet,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        direction: `${direction}-In`,
        source: 'REAL_CAMERA_MANUAL_ENTRY'
      }
    });

    // Chori ki gaadi check
    if (isStolen) {
      this.handleStolenVehicleDetected(newVeh, cameraId, stolenMatch);
    }
    // Helmet challan
    if (type === 'Bike' && helmet === false) {
      this.issueChallan(cleanPlate, 'NO_HELMET', 'Two-Wheeler Rider Without Helmet (Sec 129 MV Act)', cameraId, 1000, true, speed);
    }
    // Over Speed
    if (speed > this.state.config.speed_limit_kmh) {
      this.issueChallan(cleanPlate, 'OVER_SPEEDING', `Speed Limit Violation (${Math.round(speed)} km/h in ${this.state.config.speed_limit_kmh} km/h Zone)`, cameraId, 2000, false, speed);
    }
    if (isEmergency) {
      soundSynth.playSiren(3000);
      this.announce('Ambulance aa rahi hai, rasta khali karein', 'AMBULANCE');
    }

    this.notify();
  }

  // FIX 4: Purani nakli gaadi saaf karo
  public clearFakeVehicles() {
    this.state.vehicles = [];
    this.state.cameras.forEach(c => { c.last_plate_read = undefined; c.last_speed_kmh = undefined; c.current_detections_count = 0; });
    this.notify();
  }

  private updateTrafficSignals() {
    const crossings: Array<1 | 2> = [1, 2];
    crossings.forEach(crossingId => {
      const timingConfig = this.state.config.crossing_timings[crossingId] || DEFAULT_CROSSING_TIMING;
      const crossingSignals = this.state.signals.filter(s => s.crossing_id === crossingId);
      const crossingVehicles = this.state.vehicles.filter(v => v.crossing_id === crossingId && !v.has_passed_stopline);
      const emergencyVeh = crossingVehicles.find(v => v.is_emergency);
      if (emergencyVeh) {
        crossingSignals.forEach(sig => {
          if (sig.direction === emergencyVeh.direction) {
            sig.color = 'GREEN'; sig.timer_s = timingConfig.green_max_s;
            sig.priority_reason = emergencyVeh.type === 'Ambulance' ? `🚨 AMBULANCE GREEN CORRIDOR (${timingConfig.green_max_s}s Full Green_Max)` : `🛡️ VIP CONVOY PRIORITY (${timingConfig.green_max_s}s Full Green_Max)`;
          } else { sig.color = 'RED'; sig.timer_s = timingConfig.green_max_s; sig.priority_reason = 'STOPPED FOR EMERGENCY CORRIDOR'; }
        });
        this.state.activeCorridor = { crossing_id: crossingId, direction: emergencyVeh.direction, reason: emergencyVeh.type === 'Ambulance' ? 'Ambulance Siren Corridor' : 'VIP Convoy Corridor' };
        this.emitPacket({ type: 'EMERGENCY_ALERT', sender: `NH299-${crossingId === 1 ? '1' : '5'}`, receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-CROSSING-BUS', payload: { alert: 'SPECIAL_GREEN_CORRIDOR_ACTIVE', crossing_id: crossingId, direction: emergencyVeh.direction, vehicle: emergencyVeh.vehicle_no, type: emergencyVeh.type, green_duration_s: timingConfig.green_max_s } });
        this.syncSignalsToCameras(crossingId, crossingSignals);
        return;
      }
      const overdueVehicle = crossingVehicles.find(v => v.stopped_time_s >= timingConfig.max_stop_s);
      const currentGreen = crossingSignals.find(s => s.color === 'GREEN');
      const currentYellow = crossingSignals.find(s => s.color === 'YELLOW');
      if (currentYellow) {
        currentYellow.timer_s -= 1;
        if (currentYellow.timer_s <= 0) {
          currentYellow.color = 'RED'; currentYellow.timer_s = timingConfig.red_base_s;
          const dynamicCalcs = this.calculateDynamicGreenTimes(crossingId);
          let nextDirection: Direction = 'North';
          if (overdueVehicle) { nextDirection = overdueVehicle.direction; }
          else {
            const activeCandidates = dynamicCalcs.filter(c => !c.is_skipped && c.vehicle_count > 0);
            if (activeCandidates.length > 0) {
              const directionETAs = activeCandidates.map(c => {
                const dirVehicles = crossingVehicles.filter(v => v.direction === c.direction);
                const minETA = dirVehicles.length > 0 ? Math.min(...dirVehicles.map(v => (v.distance_to_stopline_m / Math.max(1, v.speed_kmh / 3.6)))) : 10;
                return { dir: c.direction, eta: minETA, count: c.vehicle_count };
              });
              directionETAs.sort((a, b) => a.eta - b.eta);
              nextDirection = directionETAs[0].dir;
            } else {
              const allSides: Direction[] = ['North', 'East', 'South', 'West'];
              const currentIdx = allSides.indexOf(currentYellow.direction);
              nextDirection = allSides[(currentIdx + 1) % allSides.length];
            }
          }
          const nextSignal = crossingSignals.find(s => s.direction === nextDirection);
          if (nextSignal) {
            const nextCalc = dynamicCalcs.find(c => c.direction === nextDirection);
            const dynamicTime = nextCalc && nextCalc.calculated_green_s > 0 ? nextCalc.calculated_green_s : timingConfig.green_min_s;
            nextSignal.color = 'GREEN'; nextSignal.timer_s = dynamicTime;
            nextSignal.priority_reason = overdueVehicle ? `Max ${timingConfig.max_stop_s}s Wait Enforced` : (nextCalc?.rule_applied || `Dynamic Green: ${dynamicTime}s`);
            soundSynth.playSignalBeep();
          }
          this.emitPacket({ type: 'CONSENSUS_VOTE', sender: `CROSSING-${crossingId}-P2P-COLLAB`, receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-LOCAL-NODES', payload: { crossing: crossingId, winner_direction: nextDirection, rule: overdueVehicle ? 'MAX_STOP_ENFORCED' : 'DYNAMIC_GREEN_FORMULA', calculated_time: nextSignal?.timer_s, autonomous_edge: !this.state.config.boss_pc_connected } });
        }
      } else if (currentGreen) {
        currentGreen.timer_s -= 1;
        if (currentGreen.timer_s <= 0 || (overdueVehicle && overdueVehicle.direction !== currentGreen.direction)) {
          currentGreen.color = 'YELLOW'; currentGreen.timer_s = timingConfig.yellow_s; currentGreen.priority_reason = `Warning Phase (${timingConfig.yellow_s}s)`;
        }
      } else {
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
      if (camera) { camera.assigned_signal = sig.color; camera.time_remaining_s = sig.timer_s; }
    });
  }

  private updateVehiclesMovement() {
    const updatedVehicles: Vehicle[] = [];
    this.state.vehicles.forEach(vehicle => {
      let currentSignalColor: SignalColor = 'GREEN';
      if (vehicle.crossing_id === 1 || vehicle.crossing_id === 2) {
        const sig = this.state.signals.find(s => s.crossing_id === vehicle.crossing_id && s.direction === vehicle.direction);
        if (sig) currentSignalColor = sig.color;
      }
      if (!vehicle.has_passed_stopline && vehicle.status !== 'ACCIDENT') {
        if (vehicle.distance_to_stopline_m > 0) {
          if (currentSignalColor === 'RED' && vehicle.distance_to_stopline_m <= 10) {
            if (vehicle.is_emergency) { vehicle.distance_to_stopline_m -= (vehicle.speed_kmh / 3.6); }
            else { vehicle.status = 'WAITING'; vehicle.stopped_time_s += 1; }
          } else {
            vehicle.status = 'APPROACHING'; vehicle.stopped_time_s = 0;
            const distanceMoved = (vehicle.speed_kmh / 3.6);
            vehicle.distance_to_stopline_m -= distanceMoved;
            if (vehicle.direction === 'North') vehicle.y += 4;
            if (vehicle.direction === 'South') vehicle.y -= 4;
            if (vehicle.direction === 'East') vehicle.x -= 4;
            if (vehicle.direction === 'West') vehicle.x += 4;
          }
        } else {
          vehicle.has_passed_stopline = true; vehicle.status = 'PASSING';
          this.inspectVehicleAtCrossing(vehicle, currentSignalColor);
          if (vehicle.crossing_id === 1 && vehicle.direction === 'West') {
            vehicle.crossing_id = 'mid'; vehicle.direction = 'Mid-Eastbound'; vehicle.target_crossing = 2; vehicle.status = 'STRANDED'; vehicle.distance_to_stopline_m = 250; vehicle.has_passed_stopline = false;
          }
        }
      } else if (vehicle.crossing_id === 'mid') {
        vehicle.status = 'STRANDED';
        const distanceMoved = (vehicle.speed_kmh / 3.6);
        vehicle.distance_to_stopline_m -= distanceMoved;
        if (vehicle.direction === 'Mid-Eastbound') vehicle.x += 3; else vehicle.x -= 3;
        if (vehicle.distance_to_stopline_m <= 0) {
          const nextCrossing = vehicle.target_crossing || 2;
          vehicle.crossing_id = nextCrossing;
          vehicle.direction = vehicle.direction === 'Mid-Eastbound' ? 'East' : 'West';
          vehicle.distance_to_stopline_m = 30; vehicle.has_passed_stopline = false; vehicle.status = 'APPROACHING';
          this.emitPacket({ type: 'CAMERA_BROADCAST', sender: vehicle.direction === 'East' ? 'NH299-9' : 'NH299-10', receiver: `CROSSING-${nextCrossing}`, payload: { event: 'VEHICLE_EXITED_MIDDLE_CORRIDOR', vehicle_no: vehicle.vehicle_no, decrement_stranded_count: true } });
        }
      } else if (vehicle.has_passed_stopline) {
        if (vehicle.direction === 'North') vehicle.y += 5;
        if (vehicle.direction === 'South') vehicle.y -= 5;
        if (vehicle.direction === 'East') vehicle.x -= 5;
        if (vehicle.direction === 'West') vehicle.x += 5;
        if (vehicle.x < 5 || vehicle.x > 95 || vehicle.y < 5 || vehicle.y > 95) { vehicle.status = 'EXITED'; }
      }
      if (vehicle.status !== 'EXITED') updatedVehicles.push(vehicle);
    });
    this.state.vehicles = updatedVehicles;
  }

  private inspectVehicleAtCrossing(vehicle: Vehicle, signalColor: SignalColor) {
    const camera = this.findCameraForVehicle(vehicle);
    const cameraId = camera ? camera.id : 'NH299-1';
    const broadcastJSON = { camera_id: cameraId, vehicle_no: vehicle.vehicle_no, type: vehicle.type, speed_kmh: Math.round(vehicle.speed_kmh), helmet: vehicle.helmet, seatbelt: vehicle.seatbelt, black_film: vehicle.black_film, timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19), direction: `${vehicle.direction}-In` };
    this.emitPacket({ type: 'CAMERA_BROADCAST', sender: cameraId, receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P_MESH_ALL_CAMERAS', payload: broadcastJSON });
    if (camera) { camera.last_plate_read = vehicle.vehicle_no; camera.last_speed_kmh = vehicle.speed_kmh; camera.current_detections_count = Math.max(1, (camera.current_detections_count || 1)); }
    if (signalColor === 'RED' && !vehicle.is_emergency) { this.issueChallan(vehicle.vehicle_no, 'RED_LIGHT_JUMP', 'Red Light Signal Violation (Dangerous Driving Sec 184)', cameraId, 1000, false, vehicle.speed_kmh); }
    if (vehicle.type === 'Bike' && vehicle.helmet === false) { this.issueChallan(vehicle.vehicle_no, 'NO_HELMET', 'Two-Wheeler Rider Without Helmet (Sec 129 MV Act)', cameraId, 1000, true, vehicle.speed_kmh); }
    if (vehicle.type === 'Car' && vehicle.seatbelt === false) { this.issueChallan(vehicle.vehicle_no, 'NO_SEATBELT', 'Driver/Passenger Without Seatbelt (Sec 194B MV Act)', cameraId, 1000, true, vehicle.speed_kmh); }
    if ((vehicle.type === 'Car' || vehicle.type === 'Truck') && vehicle.black_film === true) { this.issueChallan(vehicle.vehicle_no, 'BLACK_FILM', 'Tinted Glass / Dark Sun Film On Windows (CMVR Rule 100)', cameraId, 1500, false, vehicle.speed_kmh); }
    if (vehicle.speed_kmh > this.state.config.speed_limit_kmh) { this.issueChallan(vehicle.vehicle_no, 'OVER_SPEEDING', `Speed Limit Violation (${Math.round(vehicle.speed_kmh)} km/h in ${this.state.config.speed_limit_kmh} km/h Zone)`, cameraId, 2000, false, vehicle.speed_kmh); }
    const stolenMatch = this.state.stolenRegistry.find(s => s.plate === vehicle.vehicle_no);
    if (stolenMatch || vehicle.is_stolen) { this.handleStolenVehicleDetected(vehicle, cameraId, stolenMatch); }
  }

  private handleStolenVehicleDetected(vehicle: Vehicle, cameraId: string, record?: StolenVehicleRecord) {
    const camera = this.state.cameras.find(c => c.id === cameraId);
    if (camera) camera.assigned_signal = 'RED';
    this.issueChallan(vehicle.vehicle_no, 'STOLEN_VEHICLE', `STOLEN VEHICLE DETECTED: Plate ${vehicle.vehicle_no} (FIR ${record?.fir_number || 'ACTIVE'})`, cameraId, 10000, true, vehicle.speed_kmh);
    this.announce('Yahin se chori ki gaadi paas hui hai. Police barricade alerted.', 'STOLEN_VEHICLE');
    this.addIncident({ type: 'STOLEN_INTERCEPT', severity: 'CRITICAL', location: `Camera ${cameraId}`, description: `Stolen Vehicle ${vehicle.vehicle_no} (${record?.model || 'Matched Plate'}) intercepted.`, action_taken: 'Red Light forced. Police PCR and Dell 3310 Boss Controller notified.' });
  }

  private processMiddleCamerasEarlyWarning() {
    const midVehiclesEast = this.state.vehicles.filter(v => v.crossing_id === 'mid' && v.direction === 'Mid-Eastbound');
    const midVehiclesWest = this.state.vehicles.filter(v => v.crossing_id === 'mid' && v.direction === 'Mid-Westbound');
    if (midVehiclesEast.length > 0) {
      const avgSpeed = Math.round(midVehiclesEast.reduce((acc, v) => acc + v.speed_kmh, 0) / midVehiclesEast.length);
      const estETA = Math.round(Math.min(...midVehiclesEast.map(v => v.distance_to_stopline_m / (v.speed_kmh / 3.6))));
      this.emitPacket({ type: 'EARLY_WARNING', sender: 'NH299-9', receiver: 'CROSSING-2-BOSS-CAMERA (NH299-5)', payload: { message: `Prepare: ${midVehiclesEast.length} vehicles coming from Mid/West, Speed ${avgSpeed} km/h, ETA ${estETA} sec`, vehicle_count: midVehiclesEast.length, avg_speed_kmh: avgSpeed, eta_seconds: estETA, target_crossing: 2 } });
    }
    if (midVehiclesWest.length > 0) {
      const avgSpeed = Math.round(midVehiclesWest.reduce((acc, v) => acc + v.speed_kmh, 0) / midVehiclesWest.length);
      const estETA = Math.round(Math.min(...midVehiclesWest.map(v => v.distance_to_stopline_m / (v.speed_kmh / 3.6))));
      this.emitPacket({ type: 'EARLY_WARNING', sender: 'NH299-10', receiver: 'CROSSING-1-BOSS-CAMERA (NH299-1)', payload: { message: `Prepare: ${midVehiclesWest.length} vehicles coming from East, Speed ${avgSpeed} km/h, ETA ${estETA} sec`, vehicle_count: midVehiclesWest.length, avg_speed_kmh: avgSpeed, eta_seconds: estETA, target_crossing: 1 } });
    }
  }

  private updateVehicleDensity() {
    const stranded = this.state.vehicles.filter(v => v.crossing_id === 'mid' || (v.status === 'WAITING' && v.stopped_time_s > 3));
    const strandedCount = stranded.length;
    const roadArea = this.state.config.road_area_sqm;
    const densityVal = Number(((strandedCount / roadArea) * 1000).toFixed(2));
    const isJammed = densityVal > this.state.config.max_density_threshold;
    this.state.density = { ...this.state.density, current_stranded_count: strandedCount, current_density: densityVal, is_jammed: isJammed, jam_duration_s: isJammed ? this.state.density.jam_duration_s + 1 : 0, diversion_active: isJammed };
    if (isJammed && !this.state.jamActive) {
      this.state.jamActive = true;
      this.announce('Jam se nikalne me 15 minute lagenge, jaldi hai to dusre route se jayein', 'TRAFFIC_JAM');
      this.addIncident({ type: 'TRAFFIC_JAM', severity: 'HIGH', location: 'NH-299 Mid-Highway Segment', description: `Traffic Density (${densityVal} veh/1000m²) exceeded Max Limit (${this.state.config.max_density_threshold}).`, action_taken: 'Divert Route triggered. Upstream signals throttled. Audio announcement broadcast.' });
      this.emitPacket({ type: 'BOSS_COMMAND', sender: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-DENSITY-CONSENSUS', receiver: 'ALL-CAMERAS', payload: { command: 'ACTIVATE_TRAFFIC_JAM_DIVERSION', density: densityVal, max_density: this.state.config.max_density_threshold, suggested_detour: 'NH-299 Bypass Lane / Service Road Link' } });
    } else if (!isJammed && this.state.jamActive) { this.state.jamActive = false; }
  }

  private enforceMaxWaitTimeCap() {
    this.state.vehicles.forEach(vehicle => {
      if (vehicle.stopped_time_s >= this.state.config.max_wait_time_s && (vehicle.crossing_id === 1 || vehicle.crossing_id === 2)) {
        const signal = this.state.signals.find(s => s.crossing_id === vehicle.crossing_id && s.direction === vehicle.direction);
        if (signal && signal.color !== 'GREEN') { signal.priority_reason = `Overdue Wait (${vehicle.stopped_time_s}s >= ${this.state.config.max_wait_time_s}s)`; }
      }
    });
  }

  private findCameraForVehicle(vehicle: Vehicle): CameraNode | undefined {
    if (vehicle.crossing_id === 'mid') { return this.state.cameras.find(c => c.id === (vehicle.direction === 'Mid-Eastbound' ? 'NH299-9' : 'NH299-10')); }
    return this.state.cameras.find(c => c.crossing_id === vehicle.crossing_id && c.direction === vehicle.direction);
  }

  public issueChallan(vehicle_no: string, violation: Challan['violation'], violation_name: string, camera_id: string, fine_amount: number, notify_next_crossing: boolean, speed_kmh?: number) {
    this.challanCounter += 1;
    const dlMatch = this.state.driverLicenses.find(d => d.registered_plate === vehicle_no);
    const newChallan: Challan = { id: `CH-20261108-${this.challanCounter}`, vehicle_no, violation, violation_name, camera_id, fine_amount, notify_next_crossing, speed_kmh: speed_kmh ? Math.round(speed_kmh) : undefined, speed_limit_kmh: this.state.config.speed_limit_kmh, timestamp: new Date().toLocaleTimeString(), status: 'ISSUED', location: `NH-299 Camera ${camera_id}`, driver_name: dlMatch ? dlMatch.holder_name : 'Registered Vehicle Owner' };
    this.state.challans = [newChallan, ...this.state.challans.slice(0, 49)];
    soundSynth.playChallanChime();
    this.emitPacket({ type: 'CHALLAN_NOTICE', sender: camera_id, receiver: notify_next_crossing ? 'NEXT_CROSSING_CAMERA' : 'DELL-3310-BOSS-CENTRAL-RECORDS', payload: { challan_id: newChallan.id, vehicle_no, violation, fine_amount, notify_next_crossing } });
  }

  public emitPacket(packet: Omit<JSONPacket, 'id' | 'timestamp'>) {
    this.packetCounter += 1;
    const newPacket: JSONPacket = { id: `PKT-${String(this.packetCounter).padStart(5, '0')}`, timestamp: new Date().toLocaleTimeString() + '.' + String(Math.floor(Math.random() * 900) + 100), ...packet };
    this.state.packets = [newPacket, ...this.state.packets.slice(0, 79)];
  }

  public addIncident(incident: Omit<SystemIncident, 'id' | 'timestamp' | 'active'>) {
    const newInc: SystemIncident = { id: `INC-${Date.now().toString().slice(-6)}`, timestamp: new Date().toLocaleTimeString(), active: true, ...incident };
    this.state.incidents = [newInc, ...this.state.incidents.slice(0, 19)];
  }

  public announce(text: string, type: 'RULES' | 'TRAFFIC_JAM' | 'STOLEN_VEHICLE' | 'AMBULANCE' | 'ACCIDENT') {
    this.state.lastAnnouncement = { text, time: new Date().toLocaleTimeString() };
    this.state.activeAnnouncements = [text, ...this.state.activeAnnouncements.slice(0, 9)];
    if (this.state.config.sound_announcements_enabled) { soundSynth.speakAnnouncement(text, 'hi-IN'); }
  }

  public spawnVehicle(type: VehicleType, isEmergency: boolean = false, isStolen: boolean = false) {
    // Purana nakli spawn - ab use nahi hoga, lekin Admin button ke liye rakha hai
    this.vehicleCounter += 1;
    const crossing: 1 | 2 = Math.random() > 0.5 ? 1 : 2;
    const directions: Direction[] = ['North', 'East', 'South', 'West'];
    const direction = directions[Math.floor(Math.random() * directions.length)];
    let speed = 40 + Math.floor(Math.random() * 25);
    if (type === 'Ambulance') speed = 55;
    if (isStolen) speed = 72;
    const helmet = type === 'Bike' ? (Math.random() > 0.35) : undefined;
    const seatbelt = type === 'Car' ? (Math.random() > 0.3) : undefined;
    const black_film = type === 'Car' ? (Math.random() < 0.25) : false;
    let initX = 50, initY = 50;
    if (direction === 'North') { initX = 48; initY = 10; }
    if (direction === 'South') { initX = 52; initY = 90; }
    if (direction === 'East') { initX = 90; initY = 52; }
    if (direction === 'West') { initX = 10; initY = 48; }
    const vehicle_no = isStolen ? 'UP61AB9999' : `UP61AB${1000 + Math.floor(Math.random()*9000)}`;
    const newVeh: Vehicle = { id: `v-${Date.now()}-${this.vehicleCounter}-${Math.random().toString(36).slice(2, 7)}`, vehicle_no, type, speed_kmh: speed, helmet, seatbelt, black_film, is_stolen: isStolen, is_emergency: isEmergency, crossing_id: crossing, direction, lane: direction as any, distance_to_stopline_m: 45, stopped_time_s: 0, x: initX, y: initY, has_passed_stopline: false, status: 'APPROACHING' };
    this.state.vehicles.push(newVeh);
    if (isEmergency) {
      soundSynth.playSiren(3000);
      this.announce('Ambulance aa rahi hai, rasta khali karein', 'AMBULANCE');
      this.addIncident({ type: 'AMBULANCE_CORRIDOR', severity: 'HIGH', location: `Crossing ${crossing} Approach (${direction})`, description: `Emergency Ambulance ${vehicle_no} detected with siren active. Special Green Corridor generated.`, action_taken: 'All intersecting signals set to RED. Ambulance lane set to continuous GREEN.' });
    }
    this.notify();
  }

  public triggerAccident() {
    this.state.accidentActive = true;
    soundSynth.playCrash();
    const crashVehicle: Vehicle = { id: `v-crash-${Date.now()}`, vehicle_no: 'UP61CR0001', type: 'Car', speed_kmh: 0, seatbelt: false, black_film: false, is_stolen: false, is_emergency: false, crossing_id: 1, direction: 'North', lane: 'North', distance_to_stopline_m: 5, stopped_time_s: 1, x: 50, y: 50, has_passed_stopline: false, status: 'ACCIDENT' };
    this.state.vehicles.unshift(crashVehicle);
    const camera = this.state.cameras.find(c => c.id === 'NH299-1');
    if (camera) { camera.crash_sound_detected = true; camera.audio_decibels = 96; camera.assigned_signal = 'RED'; }
    this.announce('Emergency: Kripya rasta chhod dein, durghatna hui hai. Emergency medical dispatch on the way.', 'ACCIDENT');
    this.addIncident({ type: 'ACCIDENT', severity: 'CRITICAL', location: 'NH-299 Crossing 1 Intersection', description: 'Severe Collision Detected (Loud Crash 96dB + Instant Vehicle Stop 0 km/h + Impact Alert).', action_taken: 'Signals switched to Emergency RED. Medical & Police PCR dispatched via Boss PC Dell 3310.' });
    this.emitPacket({ type: 'EMERGENCY_ALERT', sender: 'NH299-1', receiver: this.state.config.boss_pc_connected ? 'DELL-3310-BOSS' : 'P2P-LOCAL-SPEAKERS', payload: { alert: 'CRITICAL_ACCIDENT_DETECTED', decibels: 96, vehicle_stopped: 'UP61CR0001', impact_speed: 62, action: 'HALT_ALL_TRAFFIC_AND_CALL_AMBULANCE', double_safety: 'Local Camera + Boss PC Dell 3310 Activated' } });
    this.notify();
  }

  public clearAccident() {
    this.state.accidentActive = false;
    this.state.vehicles = this.state.vehicles.filter(v => v.status !== 'ACCIDENT');
    const camera = this.state.cameras.find(c => c.id === 'NH299-1');
    if (camera) { camera.crash_sound_detected = false; camera.audio_decibels = 54; }
    this.addIncident({ type: 'ACCIDENT', severity: 'INFO', location: 'Crossing 1', description: 'Accident cleared. Normal traffic signals resumed.', action_taken: 'Resumed Normal Rule on Dell 3310 Boss PC.' });
    this.notify();
  }

  public toggleBossConnection() {
    const newStatus = !this.state.config.boss_pc_connected;
    this.state.config.boss_pc_connected = newStatus;
    this.state.cameras.forEach(cam => { cam.status = newStatus ? 'ONLINE' : 'STANDALONE'; });
    this.addIncident({ type: 'BOSS_DISCONNECTED', severity: newStatus ? 'INFO' : 'HIGH', location: 'Central Network', description: newStatus ? 'Boss PC Dell 3310 reconnected to all 10 cameras.' : 'Boss PC Dell 3310 DISCONNECTED! Dual Mode: Cameras switched to Autonomous Standalone / P2P Consensus.', action_taken: newStatus ? 'Central coordination resumed.' : 'Rule: Disconnected Mode = Camera takes own decision independently.' });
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
    const activeVehicles = this.state.vehicles.filter(v => v.crossing_id === crossingId && v.direction === direction && !v.has_passed_stopline);
    const camCount = camera?.current_detections_count ?? 0;
    return Math.max(activeVehicles.length, camCount);
  }

  public calculateDynamicGreenTimes(crossingId: 1 | 2): DynamicSideCalculation[] {
    const timingConfig = this.state.config.crossing_timings[crossingId] || DEFAULT_CROSSING_TIMING;
    const directions: Array<'North' | 'South' | 'East' | 'West'> = ['North', 'South', 'East', 'West'];
    const crossingVehicles = this.state.vehicles.filter(v => v.crossing_id === crossingId && !v.has_passed_stopline);
    const emergencyVeh = crossingVehicles.find(v => v.is_emergency);
    const isJammed = this.state.density.current_density > timingConfig.max_density || this.state.density.is_jammed;
    const counts: Record<string, number> = {};
    directions.forEach(dir => { counts[dir] = this.getSideVehicleCount(crossingId, dir); });
    const totalVehicles = Object.values(counts).reduce((sum, c) => sum + c, 0);
    return directions.map(dir => {
      const count = counts[dir];
      const currentSignal = this.state.signals.find(s => s.crossing_id === crossingId && s.direction === dir);
      const isActiveGreen = currentSignal?.color === 'GREEN';
      if (count === 0 && !emergencyVeh) { return { direction: dir, vehicle_count: 0, calculated_green_s: 0, is_active_green: isActiveGreen, is_skipped: true, rule_applied: '0 Gaadi -> Green 0 Sec (Skipped)' }; }
      if (emergencyVeh && emergencyVeh.direction === dir) { return { direction: dir, vehicle_count: count, calculated_green_s: timingConfig.green_max_s, is_active_green: isActiveGreen, is_skipped: false, rule_applied: `Full Green_Max (${timingConfig.green_max_s}s) - ${emergencyVeh.type} Priority` }; }
      if (isJammed) { return { direction: dir, vehicle_count: count, calculated_green_s: timingConfig.green_max_s, is_active_green: isActiveGreen, is_skipped: false, rule_applied: `Full Green_Max (${timingConfig.green_max_s}s) - Density Jam Alert` }; }
      const ratio = totalVehicles > 0 ? count / totalVehicles : 0.25;
      const dynamicGreen = Math.round(timingConfig.green_min_s + ratio * (timingConfig.green_max_s - timingConfig.green_min_s));
      const clampedGreen = Math.min(timingConfig.green_max_s, Math.max(timingConfig.green_min_s, dynamicGreen));
      return { direction: dir, vehicle_count: count, calculated_green_s: clampedGreen, is_active_green: isActiveGreen, is_skipped: false, rule_applied: `Green: ${clampedGreen}s (Min ${timingConfig.green_min_s}s + ${count}/${totalVehicles} ratio)` };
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
        if (greenSignal.timer_s <= 0) { greenSignal.timer_s = calc.calculated_green_s; }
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
    this.recalculateActiveSignals(crossingId);
    this.emitPacket({ type: 'BOSS_COMMAND', sender: 'ADMIN-CONSOLE', receiver: 'ALL-10-CAMERAS-AND-DELL-3310', payload: { action: 'TIME_UPDATE_APPLIED_LIVE', crossing_id: crossingId, new_timings: newTiming, affected_cameras: crossingId === 1 ? ['NH299-1', 'NH299-2', 'NH299-3', 'NH299-4'] : ['NH299-5', 'NH299-6', 'NH299-7', 'NH299-8'], boss_pc: 'DELL-3310' } });
    this.addIncident({ type: 'BOSS_COMMAND', severity: 'INFO', location: `Crossing ${crossingId}`, description: `Admin updated signal timings: GreenMin=${newTiming.green_min_s}s, GreenMax=${newTiming.green_max_s}s, Yellow=${newTiming.yellow_s}s, RedBase=${newTiming.red_base_s}s, MaxStop=${newTiming.max_stop_s}s, MaxDensity=${newTiming.max_density}.`, action_taken: 'Sent live to 10 cameras and Dell 3310 without reload.' });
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
    this.emitPacket({ type: 'BOSS_COMMAND', sender: 'ADMIN-CONSOLE', receiver: 'ALL-10-CAMERAS-AND-DELL-3310', payload: { action: 'APPLY_TO_ALL_CROSSINGS_LIVE', new_timings: newTiming, affected_cameras: ['NH299-1', 'NH299-2', 'NH299-3', 'NH299-4', 'NH299-5', 'NH299-6', 'NH299-7', 'NH299-8', 'NH299-9', 'NH299-10'], boss_pc: 'DELL-3310' } });
    this.addIncident({ type: 'BOSS_COMMAND', severity: 'INFO', location: 'NH-299 All Crossings', description: `Admin applied timings to ALL crossings: GreenMin=${newTiming.green_min_s}s, GreenMax=${newTiming.green_max_s}s, Yellow=${newTiming.yellow_s}s, RedBase=${newTiming.red_base_s}s.`, action_taken: 'Global broadcast to 10 Edge Cameras and Dell 3310.' });
    this.notify();
  }

  public resetTimingsToDefault() {
    this.state.config.crossing_timings = { 1: { ...DEFAULT_CROSSING_TIMING }, 2: { ...DEFAULT_CROSSING_TIMING } };
    this.state.config.max_wait_time_s = DEFAULT_CROSSING_TIMING.max_stop_s;
    this.state.config.yellow_duration_s = DEFAULT_CROSSING_TIMING.yellow_s;
    this.state.config.red_min_duration_s = DEFAULT_CROSSING_TIMING.red_base_s;
    this.state.config.max_density_threshold = DEFAULT_CROSSING_TIMING.max_density;
    this.saveConfigToStorage(this.state.config);
    this.recalculateActiveSignals(1);
    this.recalculateActiveSignals(2);
    this.emitPacket({ type: 'BOSS_COMMAND', sender: 'ADMIN-CONSOLE', receiver: 'ALL-10-CAMERAS-AND-DELL-3310', payload: { action: 'RESET_TIMINGS_TO_DEFAULT', timings: DEFAULT_CROSSING_TIMING } });
    this.addIncident({ type: 'BOSS_COMMAND', severity: 'INFO', location: 'Admin Console', description: 'Reset all signal timings to defaults (GreenMin=10s, GreenMax=60s, Yellow=3s, RedBase=30s, MaxStop=5s, MaxDensity=50).', action_taken: 'Restored default timing configurations.' });
    this.notify();
  }

  public setSelectedCamera(id: string | null) { this.state.selectedCameraId = id; this.notify(); }
  public addStolenVehicle(record: StolenVehicleRecord) { this.state.stolenRegistry = [record, ...this.state.stolenRegistry]; this.notify(); }
  public removeStolenVehicle(plate: string) { this.state.stolenRegistry = this.state.stolenRegistry.filter(s => s.plate !== plate); this.notify(); }
  public addDriverLicense(record: DriverLicenseRecord) { this.state.driverLicenses = [record, ...this.state.driverLicenses]; this.notify(); }
}

export const trafficSimulator = new TrafficSimulator();

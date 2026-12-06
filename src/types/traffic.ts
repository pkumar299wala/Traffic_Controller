/**
 * NH-299 Smart Traffic Management System Types
 */

export type VehicleType = 'Bike' | 'Car' | 'Truck' | 'Ambulance' | 'VIP';

export type SignalColor = 'GREEN' | 'YELLOW' | 'RED';

export type Direction = 'North' | 'South' | 'East' | 'West' | 'Mid-Eastbound' | 'Mid-Westbound';

export interface Vehicle {
  id: string;
  vehicle_no: string;
  type: VehicleType;
  speed_kmh: number;
  helmet?: boolean;      // For bikes
  seatbelt?: boolean;    // For cars/trucks
  black_film?: boolean;  // For cars/trucks
  is_stolen: boolean;
  is_emergency: boolean; // Ambulance siren or VIP convoy
  crossing_id: 1 | 2 | 'mid';
  direction: Direction;
  lane: 'North' | 'South' | 'East' | 'West' | 'Mid-Lane1' | 'Mid-Lane2';
  distance_to_stopline_m: number;
  stopped_time_s: number; // Max rule: no vehicle stopped > 5s
  x: number; // 0 to 100 on segment
  y: number;
  target_crossing?: 1 | 2;
  has_passed_stopline: boolean;
  status: 'APPROACHING' | 'WAITING' | 'PASSING' | 'STRANDED' | 'EXITED' | 'ACCIDENT';
  // FIX: Asli ya Nakli - pata chale gaadi kahan se aayi
  source?: 'REAL_CAMERA' | 'REAL_CAMERA_MANUAL_ENTRY' | 'SIMULATION' | 'ADMIN';
}

export interface CameraNode {
  id: string; // 'NH299-1' to 'NH299-10'
  name: string;
  device_model: 'Samsung A04e' | 'Edge Mobile AI Node';
  location: 'Crossing 1' | 'Crossing 2' | 'Middle Segment';
  crossing_id: 1 | 2 | 'mid';
  direction: Direction;
  status: 'ONLINE' | 'STANDALONE' | 'OFFLINE';
  cpu_percent: number;
  temp_c: number;
  battery_percent: number;
  wifi_rssi_dbm: number;
  ai_models: {
    object_detection: string; // 'YOLOv8-Nano'
    ocr: string;              // 'EasyOCR v2.1'
    audio_mfcc: string;       // 'Siren/Crash Classifier'
  };
  current_detections_count: number;
  last_plate_read?: string;
  last_speed_kmh?: number;
  audio_decibels: number;
  siren_detected: boolean;
  crash_sound_detected: boolean;
  assigned_signal: SignalColor;
  time_remaining_s: number;
  // FIX: Asli Camera ke liye naye fields - Modal isko use karega
  is_live_camera?: boolean; // true = asli mobile camera chalu hai
  live_stream_active?: boolean; // true = video chal raha hai
  source?: 'REAL_CAMERA' | 'SIMULATION';
  last_seen_at?: string; // aakhri baar kab data aaya
}

// FIX: Naya Type - Asli Camera se aane wala data
export interface LiveCameraFeed {
  camera_id: string;
  plate_no: string;
  type: VehicleType;
  speed_kmh: number;
  helmet?: boolean;
  timestamp: string;
  source: 'REAL_CAMERA' | 'REAL_CAMERA_MANUAL_ENTRY';
}

export interface TrafficSignal {
  crossing_id: 1 | 2;
  direction: 'North' | 'South' | 'East' | 'West';
  color: SignalColor;
  timer_s: number;
  vehicle_count: number;
  avg_speed_kmh: number;
  earliest_eta_s: number;
  priority_reason?: string;
}

export interface Challan {
  id: string;
  vehicle_no: string;
  violation: 'RED_LIGHT_JUMP' | 'NO_HELMET' | 'NO_SEATBELT' | 'BLACK_FILM' | 'OVER_SPEEDING' | 'STOLEN_VEHICLE';
  violation_name: string;
  camera_id: string;
  fine_amount: number;
  notify_next_crossing: boolean;
  speed_kmh?: number;
  speed_limit_kmh?: number;
  timestamp: string;
  status: 'ISSUED' | 'PAID' | 'DISPUTED';
  location: string;
  driver_name?: string;
}

export interface JSONPacket {
  id: string;
  timestamp: string;
  type: 'CAMERA_BROADCAST' | 'EARLY_WARNING' | 'EMERGENCY_ALERT' | 'BOSS_COMMAND' | 'CHALLAN_NOTICE' | 'CONSENSUS_VOTE';
  sender: string;
  receiver: string;
  payload: Record<string, unknown>;
}

export interface StolenVehicleRecord {
  plate: string;
  model: string;
  owner: string;
  reported_date: string;
  fir_number: string;
}

export interface DriverLicenseRecord {
  dl_number: string;
  holder_name: string;
  phone: string;
  valid_till: string;
  registered_plate: string;
}

export interface RoadDensityState {
  road_name: string;
  segment_length_m: number;
  road_area_sqm: number;
  max_density_threshold: number; // vehicles per 1000 sqm
  current_stranded_count: number;
  current_density: number;
  is_jammed: boolean;
  jam_duration_s: number;
  diversion_active: boolean;
}

export interface SystemIncident {
  id: string;
  timestamp: string;
  type: 'ACCIDENT' | 'AMBULANCE_CORRIDOR' | 'VIP_CONVOY' | 'STOLEN_INTERCEPT' | 'TRAFFIC_JAM' | 'BOSS_DISCONNECTED' | 'BOSS_COMMAND';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO';
  location: string;
  description: string;
  action_taken: string;
  active: boolean;
}

export interface CrossingSignalTimingConfig {
  green_min_s: number;    // Default 10 Sec, Range 5 to 20 Sec
  green_max_s: number;    // Default 60 Sec, Range 30 to 90 Sec
  yellow_s: number;       // Default 3 Sec, Range 2 to 5 Sec
  red_base_s: number;     // Default 30 Sec, Range 15 to 60 Sec
  max_stop_s: number;     // Default 5 Sec, Range 3 to 10 Sec (Rule: No vehicle stops more than this)
  max_density: number;    // Default 50, Range 10 to 100
}

export interface DynamicSideCalculation {
  direction: 'North' | 'South' | 'East' | 'West';
  vehicle_count: number;
  calculated_green_s: number;
  is_active_green: boolean;
  is_skipped: boolean;
  rule_applied: string;
}

export interface SystemConfig {
  speed_limit_kmh: number;
  boss_pc_connected: boolean;
  sound_announcements_enabled: boolean;
  announcement_language: 'HINDI' | 'ENGLISH' | 'BILINGUAL';
  speaker_volume: number;
  road_area_sqm: number;
  crossing_timings: {
    1: CrossingSignalTimingConfig;
    2: CrossingSignalTimingConfig;
  };
  // Fallback backwards-compatibility getters
  max_density_threshold: number;
  max_wait_time_s: number;
  yellow_duration_s: number;
  red_min_duration_s: number;
}

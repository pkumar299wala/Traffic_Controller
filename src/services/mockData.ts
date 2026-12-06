import { CameraNode, StolenVehicleRecord, DriverLicenseRecord, TrafficSignal, SystemConfig } from '../types/traffic';

export const INITIAL_CAMERAS: CameraNode[] = [
  // Crossing 1
  {
    id: 'NH299-1',
    name: 'NH299-1 (Crossing 1 - North)',
    device_model: 'Samsung A04e',
    location: 'Crossing 1',
    crossing_id: 1,
    direction: 'North',
    status: 'ONLINE',
    cpu_percent: 42,
    temp_c: 38.5,
    battery_percent: 94,
    wifi_rssi_dbm: -58,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 54,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'GREEN',
    time_remaining_s: 4,
  },
  {
    id: 'NH299-2',
    name: 'NH299-2 (Crossing 1 - East)',
    device_model: 'Samsung A04e',
    location: 'Crossing 1',
    crossing_id: 1,
    direction: 'East',
    status: 'ONLINE',
    cpu_percent: 46,
    temp_c: 39.1,
    battery_percent: 88,
    wifi_rssi_dbm: -61,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 3,
    audio_decibels: 58,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },
  {
    id: 'NH299-3',
    name: 'NH299-3 (Crossing 1 - South)',
    device_model: 'Samsung A04e',
    location: 'Crossing 1',
    crossing_id: 1,
    direction: 'South',
    status: 'ONLINE',
    cpu_percent: 39,
    temp_c: 37.8,
    battery_percent: 96,
    wifi_rssi_dbm: -55,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 1,
    audio_decibels: 52,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },
  {
    id: 'NH299-4',
    name: 'NH299-4 (Crossing 1 - West)',
    device_model: 'Samsung A04e',
    location: 'Crossing 1',
    crossing_id: 1,
    direction: 'West',
    status: 'ONLINE',
    cpu_percent: 44,
    temp_c: 40.2,
    battery_percent: 82,
    wifi_rssi_dbm: -64,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 55,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },

  // Crossing 2
  {
    id: 'NH299-5',
    name: 'NH299-5 (Crossing 2 - North)',
    device_model: 'Samsung A04e',
    location: 'Crossing 2',
    crossing_id: 2,
    direction: 'North',
    status: 'ONLINE',
    cpu_percent: 41,
    temp_c: 38.0,
    battery_percent: 91,
    wifi_rssi_dbm: -57,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 53,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'GREEN',
    time_remaining_s: 4,
  },
  {
    id: 'NH299-6',
    name: 'NH299-6 (Crossing 2 - East)',
    device_model: 'Samsung A04e',
    location: 'Crossing 2',
    crossing_id: 2,
    direction: 'East',
    status: 'ONLINE',
    cpu_percent: 48,
    temp_c: 41.0,
    battery_percent: 85,
    wifi_rssi_dbm: -63,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 1,
    audio_decibels: 56,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },
  {
    id: 'NH299-7',
    name: 'NH299-7 (Crossing 2 - South)',
    device_model: 'Samsung A04e',
    location: 'Crossing 2',
    crossing_id: 2,
    direction: 'South',
    status: 'ONLINE',
    cpu_percent: 43,
    temp_c: 38.7,
    battery_percent: 90,
    wifi_rssi_dbm: -59,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 51,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },
  {
    id: 'NH299-8',
    name: 'NH299-8 (Crossing 2 - West)',
    device_model: 'Samsung A04e',
    location: 'Crossing 2',
    crossing_id: 2,
    direction: 'West',
    status: 'ONLINE',
    cpu_percent: 45,
    temp_c: 39.5,
    battery_percent: 87,
    wifi_rssi_dbm: -60,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 3,
    audio_decibels: 57,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'RED',
    time_remaining_s: 3,
  },

  // Middle Road Cameras
  {
    id: 'NH299-9',
    name: 'NH299-9 (Midway Lane A - Eastbound)',
    device_model: 'Samsung A04e',
    location: 'Middle Segment',
    crossing_id: 'mid',
    direction: 'Mid-Eastbound',
    status: 'ONLINE',
    cpu_percent: 36,
    temp_c: 37.2,
    battery_percent: 98,
    wifi_rssi_dbm: -52,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 59,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'GREEN',
    time_remaining_s: 0,
  },
  {
    id: 'NH299-10',
    name: 'NH299-10 (Midway Lane B - Westbound)',
    device_model: 'Samsung A04e',
    location: 'Middle Segment',
    crossing_id: 'mid',
    direction: 'Mid-Westbound',
    status: 'ONLINE',
    cpu_percent: 38,
    temp_c: 37.9,
    battery_percent: 95,
    wifi_rssi_dbm: -54,
    ai_models: {
      object_detection: 'YOLOv8-Nano (TFLite)',
      ocr: 'EasyOCR v2.1 (Plate Recognizer)',
      audio_mfcc: 'MFCC Siren/Crash Classifier'
    },
    current_detections_count: 2,
    audio_decibels: 58,
    siren_detected: false,
    crash_sound_detected: false,
    assigned_signal: 'GREEN',
    time_remaining_s: 0,
  },
];

export const INITIAL_TRAFFIC_SIGNALS: TrafficSignal[] = [
  // Crossing 1
  { crossing_id: 1, direction: 'North', color: 'GREEN', timer_s: 4, vehicle_count: 2, avg_speed_kmh: 48, earliest_eta_s: 2.1 },
  { crossing_id: 1, direction: 'East', color: 'RED', timer_s: 3, vehicle_count: 3, avg_speed_kmh: 42, earliest_eta_s: 3.8 },
  { crossing_id: 1, direction: 'South', color: 'RED', timer_s: 3, vehicle_count: 1, avg_speed_kmh: 50, earliest_eta_s: 4.2 },
  { crossing_id: 1, direction: 'West', color: 'RED', timer_s: 3, vehicle_count: 2, avg_speed_kmh: 44, earliest_eta_s: 4.0 },

  // Crossing 2
  { crossing_id: 2, direction: 'North', color: 'GREEN', timer_s: 4, vehicle_count: 2, avg_speed_kmh: 45, earliest_eta_s: 1.9 },
  { crossing_id: 2, direction: 'East', color: 'RED', timer_s: 3, vehicle_count: 1, avg_speed_kmh: 40, earliest_eta_s: 3.5 },
  { crossing_id: 2, direction: 'South', color: 'RED', timer_s: 3, vehicle_count: 2, avg_speed_kmh: 46, earliest_eta_s: 4.1 },
  { crossing_id: 2, direction: 'West', color: 'RED', timer_s: 3, vehicle_count: 3, avg_speed_kmh: 52, earliest_eta_s: 2.8 },
];

export const INITIAL_STOLEN_VEHICLES: StolenVehicleRecord[] = [
  { plate: 'UP61AB9999', model: 'Hero Splendor Plus (Black)', owner: 'Ramesh Verma', reported_date: '2026-11-02', fir_number: 'FIR-481/VNS' },
  { plate: 'DL08CE4412', model: 'Hyundai Creta (White)', owner: 'Anita Saxena', reported_date: '2026-11-04', fir_number: 'FIR-112/NDLS' },
  { plate: 'UP65XY1100', model: 'Bajaj Pulsar 150 (Red)', owner: 'Mohd. Salim', reported_date: '2026-11-06', fir_number: 'FIR-309/CHND' },
  { plate: 'HR26DK7821', model: 'Maruti Suzuki Swift (Silver)', owner: 'Kuldeep Gill', reported_date: '2026-11-07', fir_number: 'FIR-994/GGM' },
];

export const INITIAL_DRIVER_LICENSES: DriverLicenseRecord[] = [
  { dl_number: 'DL-0420180019234', holder_name: 'Amit Kumar Singh', phone: '+91 98390 12345', valid_till: '2031-08-15', registered_plate: 'UP61AB1234' },
  { dl_number: 'DL-6520190048123', holder_name: 'Pooja Tiwari', phone: '+91 94150 98765', valid_till: '2034-03-22', registered_plate: 'UP65CD4567' },
  { dl_number: 'DL-1420150033411', holder_name: 'Vikramaditya Yadav', phone: '+91 88741 22334', valid_till: '2029-12-01', registered_plate: 'UP61EF7890' },
  { dl_number: 'DL-0120200088112', holder_name: 'Dr. S. K. Mukherjee (Ambulance Lead)', phone: '+91 99351 77441', valid_till: '2035-05-19', registered_plate: 'UP65AM0108' },
];

export const DEFAULT_CROSSING_TIMING: import('../types/traffic').CrossingSignalTimingConfig = {
  green_min_s: 10,
  green_max_s: 60,
  yellow_s: 3,
  red_base_s: 30,
  max_stop_s: 5,
  max_density: 50,
};

export const DEFAULT_CONFIG: SystemConfig = {
  speed_limit_kmh: 60,      // NH-299 speed limit
  boss_pc_connected: true,  // Boss PC Dell 3310 online
  sound_announcements_enabled: false, // Default false until user unmutes / clicks enable sound
  announcement_language: 'HINDI',
  speaker_volume: 80,
  road_area_sqm: 3500,      // Middle corridor segment road area
  crossing_timings: {
    1: { ...DEFAULT_CROSSING_TIMING },
    2: { ...DEFAULT_CROSSING_TIMING },
  },
  max_density_threshold: 50,
  max_wait_time_s: 5,
  yellow_duration_s: 3,
  red_min_duration_s: 30,
};

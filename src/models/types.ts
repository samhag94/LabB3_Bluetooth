/** A 3D vector, used for both accelerometer (g) and gyroscope (rad/s) data. */
export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

/** One raw reading from a sensor. `t` is in seconds on the sensor's own clock. */
export interface RawSample extends Vector3 {
  t: number;
}

/** Which sensor a measurement is made with. */
export type SensorKind = 'internal' | 'polar';

/** One processed point of a recording. */
export interface AngleSample {
  /** Seconds since the recording started. */
  t: number;
  /** Algorithm 1: accelerometer angle with EWMA filter, in degrees. */
  alg1: number;
  /** Algorithm 2: complementary filter of accelerometer + gyroscope, in degrees. */
  alg2: number;
}

/** Summary of a saved recording (without its samples). */
export interface RecordingSummary {
  id: number;
  /** Epoch milliseconds when recording started. */
  startedAt: number;
  sensor: SensorKind;
  deviceName: string | null;
  durationS: number;
  sampleCount: number;
}

export interface Recording extends RecordingSummary {
  samples: AngleSample[];
}

/** A Bluetooth device found during scan. */
export interface FoundDevice {
  id: string;
  name: string;
  rssi: number | null;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

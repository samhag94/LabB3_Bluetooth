import { RawSample, SensorKind } from '../models/types';

/** Receives raw data from a sensor source. */
export interface SensorListener {
  /** Accelerometer in g, including gravity. */
  onAccelerometer(sample: RawSample): void;
  /** Gyroscope in rad/s. */
  onGyroscope(sample: RawSample): void;
  /** Called when the source fails while running (for example the Polar sensor disconnects). */
  onError(message: string): void;
}

/**
 * A source of accelerometer + gyroscope data. The phone and the Polar sensor both implement this,
 * so the processing and the view models do not need to know which one is used.
 */
export interface SensorSource {
  readonly kind: SensorKind;
  start(listener: SensorListener): Promise<void>;
  stop(): Promise<void>;
}

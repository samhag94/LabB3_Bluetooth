import { AngleSample, RawSample, Vector3 } from '../models/types';
import { RAD_TO_DEG, add, angleBetween, cross, dot, norm, normalize, scale } from './vector';

export interface AngleProcessorOptions {
  /** Algorithm 1 EWMA factor. */
  ewmaAlpha: number;
  /** Algorithm 2 complementary filter factor. */
  fusionAlpha: number;
  /** Samples averaged to find the 0 degree reference. */
  calibrationSamples: number;
  /** +1 or -1, see Config.internalGyroSign. */
  gyroSign: number;
}

/**
 * Turns raw accelerometer (g) and gyroscope (rad/s) samples into arm elevation angles.
 *
 * It does not care which sensor the data comes from, so the same class is used
 * for the phone and the Polar sensor.
 *
 * Elevation is the angle between the gravity vector measured now and the gravity
 * vector measured at rest with the arm along the body (calibration). Because it is
 * an angle between two vectors in the sensor's own frame, it works no matter how
 * the phone or sensor is rotated on the arm.
 *
 * Algorithm 1: theta_acc filtered with EWMA:   y(n) = a*x(n) + (1-a)*y(n-1)
 * Algorithm 2: complementary filter:           y(n) = a*theta_acc(n) + (1-a)*(y(n-1) + omega*dt)
 */
export class AngleProcessor {
  private readonly options: AngleProcessorOptions;
  private calibrationSum: Vector3 = { x: 0, y: 0, z: 0 };
  private calibrationCount = 0;
  private reference: Vector3 | null = null;
  private latestGyro: Vector3 = { x: 0, y: 0, z: 0 };
  private rotationAxis: Vector3 | null = null;
  private previousAccTime: number | null = null;
  private startTime: number | null = null;
  private alg1: number | null = null;
  private alg2: number | null = null;

  constructor(options: AngleProcessorOptions) {
    this.options = options;
  }

  /** True while the processor is still collecting the 0 degree reference. */
  get isCalibrating(): boolean {
    return this.reference === null;
  }

  reset(): void {
    this.calibrationSum = { x: 0, y: 0, z: 0 };
    this.calibrationCount = 0;
    this.reference = null;
    this.latestGyro = { x: 0, y: 0, z: 0 };
    this.rotationAxis = null;
    this.previousAccTime = null;
    this.startTime = null;
    this.alg1 = null;
    this.alg2 = null;
  }

  /** Store the newest gyroscope reading (rad/s). It is used at the next accelerometer sample. */
  addGyroscope(sample: RawSample): void {
    this.latestGyro = scale(sample, this.options.gyroSign);
  }

  /**
   * Process one accelerometer reading (g). Returns the new angles, or null while calibrating.
   */
  addAccelerometer(sample: RawSample): AngleSample | null {
    if (this.reference === null) {
      this.collectCalibration(sample);
      return null;
    }
    if (this.startTime === null) this.startTime = sample.t;

    const accAngle = angleBetween(this.reference, sample) * RAD_TO_DEG;
    const dt = this.previousAccTime === null ? 0 : Math.max(0, sample.t - this.previousAccTime);
    this.previousAccTime = sample.t;

    // Algorithm 1: EWMA on the accelerometer angle.
    const a1 = this.options.ewmaAlpha;
    this.alg1 = this.alg1 === null ? accAngle : a1 * accAngle + (1 - a1) * this.alg1;

    // Algorithm 2: complementary filter.
    const a2 = this.options.fusionAlpha;
    if (this.alg2 === null) {
      this.alg2 = accAngle;
    } else {
      const gyroAngle = this.alg2 + this.elevationRate(sample) * RAD_TO_DEG * dt;
      this.alg2 = a2 * accAngle + (1 - a2) * gyroAngle;
    }

    return { t: sample.t - this.startTime, alg1: this.alg1, alg2: this.alg2 };
  }

  private collectCalibration(sample: RawSample): void {
    this.calibrationSum = add(this.calibrationSum, sample);
    this.calibrationCount += 1;
    if (this.calibrationCount >= this.options.calibrationSamples) {
      this.reference = scale(this.calibrationSum, 1 / this.calibrationCount);
    }
  }

  /**
   * Rate of change of the elevation angle (rad/s) from the gyroscope.
   *
   * The gravity vector g seen by the sensor turns with -omega when the sensor turns
   * with omega. The elevation grows when g turns away from the reference, around the axis
   * n = normalize(reference x g). That gives d(theta)/dt = -(omega . n).
   */
  private elevationRate(acc: Vector3): number {
    const reference = this.reference;
    if (reference === null) return 0;
    const axis = cross(normalize(reference), normalize(acc));
    // Near 0 degrees the axis is undefined. Keep the last known axis until the arm has moved ~3 degrees.
    if (norm(axis) > 0.05) {
      const n = normalize(axis);
      this.rotationAxis = this.rotationAxis === null ? n : normalize(add(scale(this.rotationAxis, 0.8), scale(n, 0.2)));
    }
    if (this.rotationAxis === null) return 0;
    return -dot(this.latestGyro, this.rotationAxis);
  }
}

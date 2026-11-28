import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Platform } from 'react-native';
import { Config } from '../config';
import { SensorListener, SensorSource } from './SensorSource';

type Subscription = { remove(): void };

/**
 * Reads the phone's own accelerometer and gyroscope through expo-sensors.
 *
 * expo-sensors passes iOS accelerometer values straight from CoreMotion, where a phone lying
 * face up reads z = -1 g. Android reads z = +1 g. We flip iOS so both platforms follow
 * the Android convention, which keeps the gyroscope sign consistent in AngleProcessor.
 */
export class InternalSensorSource implements SensorSource {
  readonly kind = 'internal' as const;
  private subscriptions: Subscription[] = [];
  private readonly accSign = Platform.OS === 'ios' ? -1 : 1;

  async start(listener: SensorListener): Promise<void> {
    const [accOk, gyroOk] = await Promise.all([Accelerometer.isAvailableAsync(), Gyroscope.isAvailableAsync()]);
    if (!accOk || !gyroOk) {
      throw new Error('This phone does not have both an accelerometer and a gyroscope.');
    }
    Accelerometer.setUpdateInterval(Config.internalUpdateIntervalMs);
    Gyroscope.setUpdateInterval(Config.internalUpdateIntervalMs);

    this.subscriptions.push(
      Gyroscope.addListener((g) => listener.onGyroscope({ x: g.x, y: g.y, z: g.z, t: g.timestamp })),
      Accelerometer.addListener((a) =>
        listener.onAccelerometer({
          x: a.x * this.accSign,
          y: a.y * this.accSign,
          z: a.z * this.accSign,
          t: a.timestamp,
        }),
      ),
    );
  }

  async stop(): Promise<void> {
    this.subscriptions.forEach((s) => s.remove());
    this.subscriptions = [];
  }
}

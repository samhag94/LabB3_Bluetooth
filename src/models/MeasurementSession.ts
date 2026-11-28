import { Config } from '../config';
import { AngleProcessor } from '../processing/AngleProcessor';
import { InternalSensorSource } from '../sensors/InternalSensorSource';
import { PolarSensorSource } from '../sensors/PolarSensorSource';
import { SensorSource } from '../sensors/SensorSource';
import { AngleSample, SensorKind } from './types';

export type SessionPhase = 'idle' | 'starting' | 'calibrating' | 'recording' | 'stopped' | 'failed';

export interface SessionEvents {
  onPhase(phase: SessionPhase): void;
  onError(message: string): void;
}

/**
 * One measurement: connects a sensor source to the angle processor and collects the samples.
 * Knows nothing about React; the measurement view model drives it.
 */
export class MeasurementSession {
  readonly sensor: SensorKind;
  readonly samples: AngleSample[] = [];
  startedAt = 0;
  private phase: SessionPhase = 'idle';
  private readonly source: SensorSource;
  private readonly processor: AngleProcessor;
  private readonly events: SessionEvents;

  constructor(sensor: SensorKind, events: SessionEvents) {
    this.sensor = sensor;
    this.events = events;
    this.source = sensor === 'polar' ? new PolarSensorSource() : new InternalSensorSource();
    this.processor = new AngleProcessor({
      ewmaAlpha: Config.ewmaAlpha,
      fusionAlpha: Config.fusionAlpha,
      calibrationSamples: Config.calibrationSamples,
      gyroSign: sensor === 'polar' ? Config.polarGyroSign : Config.internalGyroSign,
    });
  }

  get currentPhase(): SessionPhase {
    return this.phase;
  }

  get latest(): AngleSample | null {
    return this.samples.length > 0 ? this.samples[this.samples.length - 1] : null;
  }

  async start(): Promise<void> {
    this.setPhase('starting');
    this.processor.reset();
    this.samples.length = 0;
    try {
      await this.source.start({
        onGyroscope: (s) => this.processor.addGyroscope(s),
        onAccelerometer: (s) => {
          const result = this.processor.addAccelerometer(s);
          if (!result) return;
          if (this.phase === 'starting' || this.phase === 'calibrating') {
            this.startedAt = Date.now();
            this.setPhase('recording');
          }
          if (this.phase === 'recording') this.samples.push(result);
        },
        onError: (message) => {
          this.events.onError(message);
          void this.stop();
        },
      });
      if (this.phase === 'starting') this.setPhase('calibrating');
    } catch (e) {
      this.setPhase('failed');
      throw e;
    }
  }

  async stop(): Promise<void> {
    if (this.phase === 'stopped' || this.phase === 'failed' || this.phase === 'idle') return;
    this.setPhase('stopped');
    await this.source.stop();
  }

  private setPhase(phase: SessionPhase): void {
    this.phase = phase;
    this.events.onPhase(phase);
  }
}

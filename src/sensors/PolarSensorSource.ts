import type { Device, Subscription } from 'react-native-ble-plx';
import { Config } from '../config';
import { RawSample } from '../models/types';
import { bleService } from '../ble/BleService';
import { base64ToBytes, bytesToBase64 } from '../utils/base64';
import {
  ALREADY_IN_STATE,
  ControlPointResponse,
  FrameFormat,
  MeasurementType,
  OpCode,
  PMD_CONTROL_POINT,
  PMD_DATA,
  PMD_SERVICE,
  SettingType,
  buildGetSettingsCommand,
  buildStartCommand,
  buildStopCommand,
  chooseSettings,
  errorText,
  parseControlPointResponse,
  parseDataFrame,
  parseSettings,
} from './polar/PmdProtocol';
import { SensorListener, SensorSource } from './SensorSource';

const DEG_TO_RAD = Math.PI / 180;
const RESPONSE_TIMEOUT_MS = 5000;
const STREAMS = [MeasurementType.Acc, MeasurementType.Gyro];

/** Default scale if the sensor does not report a FACTOR: ACC in mG, GYRO 2000 dps / 32768. */
const DEFAULT_FACTOR: Record<MeasurementType, number> = {
  [MeasurementType.Acc]: 1,
  [MeasurementType.Gyro]: 2000 / 32768,
};

/**
 * Streams accelerometer and gyroscope data from a connected Polar sensor (tested target: Verity Sense)
 * using the PMD service. Connection itself is handled by BleService.
 */
export class PolarSensorSource implements SensorSource {
  readonly kind = 'polar' as const;
  private subscriptions: Subscription[] = [];
  private formats = new Map<number, FrameFormat>();
  private pending = new Map<string, (r: ControlPointResponse) => void>();
  private listener: SensorListener | null = null;
  private stopping = false;
  /**
   * ACC and GYRO arrive as separate frames with many samples each. We queue both and hand them
   * to the listener in time order, so every accelerometer sample meets the gyroscope sample
   * measured at the same moment.
   */
  private accQueue: RawSample[] = [];
  private gyroQueue: RawSample[] = [];

  async start(listener: SensorListener): Promise<void> {
    const device = bleService.connectedDevice;
    if (!device) throw new Error('No Polar sensor is connected. Connect one from the home screen.');
    this.listener = listener;
    this.stopping = false;

    this.subscriptions.push(
      device.monitorCharacteristicForService(PMD_SERVICE, PMD_CONTROL_POINT, (error, ch) => {
        if (error) return this.reportError(`Control point error: ${error.message}`);
        if (ch?.value) this.handleControlPoint(base64ToBytes(ch.value));
      }),
      device.monitorCharacteristicForService(PMD_SERVICE, PMD_DATA, (error, ch) => {
        if (error) return this.reportError(`Data stream error: ${error.message}`);
        if (ch?.value) this.handleData(base64ToBytes(ch.value));
      }),
    );
    // Give Android a moment to enable notifications before the first command.
    await new Promise((r) => setTimeout(r, 300));

    try {
      for (const type of STREAMS) await this.startStream(device, type);
    } catch (e) {
      await this.stop();
      throw e;
    }
  }

  async stop(): Promise<void> {
    this.stopping = true;
    const device = bleService.connectedDevice;
    if (device) {
      for (const type of STREAMS) {
        try {
          await this.write(device, buildStopCommand(type));
        } catch {
          // sensor may already be gone
        }
      }
    }
    this.subscriptions.forEach((s) => s.remove());
    this.subscriptions = [];
    this.pending.clear();
    this.formats.clear();
    this.accQueue = [];
    this.gyroQueue = [];
    this.listener = null;
  }

  private async startStream(device: Device, type: MeasurementType): Promise<void> {
    const name = type === MeasurementType.Acc ? 'accelerometer' : 'gyroscope';
    const settingsResponse = await this.command(device, OpCode.GetSettings, type, buildGetSettingsCommand(type));
    if (settingsResponse.errorCode !== 0) {
      throw new Error(`Polar ${name} settings failed: ${errorText(settingsResponse.errorCode)}`);
    }
    const chosen = chooseSettings(parseSettings(settingsResponse.parameters), Config.polarPreferredSampleRate);

    const startResponse = await this.command(device, OpCode.Start, type, buildStartCommand(type, chosen));
    if (startResponse.errorCode !== 0 && startResponse.errorCode !== ALREADY_IN_STATE) {
      throw new Error(`Polar ${name} start failed: ${errorText(startResponse.errorCode)}`);
    }
    const factor = parseSettings(startResponse.parameters)[SettingType.Factor]?.[0];
    this.formats.set(type, {
      resolution: chosen[SettingType.Resolution]?.[0] ?? 16,
      channels: chosen[SettingType.Channels]?.[0] ?? 3,
      sampleRate: chosen[SettingType.SampleRate]?.[0] ?? Config.polarPreferredSampleRate,
      factor: factor && Number.isFinite(factor) && factor > 0 ? factor : DEFAULT_FACTOR[type],
    });
  }

  /** Write a command and wait for its indication on the control point. */
  private command(device: Device, op: OpCode, type: MeasurementType, bytes: number[]): Promise<ControlPointResponse> {
    const key = `${op}-${type}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(key);
        reject(new Error('The Polar sensor did not answer. Make sure it is switched on and close by.'));
      }, RESPONSE_TIMEOUT_MS);
      this.pending.set(key, (response) => {
        clearTimeout(timer);
        resolve(response);
      });
      this.write(device, bytes).catch((e: Error) => {
        clearTimeout(timer);
        this.pending.delete(key);
        reject(new Error(`Could not send command to the Polar sensor: ${e.message}`));
      });
    });
  }

  private async write(device: Device, bytes: number[]): Promise<void> {
    await device.writeCharacteristicWithResponseForService(PMD_SERVICE, PMD_CONTROL_POINT, bytesToBase64(bytes));
  }

  private handleControlPoint(bytes: Uint8Array): void {
    const response = parseControlPointResponse(bytes);
    if (!response) return;
    const key = `${response.opCode}-${response.measurementType}`;
    const resolve = this.pending.get(key);
    if (resolve) {
      this.pending.delete(key);
      resolve(response);
    }
  }

  private handleData(bytes: Uint8Array): void {
    const type = bytes[0];
    const format = this.formats.get(type);
    if (!format || !this.listener) return;
    const { samples } = parseDataFrame(bytes, format);
    for (const s of samples) {
      if (type === MeasurementType.Acc) {
        // mG -> g
        this.accQueue.push({ t: s.t, x: s.x / 1000, y: s.y / 1000, z: s.z / 1000 });
      } else if (type === MeasurementType.Gyro) {
        // deg/s -> rad/s
        this.gyroQueue.push({ t: s.t, x: s.x * DEG_TO_RAD, y: s.y * DEG_TO_RAD, z: s.z * DEG_TO_RAD });
      }
    }
    this.flushInTimeOrder();
  }

  private flushInTimeOrder(): void {
    const listener = this.listener;
    if (!listener) return;
    while (this.accQueue.length > 0 && this.gyroQueue.length > 0) {
      if (this.gyroQueue[0].t <= this.accQueue[0].t) listener.onGyroscope(this.gyroQueue.shift()!);
      else listener.onAccelerometer(this.accQueue.shift()!);
    }
    // Safety valve: if one stream stops, do not let the other queue grow forever.
    if (this.accQueue.length > 500) this.accQueue.splice(0).forEach((a) => listener.onAccelerometer(a));
    if (this.gyroQueue.length > 500) this.gyroQueue.splice(0).forEach((g) => listener.onGyroscope(g));
  }

  private reportError(message: string): void {
    // Removing a monitor makes ble-plx report "cancelled"; that is expected while stopping.
    if (this.stopping) return;
    this.listener?.onError(message);
  }
}

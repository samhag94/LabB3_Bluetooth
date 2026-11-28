import { PermissionsAndroid, Platform } from 'react-native';
import type { BleManager, Device, Subscription } from 'react-native-ble-plx';
import { Config } from '../config';
import { FoundDevice } from '../models/types';
import { appState } from '../state/appState';

/** Thrown when Bluetooth cannot be used. The message is meant for the user. */
export class BleError extends Error {}

/**
 * Owns the single BleManager of the app: permissions, scanning and the connection.
 *
 * react-native-ble-plx is loaded lazily. In Expo Go the native module does not exist, so the
 * rest of the app (internal sensors, history) still works there and Bluetooth shows a clear error.
 */
export class BleService {
  private manager: BleManager | null = null;
  private device: Device | null = null;
  private disconnectSubscription: Subscription | null = null;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;
  /** Called when the sensor disconnects without the user asking for it. */
  onUnexpectedDisconnect: ((name: string) => void) | null = null;

  get connectedDevice(): Device | null {
    return this.device;
  }

  private getManager(): BleManager {
    if (this.manager) return this.manager;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { BleManager: Manager } = require('react-native-ble-plx') as typeof import('react-native-ble-plx');
      this.manager = new Manager();
      return this.manager;
    } catch {
      throw new BleError('Bluetooth is not available in Expo Go. Run the app as a development build (see README).');
    }
  }

  async requestPermissions(): Promise<void> {
    if (Platform.OS !== 'android') return; // iOS asks by itself the first time Bluetooth is used
    const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : parseInt(String(Platform.Version), 10);
    const permissions =
      apiLevel >= 31
        ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
        : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
    const result = await PermissionsAndroid.requestMultiple(permissions);
    const denied = permissions.filter((p) => result[p] !== PermissionsAndroid.RESULTS.GRANTED);
    if (denied.length > 0) throw new BleError('Bluetooth permission was denied. Allow it in the phone settings.');
  }

  private async ensurePoweredOn(): Promise<BleManager> {
    const manager = this.getManager();
    let state = await manager.state();
    if (state === 'Unknown' || state === 'Resetting') {
      await new Promise((r) => setTimeout(r, 500));
      state = await manager.state();
    }
    if (state !== 'PoweredOn') throw new BleError(`Bluetooth is ${state}. Turn Bluetooth on and try again.`);
    return manager;
  }

  /** Scan for Polar devices. `onFound` is called once per new device. */
  async startScan(onFound: (device: FoundDevice) => void, onDone: (error?: string) => void): Promise<void> {
    await this.requestPermissions();
    const manager = await this.ensurePoweredOn();
    const seen = new Set<string>();
    this.stopScan();
    await manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
      if (error) {
        this.stopScan();
        onDone(error.message);
        return;
      }
      const name = device?.name ?? device?.localName ?? '';
      if (!device || !name.startsWith(Config.polarNamePrefix) || seen.has(device.id)) return;
      seen.add(device.id);
      onFound({ id: device.id, name, rssi: device.rssi });
    });
    this.scanTimer = setTimeout(() => {
      this.stopScan();
      onDone();
    }, Config.scanDurationMs);
  }

  stopScan(): void {
    if (this.scanTimer) clearTimeout(this.scanTimer);
    this.scanTimer = null;
    this.manager?.stopDeviceScan();
  }

  async connect(found: FoundDevice): Promise<void> {
    this.stopScan();
    await this.disconnect();
    const manager = await this.ensurePoweredOn();
    appState.set({ connectionStatus: 'connecting', connectedDevice: found });
    try {
      // A larger MTU lets the Polar sensor send whole data frames (Android only, iOS negotiates itself).
      const device = await manager.connectToDevice(found.id, { requestMTU: 232, timeout: 15000 });
      await device.discoverAllServicesAndCharacteristics();
      this.device = device;
      this.disconnectSubscription = device.onDisconnected(() => {
        this.device = null;
        this.disconnectSubscription?.remove();
        this.disconnectSubscription = null;
        appState.set({ connectionStatus: 'disconnected', connectedDevice: null });
        this.onUnexpectedDisconnect?.(found.name);
      });
      appState.set({ connectionStatus: 'connected', connectedDevice: found });
    } catch (e) {
      appState.set({ connectionStatus: 'disconnected', connectedDevice: null });
      throw new BleError(`Could not connect to ${found.name}: ${(e as Error).message}`);
    }
  }

  async disconnect(): Promise<void> {
    const device = this.device;
    this.disconnectSubscription?.remove();
    this.disconnectSubscription = null;
    this.device = null;
    if (device) {
      try {
        await device.cancelConnection();
      } catch {
        // already disconnected
      }
    }
    appState.set({ connectionStatus: 'disconnected', connectedDevice: null });
  }
}

/** The one BleService of the app. */
export const bleService = new BleService();

import { ConnectionStatus, FoundDevice, SensorKind } from '../models/types';
import { Store } from './Store';

export interface AppState {
  /** Which sensor the next measurement uses. */
  selectedSensor: SensorKind;
  connectionStatus: ConnectionStatus;
  connectedDevice: FoundDevice | null;
}

/** App-wide state: chosen sensor and the Polar connection. */
export const appState = new Store<AppState>({
  selectedSensor: 'internal',
  connectionStatus: 'disconnected',
  connectedDevice: null,
});

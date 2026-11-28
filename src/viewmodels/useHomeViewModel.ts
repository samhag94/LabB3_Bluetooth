import { Alert } from 'react-native';
import { bleService } from '../ble/BleService';
import { SensorKind } from '../models/types';
import { appState } from '../state/appState';
import { useStore } from '../state/Store';

export function useHomeViewModel() {
  const state = useStore(appState);
  const polarReady = state.connectionStatus === 'connected';

  return {
    selectedSensor: state.selectedSensor,
    connectionStatus: state.connectionStatus,
    deviceName: state.connectedDevice?.name ?? null,
    canStart: state.selectedSensor === 'internal' || polarReady,
    selectSensor: (sensor: SensorKind) => appState.set({ selectedSensor: sensor }),
    disconnect: async () => {
      try {
        await bleService.disconnect();
      } catch (e) {
        Alert.alert('Disconnect failed', (e as Error).message);
      }
    },
  };
}

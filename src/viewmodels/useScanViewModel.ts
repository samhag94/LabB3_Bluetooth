import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { bleService } from '../ble/BleService';
import { FoundDevice } from '../models/types';
import { appState } from '../state/appState';
import { useStore } from '../state/Store';

export function useScanViewModel(onConnected: () => void) {
  const { connectionStatus } = useStore(appState);
  const [devices, setDevices] = useState<FoundDevice[]>([]);
  const [scanning, setScanning] = useState(false);

  const startScan = useCallback(async () => {
    setDevices([]);
    setScanning(true);
    try {
      await bleService.startScan(
        (device) => setDevices((list) => [...list, device]),
        (error) => {
          setScanning(false);
          if (error) Alert.alert('Scan failed', error);
        },
      );
    } catch (e) {
      setScanning(false);
      Alert.alert('Bluetooth problem', (e as Error).message);
    }
  }, []);

  const connect = useCallback(
    async (device: FoundDevice) => {
      setScanning(false);
      try {
        await bleService.connect(device);
        appState.set({ selectedSensor: 'polar' });
        onConnected();
      } catch (e) {
        Alert.alert('Connection problem', (e as Error).message);
      }
    },
    [onConnected],
  );

  // Start scanning when the screen opens, stop when it closes.
  useEffect(() => {
    void startScan();
    return () => bleService.stopScan();
  }, [startScan]);

  return { devices, scanning, connecting: connectionStatus === 'connecting', startScan, connect };
}

import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { bleService } from './src/ble/BleService';
import { NavigationProvider, useNavigation } from './src/navigation/Navigator';
import { HistoryScreen } from './src/views/screens/HistoryScreen';
import { HomeScreen } from './src/views/screens/HomeScreen';
import { MeasurementScreen } from './src/views/screens/MeasurementScreen';
import { RecordingScreen } from './src/views/screens/RecordingScreen';
import { ScanScreen } from './src/views/screens/ScanScreen';

function CurrentScreen() {
  const { route } = useNavigation();
  switch (route.name) {
    case 'home':
      return <HomeScreen />;
    case 'scan':
      return <ScanScreen />;
    case 'measure':
      return <MeasurementScreen />;
    case 'history':
      return <HistoryScreen />;
    case 'recording':
      return <RecordingScreen id={route.id} />;
  }
}

export default function App() {
  useEffect(() => {
    // Requirement: tell the user when there is a problem with the Polar connection.
    bleService.onUnexpectedDisconnect = (name) =>
      Alert.alert('Polar sensor disconnected', `The connection to ${name} was lost. Connect again from the home screen.`);
    return () => {
      bleService.onUnexpectedDisconnect = null;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationProvider>
        <StatusBar style="dark" />
        <CurrentScreen />
      </NavigationProvider>
    </SafeAreaProvider>
  );
}

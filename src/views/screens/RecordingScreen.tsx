import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useNavigation } from '../../navigation/Navigator';
import { useRecordingViewModel } from '../../viewmodels/useRecordingViewModel';
import { AppButton } from '../components/AppButton';
import { LineChart } from '../components/LineChart';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../theme';

export function RecordingScreen({ id }: { id: number }) {
  const nav = useNavigation();
  const { recording, exportData } = useRecordingViewModel(id);

  return (
    <Screen title={`Measurement #${id}`} onBack={nav.back}>
      {!recording ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <Text style={styles.meta}>
            {recording.sensor === 'polar' ? (recording.deviceName ?? 'Polar') : 'Phone sensors'} ·{' '}
            {new Date(recording.startedAt).toLocaleString()} · {recording.durationS.toFixed(1)} s
          </Text>
          <LineChart samples={recording.samples} />
          <AppButton title="Export CSV" onPress={exportData} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { color: colors.muted, marginBottom: spacing.m },
});

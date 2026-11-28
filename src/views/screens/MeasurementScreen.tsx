import { StyleSheet, Text, View } from 'react-native';
import { Config } from '../../config';
import { useNavigation } from '../../navigation/Navigator';
import { useMeasurementViewModel } from '../../viewmodels/useMeasurementViewModel';
import { AppButton } from '../components/AppButton';
import { LineChart } from '../components/LineChart';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../theme';

const PHASE_TEXT: Record<string, string> = {
  idle: '',
  starting: 'Starting sensor…',
  calibrating: 'Hold the arm still along the body…',
  recording: 'Recording. Raise the arm slowly to 90° and back down.',
  stopped: 'Measurement finished.',
  failed: 'Could not start the sensor.',
};

export function MeasurementScreen() {
  const nav = useNavigation();
  const vm = useMeasurementViewModel();
  const finished = vm.phase === 'stopped' || vm.phase === 'failed';

  return (
    <Screen title={vm.sensor === 'polar' ? 'Measuring: Polar' : 'Measuring: phone'} onBack={nav.back}>
      <Text style={styles.phase}>{PHASE_TEXT[vm.phase]}</Text>

      <View style={styles.values}>
        <Value label="Algorithm 1" value={vm.latest?.alg1} color={colors.alg1} />
        <Value label="Algorithm 2" value={vm.latest?.alg2} color={colors.alg2} />
        <Value label="Time" value={vm.latest?.t} unit="s" color={colors.text} />
      </View>

      <LineChart samples={vm.samples} windowSeconds={vm.isLive ? Config.liveWindowSeconds : undefined} />

      <View style={styles.actions}>
        {!finished ? (
          <AppButton title="Stop" variant="danger" onPress={vm.stop} />
        ) : (
          <>
            <AppButton title="Export CSV" disabled={vm.samples.length === 0} onPress={vm.exportData} />
            <AppButton title="New measurement" variant="secondary" onPress={vm.restart} />
            {vm.savedId !== null ? <Text style={styles.saved}>Saved as measurement #{vm.savedId}</Text> : null}
          </>
        )}
      </View>
    </Screen>
  );
}

function Value({ label, value, unit = '°', color }: { label: string; value?: number; unit?: string; color: string }) {
  return (
    <View style={styles.value}>
      <Text style={styles.valueLabel}>{label}</Text>
      <Text style={[styles.valueNumber, { color }]}>{value === undefined ? '–' : `${value.toFixed(1)}${unit}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  phase: { fontSize: 16, color: colors.text, marginBottom: spacing.m },
  values: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.m },
  value: { flex: 1, alignItems: 'center' },
  valueLabel: { color: colors.muted, fontSize: 12 },
  valueNumber: { fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  actions: { marginTop: spacing.m },
  saved: { color: colors.muted, textAlign: 'center', marginTop: spacing.s },
});

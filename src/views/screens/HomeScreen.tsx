import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SensorKind } from '../../models/types';
import { useNavigation } from '../../navigation/Navigator';
import { useHomeViewModel } from '../../viewmodels/useHomeViewModel';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../theme';

export function HomeScreen() {
  const nav = useNavigation();
  const vm = useHomeViewModel();

  const option = (kind: SensorKind, label: string, detail: string) => {
    const selected = vm.selectedSensor === kind;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => vm.selectSensor(kind)}
        style={[styles.option, selected && styles.optionSelected]}
      >
        <Text style={styles.optionTitle}>{selected ? '◉' : '○'}  {label}</Text>
        <Text style={styles.optionDetail}>{detail}</Text>
      </Pressable>
    );
  };

  const polarDetail =
    vm.connectionStatus === 'connected'
      ? `Connected to ${vm.deviceName}`
      : vm.connectionStatus === 'connecting'
        ? 'Connecting…'
        : 'Not connected';

  return (
    <Screen title="Arm elevation">
      <Text style={styles.section}>1. Choose sensor</Text>
      {option('internal', 'Phone sensors', 'Accelerometer and gyroscope in this phone')}
      {option('polar', 'Polar sensor', polarDetail)}

      <View style={styles.row}>
        {vm.connectionStatus === 'connected' ? (
          <AppButton title="Disconnect Polar" variant="secondary" onPress={vm.disconnect} />
        ) : (
          <AppButton title="Scan for Polar sensor" variant="secondary" onPress={() => nav.push({ name: 'scan' })} />
        )}
      </View>

      <Text style={styles.section}>2. Measure</Text>
      <Text style={styles.hint}>
        Strap the {vm.selectedSensor === 'polar' ? 'Polar sensor' : 'phone'} to the upper arm. Let the arm hang along the
        body and hold still when you press start, so the app can find 0°.
      </Text>
      <AppButton title="Start measurement" disabled={!vm.canStart} onPress={() => nav.push({ name: 'measure' })} />
      {!vm.canStart ? <Text style={styles.hint}>Connect a Polar sensor first, or choose phone sensors.</Text> : null}

      <Text style={styles.section}>3. Earlier results</Text>
      <AppButton title="Saved measurements" variant="secondary" onPress={() => nav.push({ name: 'history' })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.l, marginBottom: spacing.s },
  option: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: spacing.m, marginBottom: spacing.s },
  optionSelected: { borderColor: colors.primary, borderWidth: 2 },
  optionTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  optionDetail: { color: colors.muted, marginTop: 2, marginLeft: 26 },
  row: { marginTop: spacing.xs },
  hint: { color: colors.muted, marginBottom: spacing.s },
});

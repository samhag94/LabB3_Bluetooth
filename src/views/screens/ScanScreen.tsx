import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '../../navigation/Navigator';
import { useScanViewModel } from '../../viewmodels/useScanViewModel';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../theme';

export function ScanScreen() {
  const nav = useNavigation();
  const vm = useScanViewModel(nav.back);

  return (
    <Screen title="Polar sensors" onBack={nav.back}>
      <View style={styles.status}>
        {vm.scanning || vm.connecting ? <ActivityIndicator color={colors.primary} /> : null}
        <Text style={styles.statusText}>
          {vm.connecting ? 'Connecting…' : vm.scanning ? 'Scanning for Polar devices…' : 'Scan finished'}
        </Text>
      </View>

      {vm.devices.length === 0 && !vm.scanning ? (
        <Text style={styles.empty}>No Polar devices found. Make sure the sensor is on (press its button) and close by.</Text>
      ) : null}

      {vm.devices.map((d) => (
        <Pressable
          key={d.id}
          accessibilityRole="button"
          disabled={vm.connecting}
          onPress={() => vm.connect(d)}
          style={({ pressed }) => [styles.device, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.name}>{d.name}</Text>
          <Text style={styles.detail}>{d.rssi !== null ? `Signal ${d.rssi} dBm` : d.id}</Text>
        </Pressable>
      ))}

      <AppButton title="Scan again" variant="secondary" disabled={vm.scanning || vm.connecting} onPress={vm.startScan} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.s, marginBottom: spacing.m },
  statusText: { color: colors.muted },
  empty: { color: colors.muted, marginBottom: spacing.m },
  device: { backgroundColor: colors.surface, padding: spacing.m, borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.s },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  detail: { color: colors.muted, marginTop: 2 },
});

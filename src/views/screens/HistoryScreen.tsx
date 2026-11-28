import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '../../navigation/Navigator';
import { useHistoryViewModel } from '../../viewmodels/useHistoryViewModel';
import { Screen } from '../components/Screen';
import { colors, spacing } from '../theme';

export function HistoryScreen() {
  const nav = useNavigation();
  const vm = useHistoryViewModel();

  return (
    <Screen title="Saved measurements" onBack={nav.back}>
      {vm.loading ? <ActivityIndicator color={colors.primary} /> : null}
      {!vm.loading && vm.recordings.length === 0 ? <Text style={styles.empty}>No measurements yet.</Text> : null}
      {vm.recordings.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          onPress={() => nav.push({ name: 'recording', id: r.id })}
          onLongPress={() => vm.remove(r.id)}
          style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              #{r.id} · {r.sensor === 'polar' ? (r.deviceName ?? 'Polar') : 'Phone'}
            </Text>
            <Text style={styles.detail}>
              {new Date(r.startedAt).toLocaleString()} · {r.durationS.toFixed(1)} s · {r.sampleCount} samples
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
      {vm.recordings.length > 0 ? <Text style={styles.empty}>Long-press a measurement to delete it.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, marginTop: spacing.s },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: spacing.m, borderRadius: 10, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.s },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  detail: { color: colors.muted, marginTop: 2 },
  chevron: { fontSize: 24, color: colors.muted },
});

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../theme';

interface Props {
  title: string;
  onBack?: () => void;
  scroll?: boolean;
  children: React.ReactNode;
}

/** Common screen frame: safe area, title bar with optional back button. */
export function Screen({ title, onBack, scroll = true, children }: Props) {
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        {onBack ? (
          <Pressable accessibilityRole="button" onPress={onBack} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
        ) : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      <Body style={styles.body} contentContainerStyle={scroll ? styles.content : undefined}>
        {children}
      </Body>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.m, paddingVertical: spacing.s, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  back: { color: colors.primary, fontSize: 16, marginBottom: spacing.xs },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  body: { flex: 1 },
  content: { padding: spacing.m },
});

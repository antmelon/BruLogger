import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../lib/theme';

/**
 * A label and its value on one line, read together by screen readers. `spoken` is the value in
 * words when the shown one is abbreviated ("94 °C").
 */
export default function InfoRow({ label, value, spoken }: { label: string; value: string | number; spoken?: string }) {
  return (
    <View style={styles.row} accessible aria-label={`${label}: ${spoken ?? value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.background },
  label: { fontSize: 14, color: colors.textMedium },
  value: { flexShrink: 1, fontSize: 14, color: colors.textDark, fontWeight: '600', textAlign: 'right' },
});

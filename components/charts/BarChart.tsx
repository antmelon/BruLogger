import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/theme';

/** Horizontal bars of brew counts (by method, by roast level), longest first as given. */
export default function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={styles.chart}>
      {data.map((d) => (
        <View
          key={d.label}
          style={styles.row}
          accessible
          aria-label={`${d.label}: ${d.value} ${d.value === 1 ? 'brew' : 'brews'}`}
        >
          <Text style={styles.label} numberOfLines={1}>{d.label}</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { flex: d.value / max }]} />
            <View style={{ flex: 1 - d.value / max }} />
          </View>
          <Text style={styles.count}>{d.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { width: 96, fontSize: 13, color: colors.textMuted },
  track: { flex: 1, height: 18, flexDirection: 'row', backgroundColor: colors.background, borderRadius: 6, overflow: 'hidden' },
  fill: { backgroundColor: colors.primary, borderRadius: 6 },
  count: { minWidth: 22, fontSize: 13, fontWeight: '700', color: colors.textDark, textAlign: 'right' },
});

import { View, Text, StyleSheet } from 'react-native';
import { FlavorProfile } from '../../types';
import { colors } from '../../lib/theme';

/** Each flavor profile axis as a bar out of 5, with its score (the radar's numbers, spelled out). */
export default function FlavorBars({ profile }: { profile: FlavorProfile }) {
  return (
    <View style={styles.bars}>
      {(Object.entries(profile) as [keyof FlavorProfile, number][]).map(([axis, score]) => (
        <View key={axis} style={styles.row} accessible aria-label={`${axis}: ${score.toFixed(1)} out of 5`}>
          <Text style={styles.label}>{axis.charAt(0).toUpperCase() + axis.slice(1)}</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { flex: score / 5 }]} />
            <View style={{ flex: 1 - score / 5 }} />
          </View>
          <Text style={styles.score}>{score.toFixed(1)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { gap: 8, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { width: 88, fontSize: 13, color: colors.textMuted },
  track: { flex: 1, height: 8, flexDirection: 'row', backgroundColor: colors.background, borderRadius: 4, overflow: 'hidden' },
  fill: { backgroundColor: colors.accent, borderRadius: 4 },
  score: { width: 28, fontSize: 13, fontWeight: '700', color: colors.textDark, textAlign: 'right' },
});

import { View, Text, StyleSheet } from 'react-native';
import { colors, shadows } from '../lib/theme';

interface SummaryTileProps {
  value: string;
  label: string;
  /** What a screen reader says for the whole tile */
  spoken: string;
  /** Smaller text for a word value ("Pour Over") rather than a number; shrinks to fit two lines */
  wordy?: boolean;
}

/** A big number over a small label, in a row of tiles at the top of Analytics or a coffee. */
export default function SummaryTile({ value, label, spoken, wordy }: SummaryTileProps) {
  return (
    <View style={styles.tile} accessible aria-label={spoken}>
      {wordy ? (
        <Text style={styles.wordValue} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{value}</Text>
      ) : (
        <Text style={styles.value}>{value}</Text>
      )}
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    ...shadows.card,
  },
  value: { fontSize: 22, fontWeight: '800', color: colors.textDark, marginBottom: 4 },
  wordValue: { fontSize: 16, fontWeight: '800', color: colors.textDark, marginBottom: 4, textAlign: 'center' },
  label: { fontSize: 11, color: colors.textMedium, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4, textAlign: 'center' },
});

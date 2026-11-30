import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { BREW_METHODS, ROAST_LEVELS } from '../../types';
import { activeFilterCount, BrewFilters, SORT_OPTIONS } from '../../lib/brewList';
import { colors, shadows } from '../../lib/theme';

/** One choice in a filter group. */
function FilterPill({
  label, spokenLabel, active, onPress,
}: { label: string; spokenLabel?: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.pill, active && styles.pillActive]}
      onPress={onPress}
      activeOpacity={0.7}
      role="radio"
      aria-checked={active}
      aria-label={spokenLabel ?? label}
      hitSlop={{ top: 8, bottom: 8 }}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

interface FilterPanelProps {
  filters: BrewFilters;
  onChange: (patch: Partial<BrewFilters>) => void;
  onClear: () => void;
}

/**
 * Sort, method, roast and minimum rating for My Brews. Tapping the chosen method, roast or rating
 * again clears it; a sort is always chosen.
 */
export default function FilterPanel({ filters, onChange, onClear }: FilterPanelProps) {
  const { method, roast, minRating, sortBy } = filters;
  return (
    <View style={styles.panel}>
      <View style={styles.section}>
        <Text style={styles.label} aria-hidden>Sort By</Text>
        <View style={styles.pillRow} role="radiogroup" aria-label="Sort by">
          {SORT_OPTIONS.map(([sort, label]) => (
            <FilterPill key={sort} label={label} active={sortBy === sort} onPress={() => onChange({ sortBy: sort })} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label} aria-hidden>Brew Method</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow} role="radiogroup" aria-label="Brew method">
          {BREW_METHODS.map((m) => (
            <FilterPill key={m} label={m} active={method === m} onPress={() => onChange({ method: method === m ? null : m })} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <Text style={styles.label} aria-hidden>Roast Level</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow} role="radiogroup" aria-label="Roast level">
          {ROAST_LEVELS.map((r) => (
            <FilterPill key={r} label={r} active={roast === r} onPress={() => onChange({ roast: roast === r ? null : r })} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <Text style={styles.label} aria-hidden>Minimum Rating</Text>
        <View style={styles.pillRow} role="radiogroup" aria-label="Minimum rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <FilterPill
              key={n}
              label={'★'.repeat(n)}
              spokenLabel={n === 1 ? '1 star and up' : `${n} stars and up`}
              active={minRating === n}
              onPress={() => onChange({ minRating: minRating === n ? null : n })}
            />
          ))}
        </View>
      </View>

      {activeFilterCount(filters) > 0 && (
        <TouchableOpacity onPress={onClear} style={styles.clear} role="button">
          <Text style={styles.clearText}>Clear all filters</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    ...shadows.card,
  },
  section: { marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 },
  pillRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pill: {
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 13, color: colors.textMedium, fontWeight: '500' },
  pillTextActive: { color: colors.surface, fontWeight: '700' },
  clear: { alignSelf: 'flex-end', paddingTop: 4 },
  clearText: { fontSize: 13, color: colors.error, fontWeight: '600' },
});

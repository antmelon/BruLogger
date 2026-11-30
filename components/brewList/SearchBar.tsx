import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { colors } from '../../lib/theme';
import { SearchIcon } from '../icons';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  /** How many filters are on (lib/brewList.ts activeFilterCount) */
  filterCount: number;
  filtersOpen: boolean;
  onToggleFilters: () => void;
}

/** My Brews' search box, and the button that opens the filter panel. */
export default function SearchBar({ query, onQueryChange, filterCount, filtersOpen, onToggleFilters }: SearchBarProps) {
  const filtersOn = filterCount > 0;
  return (
    <View style={styles.row}>
      <View style={styles.searchBox}>
        <SearchIcon size={16} color={colors.textLight} />
        <TextInput
          aria-label="Search brews"
          style={styles.input}
          value={query}
          onChangeText={onQueryChange}
          placeholder="Search brews..."
          placeholderTextColor={colors.textLight}
          clearButtonMode="while-editing"
        />
        {query.length > 0 && (
          <TouchableOpacity
            onPress={() => onQueryChange('')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            role="button"
            aria-label="Clear search"
          >
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity
        style={[styles.filterToggle, filtersOn && styles.filterToggleActive]}
        onPress={onToggleFilters}
        activeOpacity={0.7}
        role="button"
        aria-expanded={filtersOpen}
        aria-label={filtersOn ? `Filters, ${filterCount} on` : 'Filters'}
      >
        <Text style={[styles.filterToggleText, filtersOn && styles.filterToggleTextActive]}>
          {filtersOn ? `Filters (${filterCount})` : 'Filter'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    shadowColor: colors.shadow,
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  input: { flex: 1, fontSize: 15, color: colors.textDark },
  clearText: { fontSize: 13, color: colors.textLight },
  filterToggle: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filterToggleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterToggleText: { fontSize: 14, fontWeight: '600', color: colors.textMedium },
  filterToggleTextActive: { color: colors.surface },
});

import { useState, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, shadows } from '../../../lib/theme';
import { NO_BREWS, useBrews } from '../../../lib/brewQueries';
import { activeFilterCount, BrewFilters, clearFilters, DEFAULT_FILTERS, filterBrews } from '../../../lib/brewList';
import { CoffeeIcon, SearchIcon } from '../../../components/icons';
import BrewCard from '../../../components/BrewCard';
import StartTimerButton from '../../../components/StartTimerButton';
import { LoadingScreen } from '../../../components/ScreenStates';
import SearchBar from '../../../components/brewList/SearchBar';
import FilterPanel from '../../../components/brewList/FilterPanel';

export default function BrewsScreen() {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useBrews();
  const brews = data ?? NO_BREWS;
  const loadError = isError && !data ? 'Failed to load brews. Pull down to retry.' : null;
  const refreshFailed = isError && !!data; // showing cached brews, but the latest fetch failed
  const [refreshing, setRefreshing] = useState(false);

  const [filters, setFilters] = useState<BrewFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  function updateFilters(patch: Partial<BrewFilters>) {
    setFilters((f) => ({ ...f, ...patch }));
  }

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  const filtered = useMemo(() => filterBrews(brews, filters), [brews, filters]);
  const filterCount = activeFilterCount(filters);

  if (isPending) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.container}>
      <SearchBar
        query={filters.query}
        onQueryChange={(query) => updateFilters({ query })}
        filterCount={filterCount}
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
      />

      {refreshFailed && (
        <TouchableOpacity style={styles.refreshError} onPress={refresh} activeOpacity={0.7} role="button">
          <Text style={styles.refreshErrorText}>Couldn&apos;t refresh your brews. Tap to retry.</Text>
        </TouchableOpacity>
      )}

      {showFilters && (
        <FilterPanel filters={filters} onChange={updateFilters} onClear={() => setFilters(clearFilters)} />
      )}

      <FlatList
        data={filtered}
        keyExtractor={(b) => b.id}
        contentContainerStyle={styles.list}
        removeClippedSubviews
        initialNumToRender={10}
        maxToRenderPerBatch={20}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              {loadError ? null : brews.length === 0
                ? <CoffeeIcon size={48} color={colors.iconFaint} strokeWidth={1.25} />
                : <SearchIcon size={48} color={colors.iconFaint} strokeWidth={1.25} />}
            </View>
            <Text style={styles.emptyTitle}>
              {loadError ? 'Could not load brews' : brews.length === 0 ? 'No brews yet' : 'No results'}
            </Text>
            <Text style={styles.emptyText}>
              {loadError ?? (brews.length === 0
                ? 'Tap the button below to log your first brew.'
                : 'Try adjusting your search or filters.')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <BrewCard brew={item} onPress={() => router.push(`/brew/${item.id}`)} />
        )}
      />

      <View style={styles.fabRow}>
        <StartTimerButton spoken="Start the brew timer" style={styles.timerFab} />
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push('/brew/new')}
          activeOpacity={0.85}
          role="button"
          aria-label="Log a brew"
        >
          <Text style={styles.fabText}>+ Log Brew</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  refreshError: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: colors.surface,
  },
  refreshErrorText: { fontSize: 13, color: colors.error, textAlign: 'center' },

  list: { padding: 16, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 8 },
  emptyText: { fontSize: 14, color: colors.textMedium, textAlign: 'center' },
  // Start Timer and + Log Brew, floating over the list
  fabRow: { position: 'absolute', bottom: 24, right: 24, left: 24, flexDirection: 'row', gap: 12 },
  timerFab: { borderRadius: 14, paddingVertical: 16, ...shadows.button },
  fab: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadows.button,
  },
  fabText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
});

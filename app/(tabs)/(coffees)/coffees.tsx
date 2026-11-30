import { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Coffee } from '../../../types';
import { NO_BREWS, NO_COFFEES, useBrews, useCoffees } from '../../../lib/brewQueries';
import { groupCoffees } from '../../../lib/coffeeStats';
import { colors, shadows } from '../../../lib/theme';
import { BagIcon } from '../../../components/icons';
import CoffeeCard from '../../../components/CoffeeCard';
import { LoadingScreen } from '../../../components/ScreenStates';

export default function CoffeesScreen() {
  const router = useRouter();
  const coffeesQuery = useCoffees();
  const brewsQuery = useBrews();
  const coffees = coffeesQuery.data ?? NO_COFFEES;
  const brews = brewsQuery.data ?? NO_BREWS;
  const { open, finished } = useMemo(() => groupCoffees(coffees, brews), [coffees, brews]);
  const [showFinished, setShowFinished] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await Promise.all([coffeesQuery.refetch(), brewsQuery.refetch()]);
    setRefreshing(false);
  }

  if (coffeesQuery.isPending) {
    return <LoadingScreen />;
  }

  const loadError = coffeesQuery.isError && !coffeesQuery.data;
  const openCoffee = (c: Coffee) => router.push(`/coffee/${c.id}`);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {coffees.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              {loadError ? null : <BagIcon size={48} color={colors.iconFaint} strokeWidth={1.25} />}
            </View>
            <Text style={styles.emptyTitle}>{loadError ? 'Could not load coffees' : 'No coffees yet'}</Text>
            <Text style={styles.emptyText}>
              {loadError
                ? 'Pull down to retry.'
                : 'Add the bag you’re brewing now. Coffees you log brews of show up here too.'}
            </Text>
          </View>
        ) : (
          <>
            {open.length > 0 ? (
              <Text style={styles.sectionTitle} role="heading">In Use</Text>
            ) : null}
            {open.map((c) => <CoffeeCard key={c.id} coffee={c} brews={brews} onPress={() => openCoffee(c)} />)}

            {finished.length > 0 ? (
              <TouchableOpacity
                style={styles.finishedToggle}
                onPress={() => setShowFinished((v) => !v)}
                activeOpacity={0.7}
                role="button"
                aria-expanded={showFinished}
              >
                <Text style={styles.finishedToggleText}>
                  {showFinished ? 'Hide' : 'Show'} finished coffees ({finished.length})
                </Text>
              </TouchableOpacity>
            ) : null}
            {showFinished
              ? finished.map((c) => <CoffeeCard key={c.id} coffee={c} brews={brews} onPress={() => openCoffee(c)} />)
              : null}
          </>
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/coffee/new')}
        activeOpacity={0.85}
        role="button"
        aria-label="Add a coffee"
      >
        <Text style={styles.fabText}>+ Add Coffee</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 100 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  finishedToggle: { paddingVertical: 12, alignSelf: 'center' },
  finishedToggleText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 16 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 8 },
  emptyText: { fontSize: 14, color: colors.textMedium, textAlign: 'center' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    left: 24,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadows.button,
  },
  fabText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
});

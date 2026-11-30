import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Brew, Coffee } from '../types';
import { coffeeStats, daysAgo, daysSinceRoast } from '../lib/coffeeStats';
import { coffeeCardLabel } from '../lib/a11y';
import { colors, shadows } from '../lib/theme';

/** A coffee in the Coffees list: name, roaster, roast and origin, and a line of facts. */
export default function CoffeeCard({ coffee, brews, onPress }: { coffee: Coffee; brews: Brew[]; onPress: () => void }) {
  const stats = coffeeStats(coffee, brews);
  const days = daysSinceRoast(coffee.roast_date);
  const finishedOn = coffee.finished_at
    ? new Date(coffee.finished_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : null;
  const facts = [
    days !== null && `Roasted ${daysAgo(days)}`,
    stats.brewCount ? `${stats.brewCount} ${stats.brewCount === 1 ? 'brew' : 'brews'}` : 'No brews yet',
    stats.avgRating && `★ ${stats.avgRating.toFixed(1)}`,
    finishedOn ? `Finished ${finishedOn}` : stats.gramsLeft !== null && `${Math.round(stats.gramsLeft)} g left`,
  ].filter(Boolean).join(' · ');

  return (
    <TouchableOpacity
      style={[styles.card, coffee.finished_at && styles.cardFinished]}
      onPress={onPress}
      activeOpacity={0.8}
      role="button"
      aria-label={coffeeCardLabel(coffee, stats, days)}
    >
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text style={styles.coffeeName}>{coffee.name}</Text>
          {coffee.roaster ? <Text style={styles.roaster}>{coffee.roaster}</Text> : null}
        </View>
        {!coffee.finished_at && stats.runningLow ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Running low</Text>
          </View>
        ) : null}
      </View>
      {coffee.roast_level || coffee.origin ? (
        <View style={styles.tags}>
          {[coffee.roast_level, coffee.origin].filter(Boolean).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <Text style={styles.facts}>{facts}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  cardFinished: { backgroundColor: colors.surfaceWarm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  titles: { flex: 1 },
  coffeeName: { fontSize: 16, fontWeight: '700', color: colors.textDark },
  roaster: { fontSize: 13, color: colors.textMedium, marginTop: 2 },
  badge: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 12, color: colors.surface, fontWeight: '700' },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 8 },
  tag: { backgroundColor: colors.background, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  facts: { fontSize: 13, color: colors.textMedium },
});

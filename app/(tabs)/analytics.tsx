import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { NO_BREWS, useBrews } from '../../lib/brewQueries';
import { analyticsSummary } from '../../lib/analytics';
import { colors, shadows } from '../../lib/theme';
import { LoadingScreen } from '../../components/ScreenStates';
import SummaryTile from '../../components/SummaryTile';
import BarChart from '../../components/charts/BarChart';
import FlavorBars from '../../components/charts/FlavorBars';
import RadarChart from '../../components/charts/RadarChart';
import RatingTrendChart from '../../components/charts/RatingTrendChart';

export default function AnalyticsScreen() {
  const { data: brews = NO_BREWS, isPending, isError } = useBrews();
  const { width } = useWindowDimensions();
  const chartWidth = width - 32 - 40; // screen - horizontal padding - section padding
  const summary = useMemo(() => analyticsSummary(brews), [brews]);
  const { avgRating, topMethod, flavorProfile, scoredCount } = summary;

  if (isPending) {
    return <LoadingScreen />;
  }

  if (isError && brews === NO_BREWS) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Something went wrong</Text>
        <Text style={styles.emptyText}>Failed to load analytics.</Text>
      </View>
    );
  }

  if (brews.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>No brews yet</Text>
        <Text style={styles.emptyText}>Start logging brews to see your analytics.</Text>
      </View>
    );
  }

  return (
    // Focusable so keyboard users can scroll it: nothing on this screen is a control to tab to
    <ScrollView style={styles.container} contentContainerStyle={styles.content} focusable aria-label="Analytics">
      <View style={styles.tilesRow}>
        <SummaryTile value={String(brews.length)} label="Total Brews" spoken={`Total brews: ${brews.length}`} />
        <SummaryTile
          value={avgRating ? avgRating.toFixed(1) : '—'}
          label="Avg Rating"
          spoken={`Average rating: ${avgRating ? avgRating.toFixed(1) : 'none yet'}`}
        />
        <SummaryTile
          value={topMethod ?? '—'}
          label="Fav Method"
          spoken={`Favorite method: ${topMethod ?? 'none yet'}`}
          wordy
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} role="heading">Rating Over Time</Text>
        <RatingTrendChart points={summary.ratingTrend} width={chartWidth} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle} role="heading">Brews by Method</Text>
        <BarChart data={summary.byMethod} />
      </View>

      {summary.byRoast.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} role="heading">Brews by Roast Level</Text>
          <BarChart data={summary.byRoast} />
        </View>
      )}

      {flavorProfile && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} role="heading">Average Flavor Profile</Text>
          <Text style={styles.sectionSubtitle}>
            Averaged across {scoredCount} scored {scoredCount === 1 ? 'brew' : 'brews'}
          </Text>
          <View style={styles.radarWrapper}>
            <RadarChart profile={flavorProfile} size={Math.min(chartWidth, 280)} />
          </View>
          <FlavorBars profile={flavorProfile} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 48, gap: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 8 },
  emptyText: { fontSize: 14, color: colors.textMedium, textAlign: 'center' },

  tilesRow: { flexDirection: 'row', gap: 10 },

  section: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    ...shadows.card,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  sectionSubtitle: { fontSize: 12, color: colors.textLight, marginBottom: 14 },
  radarWrapper: { alignItems: 'center', paddingVertical: 8 },
});

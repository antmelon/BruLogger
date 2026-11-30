import { View, Text, StyleSheet, Platform } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText } from 'react-native-svg';
import { colors } from '../../lib/theme';
import { RatedBrew } from '../../lib/analytics';
import { ratingTrendLabel } from '../../lib/a11y';

const HEIGHT = 120;
const PAD = { top: 12, bottom: 24, left: 20, right: 12 };
const GRID_RATINGS = [1, 3, 5];
const FONT = 'system-ui, -apple-system, sans-serif';

/** Ratings over time as a line, from lib/analytics.ts's ratingTrend (oldest first). */
export default function RatingTrendChart({ points, width }: { points: RatedBrew[]; width: number }) {
  if (points.length < 2) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Log at least 2 rated brews to see your trend.</Text>
      </View>
    );
  }

  const chartW = width - PAD.left - PAD.right;
  const chartH = HEIGHT - PAD.top - PAD.bottom;
  const yFor = (rating: number) => PAD.top + (1 - (rating - 1) / 4) * chartH;
  const dots = points.map((p, i) => ({
    x: PAD.left + (i / (points.length - 1)) * chartW,
    y: yFor(p.rating),
  }));
  const linePath = dots.map((d, i) => `${i === 0 ? 'M' : 'L'}${d.x.toFixed(1)},${d.y.toFixed(1)}`).join(' ');
  const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <View accessible role="img" aria-label={ratingTrendLabel(points.map((p) => p.rating))}>
      <Svg width={width} height={HEIGHT} aria-hidden>
        {GRID_RATINGS.map((r) => (
          <Line key={r} x1={PAD.left} y1={yFor(r)} x2={width - PAD.right} y2={yFor(r)} stroke={colors.border} strokeWidth={1} />
        ))}
        {GRID_RATINGS.map((r) => (
          <SvgText
            key={r}
            x={PAD.left - 4}
            y={yFor(r) + 4}
            fontSize={10}
            fontFamily={Platform.select({ web: FONT, default: undefined })}
            fill={colors.textLight}
            textAnchor="end"
          >
            {r}
          </SvgText>
        ))}
        <Path d={linePath} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" />
        {dots.map((d, i) => (
          <Circle key={i} cx={d.x} cy={d.y} r={4} fill={colors.primary} />
        ))}
        {/* The first and last dates */}
        <SvgText x={PAD.left} y={HEIGHT - 2} fontSize={10} fontFamily={FONT} fill={colors.textLight} textAnchor="start">
          {shortDate(points[0].createdAt)}
        </SvgText>
        <SvgText x={width - PAD.right} y={HEIGHT - 2} fontSize={10} fontFamily={FONT} fill={colors.textLight} textAnchor="end">
          {shortDate(points[points.length - 1].createdAt)}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, color: colors.textLight, textAlign: 'center' },
});

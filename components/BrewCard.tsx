import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Brew } from '../types';
import { colors, shadows } from '../lib/theme';
import { usePhotoUrl } from '../lib/brewQueries';
import { brewCardLabel } from '../lib/a11y';
import StarRating from './StarRating';
import { CoffeeIcon } from './icons';

/**
 * The brew's photo, or a cup where a brew has none, so every card's text lines up. Decorative:
 * the card's label already describes the brew. The full photo is loaded and shrunk to fit
 * (the free Supabase plan can't resize images), through the same signed link the detail screen
 * uses.
 */
function BrewThumbnail({ path }: { path: string | null }) {
  const { data: url } = usePhotoUrl(path);
  return (
    <View style={styles.thumbnail} aria-hidden>
      {url ? (
        <Image source={{ uri: url }} style={styles.thumbnailImage} resizeMode="cover" />
      ) : path ? null : (
        <CoffeeIcon size={28} color={colors.accent} strokeWidth={1.5} />
      )}
    </View>
  );
}

/** A brew in the My Brews list: photo, coffee, date, method, roast, notes and rating. */
export default function BrewCard({ brew, onPress }: { brew: Brew; onPress: () => void }) {
  const date = new Date(brew.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.8}
      role="button"
      aria-label={brewCardLabel(brew, date)}
    >
      <BrewThumbnail path={brew.photo_path} />
      <View style={styles.body}>
        <View style={styles.header}>
          <View style={styles.titles}>
            <Text style={styles.coffeeName}>{brew.coffee.name}</Text>
            {brew.coffee.roaster ? <Text style={styles.roaster}>{brew.coffee.roaster}</Text> : null}
          </View>
          <Text style={styles.date}>{date}</Text>
        </View>

        <View style={styles.tags}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{brew.brew_method}</Text>
          </View>
          {brew.coffee.roast_level ? (
            <View style={styles.tag}>
              <Text style={styles.tagText}>{brew.coffee.roast_level}</Text>
            </View>
          ) : null}
        </View>

        {brew.flavor_notes ? (
          <Text style={styles.flavorNotes} numberOfLines={2}>{brew.flavor_notes}</Text>
        ) : null}

        {brew.rating ? (
          <View style={styles.rating}>
            <StarRating value={brew.rating} readonly size={16} />
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    gap: 14,
    ...shadows.card,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: colors.surfaceIcon,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbnailImage: { width: '100%', height: '100%' },
  body: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  titles: { flex: 1 },
  coffeeName: { fontSize: 16, fontWeight: '700', color: colors.textDark },
  roaster: { fontSize: 13, color: colors.textMedium, marginTop: 2 },
  date: { fontSize: 12, color: colors.textLight, marginLeft: 8 },
  tags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 6 },
  tag: { backgroundColor: colors.background, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  flavorNotes: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic', marginTop: 4 },
  rating: { marginTop: 8 },
});

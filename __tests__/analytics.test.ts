import { analyticsSummary, avgFlavorProfile, brewStats, countBy, ratingTrend } from '../lib/analytics';
import { Brew, FlavorProfile } from '../types';
import { BASE_BREW, BASE_COFFEE } from './fixtures';

describe('countBy', () => {
  it('counts items and sorts by frequency descending', () => {
    const result = countBy(['Pour Over', 'Espresso', 'Pour Over', 'French Press', 'Pour Over']);
    expect(result).toEqual([
      { label: 'Pour Over', value: 3 },
      { label: 'Espresso', value: 1 },
      { label: 'French Press', value: 1 },
    ]);
  });

  it('returns empty array for empty input', () => {
    expect(countBy([])).toEqual([]);
  });

  it('handles a single item', () => {
    expect(countBy(['Espresso'])).toEqual([{ label: 'Espresso', value: 1 }]);
  });

  it('counts each unique value correctly', () => {
    const result = countBy(['a', 'b', 'a', 'c', 'b', 'a']);
    expect(result[0]).toEqual({ label: 'a', value: 3 });
    expect(result[1]).toEqual({ label: 'b', value: 2 });
    expect(result[2]).toEqual({ label: 'c', value: 1 });
  });
});

describe('avgFlavorProfile', () => {
  it('returns null when no brews have a flavor profile', () => {
    const brews: Brew[] = [BASE_BREW, { ...BASE_BREW, id: '2' }];
    expect(avgFlavorProfile(brews)).toBeNull();
  });

  it('returns null for empty array', () => {
    expect(avgFlavorProfile([])).toBeNull();
  });

  it('returns the profile itself when only one brew has a profile', () => {
    const profile: FlavorProfile = { aromatics: 4, acidity: 3, sweetness: 5, aftertaste: 2, body: 4 };
    const brews: Brew[] = [{ ...BASE_BREW, flavor_profile: profile }];
    expect(avgFlavorProfile(brews)).toEqual(profile);
  });

  it('averages across multiple profiles correctly', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', flavor_profile: { aromatics: 4, acidity: 2, sweetness: 4, aftertaste: 2, body: 4 } },
      { ...BASE_BREW, id: '2', flavor_profile: { aromatics: 2, acidity: 4, sweetness: 2, aftertaste: 4, body: 2 } },
    ];
    const result = avgFlavorProfile(brews);
    expect(result).toEqual({ aromatics: 3, acidity: 3, sweetness: 3, aftertaste: 3, body: 3 });
  });

  it('ignores brews without a flavor profile', () => {
    const profile: FlavorProfile = { aromatics: 5, acidity: 5, sweetness: 5, aftertaste: 5, body: 5 };
    const brews: Brew[] = [
      BASE_BREW,
      { ...BASE_BREW, id: '2', flavor_profile: profile },
    ];
    expect(avgFlavorProfile(brews)).toEqual(profile);
  });

  it('produces fractional averages', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', flavor_profile: { aromatics: 3, acidity: 3, sweetness: 3, aftertaste: 3, body: 3 } },
      { ...BASE_BREW, id: '2', flavor_profile: { aromatics: 4, acidity: 4, sweetness: 4, aftertaste: 4, body: 4 } },
      { ...BASE_BREW, id: '3', flavor_profile: { aromatics: 5, acidity: 5, sweetness: 5, aftertaste: 5, body: 5 } },
    ];
    const result = avgFlavorProfile(brews);
    expect(result?.aromatics).toBeCloseTo(4);
    expect(result?.body).toBeCloseTo(4);
  });
});

describe('brewStats', () => {
  it('averages the rating over rated brews only', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', rating: 4 },
      { ...BASE_BREW, id: '2', rating: 3.5 },
      { ...BASE_BREW, id: '3', rating: null },
    ];
    const stats = brewStats(brews);
    expect(stats.total).toBe(3);
    expect(stats.avgRating).toBe(3.75);
  });

  it('picks the most-logged method and origin, ignoring brews without an origin', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', brew_method: 'Espresso', coffee: { ...BASE_COFFEE, origin: 'Kenya' } },
      { ...BASE_BREW, id: '2', brew_method: 'Pour Over', coffee: { ...BASE_COFFEE, origin: null } },
      { ...BASE_BREW, id: '3', brew_method: 'Pour Over', coffee: { ...BASE_COFFEE, origin: null } },
      { ...BASE_BREW, id: '4', brew_method: 'Espresso', coffee: { ...BASE_COFFEE, origin: 'Ethiopia' } },
      { ...BASE_BREW, id: '5', brew_method: 'Pour Over', coffee: { ...BASE_COFFEE, origin: 'Ethiopia' } },
    ];
    const stats = brewStats(brews);
    expect(stats.topMethod).toBe('Pour Over');
    expect(stats.topOrigin).toBe('Ethiopia');
  });
});

describe('ratingTrend', () => {
  it('lists rated brews oldest first, skipping unrated ones', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', created_at: '2026-03-03T00:00:00Z', rating: 4 },
      { ...BASE_BREW, id: '2', created_at: '2026-03-01T00:00:00Z', rating: 2.5 },
      { ...BASE_BREW, id: '3', created_at: '2026-03-02T00:00:00Z', rating: null },
    ];
    expect(ratingTrend(brews)).toEqual([
      { rating: 2.5, createdAt: '2026-03-01T00:00:00Z' },
      { rating: 4, createdAt: '2026-03-03T00:00:00Z' },
    ]);
  });

  it('keeps only the latest 30', () => {
    const brews: Brew[] = Array.from({ length: 35 }, (_, i) => ({
      ...BASE_BREW,
      id: String(i),
      created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
      rating: 3,
    }));
    const trend = ratingTrend(brews);
    expect(trend).toHaveLength(30);
    expect(trend[0].createdAt).toBe('2026-01-06T00:00:00.000Z');
    expect(trend[29].createdAt).toBe('2026-02-04T00:00:00.000Z');
  });
});

describe('analyticsSummary', () => {
  it('counts brews by method and by roast level, leaving out coffees with no roast level', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', brew_method: 'Espresso', coffee: { ...BASE_COFFEE, roast_level: 'Dark' } },
      { ...BASE_BREW, id: '2', brew_method: 'Pour Over', coffee: { ...BASE_COFFEE, roast_level: 'Light' } },
      { ...BASE_BREW, id: '3', brew_method: 'Pour Over', coffee: { ...BASE_COFFEE, roast_level: null } },
    ];
    const summary = analyticsSummary(brews);
    expect(summary.byMethod).toEqual([{ label: 'Pour Over', value: 2 }, { label: 'Espresso', value: 1 }]);
    expect(summary.byRoast).toEqual([{ label: 'Dark', value: 1 }, { label: 'Light', value: 1 }]);
  });

  it('averages the flavor profile and says how many brews were scored', () => {
    const profile: FlavorProfile = { aromatics: 4, acidity: 3, sweetness: 2, aftertaste: 5, body: 1 };
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', flavor_profile: profile },
      { ...BASE_BREW, id: '2', flavor_profile: null },
    ];
    const summary = analyticsSummary(brews);
    expect(summary.flavorProfile).toEqual(profile);
    expect(summary.scoredCount).toBe(1);
  });

  it('includes the brew stats and the rating trend', () => {
    const brews: Brew[] = [
      { ...BASE_BREW, id: '1', created_at: '2026-03-01T00:00:00Z', rating: 3 },
      { ...BASE_BREW, id: '2', created_at: '2026-03-02T00:00:00Z', rating: 5 },
    ];
    const summary = analyticsSummary(brews);
    expect(summary.total).toBe(2);
    expect(summary.avgRating).toBe(4);
    expect(summary.topMethod).toBe('Pour Over');
    expect(summary.ratingTrend.map((p) => p.rating)).toEqual([3, 5]);
  });

  it('has nothing to average with no brews', () => {
    const summary = analyticsSummary([]);
    expect(summary).toMatchObject({ total: 0, avgRating: null, topMethod: null, flavorProfile: null, scoredCount: 0 });
    expect(summary.byMethod).toEqual([]);
    expect(summary.ratingTrend).toEqual([]);
  });
});

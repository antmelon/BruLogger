import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Coffee } from '../../types';
import { CoffeeFormValues } from '../../lib/form';
import { daysAgo, daysSinceRoast } from '../../lib/coffeeStats';
import { colors } from '../../lib/theme';
import CoffeeFields from '../CoffeeFields';
import { FormSection, formStyles } from '../FormFields';

/** What the picker shows under a coffee's name. */
function coffeeMeta(coffee: Coffee): string {
  const days = daysSinceRoast(coffee.roast_date);
  return [
    coffee.roaster,
    days !== null && `Roasted ${daysAgo(days)}`,
    coffee.finished_at && 'Finished',
  ].filter(Boolean).join(' · ');
}

/**
 * The coffees in use as a list to choose from, plus "New coffee". `value` null means new. Also on
 * the brew timer, before the form.
 */
export function CoffeePicker({
  coffees, value, onChange,
}: { coffees: Coffee[]; value: string | null; onChange: (id: string | null) => void }) {
  const options: { id: string | null; name: string; meta: string }[] = [
    ...coffees.map((c) => ({ id: c.id, name: c.name, meta: coffeeMeta(c) })),
    { id: null, name: '+ New coffee', meta: '' },
  ];
  return (
    <View style={styles.list} role="radiogroup" aria-label="Coffee, required">
      {options.map((o) => {
        const selected = value === o.id;
        return (
          <TouchableOpacity
            key={o.id ?? 'new'}
            style={[styles.option, selected && styles.optionActive]}
            onPress={() => onChange(o.id)}
            activeOpacity={0.7}
            role="radio"
            aria-checked={selected}
            aria-label={o.id ? [o.name, o.meta].filter(Boolean).join(', ') : 'New coffee'}
          >
            <View style={[styles.radio, selected && styles.radioActive]}>
              {selected ? <View style={styles.radioDot} /> : null}
            </View>
            <View style={formStyles.flex1}>
              <Text style={[styles.name, !o.id && styles.nameNew]}>{o.name}</Text>
              {o.meta ? <Text style={styles.meta}>{o.meta}</Text> : null}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

interface CoffeeSectionProps {
  /** The coffees to offer, in order (lib/coffeeStats.ts pickerCoffees) */
  coffees: Coffee[];
  loading: boolean;
  loadFailed: boolean;
  /** The chosen coffee's id, or null for a new one typed in below */
  coffeeId: string | null;
  onChoose: (id: string | null) => void;
  newCoffee: CoffeeFormValues;
  onNewCoffeeChange: (patch: Partial<CoffeeFormValues>) => void;
}

/** The brew form's first section: which coffee, one in use or a new one. */
export default function CoffeeSection({
  coffees, loading, loadFailed, coffeeId, onChoose, newCoffee, onNewCoffeeChange,
}: CoffeeSectionProps) {
  return (
    <FormSection title="The Coffee">
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} aria-label="Loading your coffees" />
      ) : (
        <>
          {loadFailed ? (
            <Text style={styles.error} role="alert">Couldn&apos;t load your coffees. You can still add a new one.</Text>
          ) : null}
          {coffees.length > 0 ? <CoffeePicker coffees={coffees} value={coffeeId} onChange={onChoose} /> : null}
          {coffeeId === null ? (
            <View style={coffees.length > 0 ? styles.newCoffee : undefined}>
              <CoffeeFields values={newCoffee} onChange={onNewCoffeeChange} scan />
            </View>
          ) : null}
        </>
      )}
    </FormSection>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: 12 },
  error: { color: colors.error, fontSize: 14, marginBottom: 10 },
  list: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surfaceWarm,
  },
  optionActive: { borderColor: colors.primary },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  name: { fontSize: 15, fontWeight: '600', color: colors.textDark },
  nameNew: { color: colors.primary },
  meta: { fontSize: 13, color: colors.textMedium, marginTop: 2 },
  newCoffee: { marginTop: 16 },
});

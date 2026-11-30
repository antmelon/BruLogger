import { Text, View, StyleSheet } from 'react-native';
import { BREW_METHODS } from '../../types';
import { BrewFormValues } from '../../lib/form';
import { editRatioFields } from '../../lib/ratio';
import { colors } from '../../lib/theme';
import { Field, FormSection, SelectPills, formStyles } from '../FormFields';

interface BrewDetailsSectionProps {
  values: BrewFormValues;
  onChange: (patch: Partial<BrewFormValues>) => void;
}

/** Method and recipe: grind, water, dose, yield, ratio and time. */
export default function BrewDetailsSection({ values, onChange }: BrewDetailsSectionProps) {
  // Dose, yield and ratio change together: a typed ratio fills in the yield (lib/ratio.ts)
  const editAmount = (field: 'dose' | 'yieldG' | 'ratio') => (text: string) => (
    onChange(editRatioFields(values, field, text))
  );

  return (
    <FormSection title="Brew Details">
      <SelectPills
        options={BREW_METHODS}
        value={values.brewMethod}
        onChange={(brewMethod) => onChange({ brewMethod })}
        label="Brew Method"
        required
      />

      <Field label="Grind Size" value={values.grindSize} onChangeText={(grindSize) => onChange({ grindSize })} placeholder="e.g. Medium-Fine" />

      <View style={formStyles.row3}>
        <Field label="Water (°C)" containerStyle={formStyles.flex1} value={values.waterTemp} onChangeText={(waterTemp) => onChange({ waterTemp })} keyboardType="numeric" placeholder="93" />
        <Field label="Dose (g)" containerStyle={formStyles.flex1} value={values.dose} onChangeText={editAmount('dose')} keyboardType="numeric" placeholder="18" />
        <Field label="Yield (g)" containerStyle={formStyles.flex1} value={values.yieldG} onChangeText={editAmount('yieldG')} keyboardType="numeric" placeholder="36" />
      </View>

      <Field
        label="Ratio (1:x)"
        containerStyle={styles.ratioField}
        value={values.ratio}
        onChangeText={editAmount('ratio')}
        keyboardType="numeric"
        placeholder="2"
        aria-label="Ratio, grams of yield per gram of coffee. Typing one fills in the yield from the dose."
      />
      <Text style={styles.hint} aria-hidden>Type a ratio to fill in the yield from the dose.</Text>

      <Field label="Brew Time (seconds)" value={values.brewTime} onChangeText={(brewTime) => onChange({ brewTime })} keyboardType="numeric" placeholder="240" />
    </FormSection>
  );
}

const styles = StyleSheet.create({
  ratioField: { marginBottom: 4 },
  hint: { fontSize: 12, color: colors.textLight, marginBottom: 12 },
});

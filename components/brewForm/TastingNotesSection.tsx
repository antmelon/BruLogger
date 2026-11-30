import { View, Text } from 'react-native';
import { BrewFormValues } from '../../lib/form';
import { Field, FormSection, formStyles } from '../FormFields';
import StarRating from '../StarRating';

interface TastingNotesSectionProps {
  values: BrewFormValues;
  onChange: (patch: Partial<BrewFormValues>) => void;
}

/** Flavor notes, general notes and the overall rating. */
export default function TastingNotesSection({ values, onChange }: TastingNotesSectionProps) {
  return (
    <FormSection title="Tasting Notes">
      <Field
        label="Flavor Notes"
        value={values.flavorNotes}
        onChangeText={(flavorNotes) => onChange({ flavorNotes })}
        placeholder="e.g. Blueberry, jasmine, dark chocolate..."
        multiline
      />

      <Field
        label="General Notes"
        value={values.generalNotes}
        onChangeText={(generalNotes) => onChange({ generalNotes })}
        placeholder="Anything else worth noting..."
        multiline
      />

      <View style={formStyles.fieldGroup}>
        <Text style={formStyles.label} aria-hidden>Overall Rating</Text>
        <StarRating value={values.rating} onChange={(rating) => onChange({ rating })} size={32} label="Overall rating" />
      </View>
    </FormSection>
  );
}

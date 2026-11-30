import { Text, TouchableOpacity } from 'react-native';
import { FlavorProfile } from '../../types';
import { FormSection, formStyles } from '../FormFields';
import SliderInput from '../SliderInput';

// Starting point when the user chooses to score a brew
const DEFAULT_PROFILE: FlavorProfile = { aromatics: 3, acidity: 3, sweetness: 3, aftertaste: 3, body: 3 };

const AXES: [keyof FlavorProfile, string][] = [
  ['aromatics', 'Aromatics'],
  ['acidity', 'Acidity'],
  ['sweetness', 'Sweetness'],
  ['aftertaste', 'Aftertaste'],
  ['body', 'Body'],
];

/**
 * The five-axis score. A brew is either scored on all five or not at all (null), so it starts
 * with a button rather than default scores.
 */
export default function FlavorProfileSection({
  profile, onChange,
}: { profile: FlavorProfile | null; onChange: (profile: FlavorProfile | null) => void }) {
  return (
    <FormSection title="Flavor Profile">
      {profile ? (
        <>
          {AXES.map(([axis, label]) => (
            <SliderInput key={axis} label={label} value={profile[axis]} onChange={(v) => onChange({ ...profile, [axis]: v })} />
          ))}
          <TouchableOpacity onPress={() => onChange(null)} style={formStyles.removeLink} activeOpacity={0.7} role="button">
            <Text style={formStyles.removeLinkText}>Remove flavor profile</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity onPress={() => onChange(DEFAULT_PROFILE)} style={formStyles.addButton} activeOpacity={0.7} role="button">
          <Text style={formStyles.addButtonText}>Score the flavor profile</Text>
        </TouchableOpacity>
      )}
    </FormSection>
  );
}

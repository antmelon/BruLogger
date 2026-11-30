import { useEffect, useMemo, useState } from 'react';
import { Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Platform, AccessibilityInfo } from 'react-native';
import { BrewInsert } from '../types';
import { uploadBrewPhoto } from '../lib/brews';
import { NO_COFFEES, useBrews, useCoffees, useCreateCoffee } from '../lib/brewQueries';
import { prepareForUpload } from '../lib/photos';
import { pickPhoto } from '../lib/photoPicker';
import { brewFormValues, BrewFormValues, BrewStart, coffeeFormValues, CoffeeFormValues, toBrewFields, toCoffeeInsert } from '../lib/form';
import { pickerCoffees } from '../lib/coffeeStats';
import { colors } from '../lib/theme';
import { FormSection, formStyles } from './FormFields';
import CoffeeSection from './brewForm/CoffeeSection';
import BrewDetailsSection from './brewForm/BrewDetailsSection';
import FlavorProfileSection from './brewForm/FlavorProfileSection';
import TastingNotesSection from './brewForm/TastingNotesSection';
import PhotoSection from './brewForm/PhotoSection';

interface BrewFormProps {
  /** Where the form starts (lib/form.ts BrewStart): coffee_id null starts on a new coffee */
  initial?: BrewStart;
  onSubmit: (brew: BrewInsert) => Promise<void>;
  submitLabel?: string;
  /** Brew Again: the past brew's general notes, shown above the form as a reminder */
  lastNotes?: string | null;
}

/**
 * New, edit and Brew Again all use this form. It holds what's typed (lib/form.ts turns it into a
 * brew), and on save it creates a new coffee and uploads a new photo first, if there is one.
 */
export default function BrewForm({ initial = {}, onSubmit, submitLabel = 'Save Brew', lastNotes }: BrewFormProps) {
  const { data: coffees = NO_COFFEES, isPending: coffeesPending, isError: coffeesFailed } = useCoffees();
  const { data: brews } = useBrews();
  const createCoffee = useCreateCoffee();
  const coffeeOptions = useMemo(
    () => pickerCoffees(coffees, brews ?? [], initial.coffee_id),
    [coffees, brews, initial.coffee_id],
  );
  // Until the user picks, a brew keeps its coffee and a new brew takes the most recently used one
  // (null: a new coffee, typed in below). Coffees load after the form appears, hence derived.
  const [pickedCoffee, setPickedCoffee] = useState<string | null | undefined>(initial.coffee_id);
  const coffeeId = pickedCoffee !== undefined ? pickedCoffee : coffeeOptions[0]?.id ?? null;
  const [newCoffee, setNewCoffee] = useState<CoffeeFormValues>(() => coffeeFormValues(null));

  const [values, setValues] = useState(() => brewFormValues(initial));
  const update = (patch: Partial<BrewFormValues>) => setValues((v) => ({ ...v, ...patch }));
  // A newly picked photo, not yet uploaded. (values.photoPath is the saved photo being kept.)
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = saving || preparingPhoto;

  // Screen readers announce a save error as soon as it appears (web does it through role="alert")
  useEffect(() => {
    if (error && Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  async function choosePhoto() {
    const photo = await pickPhoto({ crop: true });
    if (!photo) return;
    setPreparingPhoto(true);
    setPhotoUri(await prepareForUpload(photo));
    update({ photoPath: null });
    setPreparingPhoto(false);
  }

  function removePhoto() {
    setPhotoUri(null);
    update({ photoPath: null });
  }

  async function handleSubmit() {
    const coffee = coffeeId ? null : toCoffeeInsert(newCoffee);
    if (coffee && !coffee.ok) {
      setError(coffee.error);
      return;
    }
    const result = toBrewFields(values);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      let coffee_id = coffeeId;
      if (!coffee_id && coffee?.ok) {
        coffee_id = (await createCoffee.mutateAsync(coffee.value)).id;
        // Pick the saved coffee so a retry after a failed save doesn't create it again
        setPickedCoffee(coffee_id);
      }
      let photo_path = result.value.photo_path ?? null; // kept, removed (null) or never set
      if (photoUri) {
        photo_path = await uploadBrewPhoto(photoUri);
        // Keep the uploaded path so a retry after a failed save doesn't upload again
        setPhotoUri(null);
        update({ photoPath: photo_path });
      }
      await onSubmit({ ...result.value, coffee_id: coffee_id!, photo_path });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={formStyles.container} contentContainerStyle={formStyles.content} keyboardShouldPersistTaps="handled">
      {lastNotes ? (
        <FormSection title="Notes From Last Time">
          <Text style={styles.lastNotes}>{lastNotes}</Text>
        </FormSection>
      ) : null}

      <CoffeeSection
        coffees={coffeeOptions}
        loading={coffeesPending}
        loadFailed={coffeesFailed}
        coffeeId={coffeeId}
        onChoose={setPickedCoffee}
        newCoffee={newCoffee}
        onNewCoffeeChange={(patch) => setNewCoffee((v) => ({ ...v, ...patch }))}
      />
      <BrewDetailsSection values={values} onChange={update} />
      <FlavorProfileSection profile={values.profile} onChange={(profile) => update({ profile })} />
      <TastingNotesSection values={values} onChange={update} />
      <PhotoSection uri={photoUri} path={values.photoPath} onChoose={choosePhoto} onRemove={removePhoto} />

      {error ? <Text style={formStyles.errorText} role="alert">{error}</Text> : null}

      <TouchableOpacity
        style={formStyles.submitButton}
        onPress={handleSubmit}
        disabled={busy}
        activeOpacity={0.85}
        role="button"
        aria-label={submitLabel}
        aria-busy={busy}
        aria-disabled={busy}
      >
        {busy ? <ActivityIndicator color={colors.surface} /> : <Text style={formStyles.submitText}>{submitLabel}</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  lastNotes: { fontSize: 15, lineHeight: 22, color: colors.textDark },
});

import { useLocalSearchParams, useRouter } from 'expo-router';
import BrewForm from '../../../../../components/BrewForm';
import { useBrew, useCreateBrew } from '../../../../../lib/brewQueries';
import { brewAgainFrom } from '../../../../../lib/form';
import { timerStart } from '../../../../../lib/brewTimer';
import { LoadingScreen, MessageScreen } from '../../../../../components/ScreenStates';
import { BrewInsert } from '../../../../../types';

/**
 * Brew Again: a new brew that starts from a past one's coffee and recipe. From the brew timer, what
 * was timed (coffee, method, time) replaces the past brew's.
 */
export default function BrewAgainScreen() {
  const { id, ...timed } = useLocalSearchParams<{ id: string; coffee?: string; method?: string; time?: string }>();
  const router = useRouter();
  const { data: brew, isPending, isError } = useBrew(id);
  const createMutation = useCreateBrew();

  async function handleSubmit(created: BrewInsert) {
    const saved = await createMutation.mutateAsync(created);
    // The new brew takes the old one's place, so back goes to where that one was opened from
    router.dismiss();
    router.replace(`/brew/${saved.id}`);
  }

  if (isPending) {
    return <LoadingScreen />;
  }

  if (!brew) {
    return <MessageScreen message={isError ? 'Failed to load brew.' : 'Brew not found.'} />;
  }

  return (
    <BrewForm
      initial={{ ...brewAgainFrom(brew), ...timerStart(timed) }}
      lastNotes={brew.general_notes}
      onSubmit={handleSubmit}
      submitLabel="Log Brew"
    />
  );
}

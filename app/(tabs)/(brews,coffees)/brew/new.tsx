import { useLocalSearchParams, useRouter } from 'expo-router';
import BrewForm from '../../../../components/BrewForm';
import { useCreateBrew } from '../../../../lib/brewQueries';
import { timerStart } from '../../../../lib/brewTimer';
import { BrewInsert } from '../../../../types';

export default function NewBrewScreen() {
  const router = useRouter();
  // From a coffee's screen ("Log a Brew"), the brew starts with that coffee; from the brew timer,
  // with its coffee, method and time too
  const params = useLocalSearchParams<{ coffee?: string; method?: string; time?: string }>();
  const createMutation = useCreateBrew();

  async function handleSubmit(brew: BrewInsert) {
    const created = await createMutation.mutateAsync(brew);
    router.replace(`/brew/${created.id}`);
  }

  return <BrewForm initial={timerStart(params)} onSubmit={handleSubmit} submitLabel="Log Brew" />;
}

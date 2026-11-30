import { useLocalSearchParams, useRouter } from 'expo-router';
import BrewForm from '../../../../../components/BrewForm';
import { useBrew, useUpdateBrew } from '../../../../../lib/brewQueries';
import { LoadingScreen, MessageScreen } from '../../../../../components/ScreenStates';
import { BrewInsert } from '../../../../../types';

export default function EditBrewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: brew, isPending, isError } = useBrew(id);
  const updateMutation = useUpdateBrew();

  async function handleSubmit(updated: BrewInsert) {
    await updateMutation.mutateAsync({ id, brew: updated, previousPhotoPath: brew?.photo_path ?? null });
    // Back to the brew, which shows the changes. Replacing the form with it instead would leave the
    // brew in the history twice.
    if (router.canGoBack()) router.back();
    else router.replace(`/brew/${id}`);
  }

  if (isPending) {
    return <LoadingScreen />;
  }

  if (!brew) {
    return <MessageScreen message={isError ? 'Failed to load brew.' : 'Brew not found.'} />;
  }

  return <BrewForm initial={brew} onSubmit={handleSubmit} submitLabel="Save Changes" />;
}

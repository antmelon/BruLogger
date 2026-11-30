import { useLocalSearchParams, useRouter } from 'expo-router';
import CoffeeForm from '../../../../../components/CoffeeForm';
import { useCoffees, useUpdateCoffee } from '../../../../../lib/brewQueries';
import { LoadingScreen, MessageScreen } from '../../../../../components/ScreenStates';
import { CoffeeInsert } from '../../../../../types';

export default function EditCoffeeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: coffees, isPending, isError } = useCoffees();
  const coffee = coffees?.find((c) => c.id === id);
  const updateMutation = useUpdateCoffee();

  async function handleSubmit(updated: CoffeeInsert) {
    await updateMutation.mutateAsync({ id, coffee: updated });
    // Back to the coffee, which shows the changes (replacing the form would list it twice)
    if (router.canGoBack()) router.back();
    else router.replace(`/coffee/${id}`);
  }

  if (isPending) {
    return <LoadingScreen />;
  }

  if (!coffee) {
    return <MessageScreen message={isError ? 'Failed to load coffee.' : 'Coffee not found.'} />;
  }

  return <CoffeeForm initial={coffee} onSubmit={handleSubmit} submitLabel="Save Changes" />;
}

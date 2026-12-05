import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { CategoryPage } from '@/components/settings/CategoryPage';
import { pageHeaderOptions } from '@/components/settings/pageHeader';
import { pickIconImage } from '@/media/iconImage';

/**
 * You, then Categories, then one category (1.2.0). Back reads "Categories".
 * After a delete, or for an id this phone has no category for, it goes back
 * to the list: back if the list is under it, in its place on a deep link.
 */
export default function CategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const toList = () => router.dismissTo('/you/categories' as never);
  return (
    <CategoryPage
      id={typeof id === 'string' ? id : ''}
      header={(h) => <Stack.Screen options={pageHeaderOptions(h)} />}
      pickPicture={pickIconImage}
      onDeleted={toList}
      onMissing={toList}
    />
  );
}

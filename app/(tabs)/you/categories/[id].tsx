import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';

import { CategoryPage } from '@/components/settings/CategoryPage';
import { pageHeaderOptions } from '@/components/settings/pageHeader';
import { pickIconImage } from '@/media/iconImage';

/**
 * You, then Categories, then one category (1.2.0). Back reads "Categories".
 * After a delete, or for an id this phone has no category for, it goes back
 * to the list: back if the list is under it, in its place on a deep link.
 * The tab keeps it mounted, so it is told when it is back in view and reads
 * what is filed again.
 */
export default function CategoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const focused = useIsFocused();
  const toList = () => router.dismissTo('/you/categories' as never);
  return (
    <CategoryPage
      id={typeof id === 'string' ? id : ''}
      header={(h) => <Stack.Screen options={pageHeaderOptions(h)} />}
      pickPicture={pickIconImage}
      onDeleted={toList}
      onMissing={toList}
      focused={focused}
    />
  );
}

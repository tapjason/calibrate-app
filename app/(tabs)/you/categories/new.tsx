import { Stack, useRouter } from 'expo-router';

import { NewCategoryPage } from '@/components/settings/NewCategoryPage';
import { pageHeaderOptions } from '@/components/settings/pageHeader';
import { pickIconImage } from '@/media/iconImage';

/**
 * You, then Categories, then New category (1.2.0): Back discards, Add
 * returns to the list.
 */
export default function NewCategoryScreen() {
  const router = useRouter();
  return (
    <NewCategoryPage
      header={(h) => <Stack.Screen options={pageHeaderOptions(h)} />}
      pickPicture={pickIconImage}
      onAdded={() => router.dismissTo('/you/categories' as never)}
    />
  );
}

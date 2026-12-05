import { Stack, useRouter } from 'expo-router';

import { CategoryList } from '@/components/settings/CategoryList';
import { pageHeaderOptions } from '@/components/settings/pageHeader';
import type { Category } from '@/types';

/** You, then Categories (1.2.0): the list, pushed in the You tab. */
export default function CategoriesScreen() {
  const router = useRouter();
  return (
    <CategoryList
      header={(h) => <Stack.Screen options={pageHeaderOptions(h)} />}
      onOpen={(id: Category) => router.push(`/you/categories/${id}` as never)}
      onNew={() => router.push('/you/categories/new' as never)}
    />
  );
}

import { Stack, useIsFocused, useRouter } from 'expo-router';

import { CategoryList } from '@/components/settings/CategoryList';
import { pageHeaderOptions } from '@/components/settings/pageHeader';
import type { Category } from '@/types';

/**
 * You, then Categories (1.2.0): the list, pushed in the You tab. The tab keeps
 * it mounted, so it is told when it is back in view and reads what is filed
 * again (a prediction logged on Today meanwhile can end Delete's offer).
 */
export default function CategoriesScreen() {
  const router = useRouter();
  const focused = useIsFocused();
  return (
    <CategoryList
      header={(h) => <Stack.Screen options={pageHeaderOptions(h)} />}
      onOpen={(id: Category) => router.push(`/you/categories/${id}` as never)}
      onNew={() => router.push('/you/categories/new' as never)}
      focused={focused}
    />
  );
}

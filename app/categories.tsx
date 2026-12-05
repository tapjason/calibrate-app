import { Redirect } from 'expo-router';

/**
 * Categories was a sheet on the root stack until 1.2.0; it is now a page in
 * the You tab (`app/(tabs)/you/categories/`). An old link to `/categories`
 * still lands there, with You under it so Back has somewhere to go.
 */
export default function CategoriesRedirect() {
  return <Redirect href={'/you/categories' as never} withAnchor />;
}

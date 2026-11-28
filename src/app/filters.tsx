import { router } from 'expo-router';

import { FilterSheet } from '@/features/browse/components/FilterSheet';

/**
 * `/filters`: native form sheet over the browse screen (research R9).
 *
 * No wrapper view here on purpose: on iOS, react-native-screens resizes a sheet's ScrollView itself
 * and only places it below a header when the header and the ScrollView are *direct* children of the
 * sheet screen; with any wrapper it stretches the ScrollView over the whole sheet (overlap reported
 * on iOS 27). The sheet's glass background comes from the screen's `contentStyle` in the root layout
 * (native Liquid Glass → transparent; frosted / opaque fill otherwise), FR-026.
 */
export default function FiltersRoute() {
  return <FilterSheet onClose={() => router.back()} />;
}

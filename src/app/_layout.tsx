import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DataLayerProvider } from '@/data/DataLayerProvider';
import { BrowseQueryProvider } from '@/features/browse/state/BrowseQueryContext';
import { LineTransitionProvider } from '@/features/browse/state/LineTransitionContext';
import { GlassSurface, glassBackground, useGlassMode } from '@/shared/components/GlassSurface';
import { useAppTheme } from '@/theme/useAppTheme';

export default function RootLayout() {
  const { colors, scheme, tokens } = useAppTheme();
  const glassMode = useGlassMode();

  return (
    <GestureHandlerRootView style={styles.root}>
      <DataLayerProvider>
        <BrowseQueryProvider>
          <LineTransitionProvider>
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                // Liquid Glass header floating over the content (FR-026, research R14).
                headerTransparent: true,
                headerBackground: () => <GlassSurface style={styles.headerGlass} />,
                headerTintColor: colors.textPrimary,
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
              }}>
              <Stack.Screen name="index" options={{ title: 'FandomDex' }} />
              <Stack.Screen
                name="filters"
                options={{
                  title: 'Filters',
                  presentation: 'formSheet',
                  sheetAllowedDetents: tokens.layout.filterSheetDetents,
                  sheetGrabberVisible: true,
                  sheetCornerRadius: tokens.radius.lg,
                  headerShown: false,
                  // Glass sheet background via the screen itself (not a wrapper view): on iOS,
                  // react-native-screens only lays out a header + ScrollView correctly when they are
                  // direct children of the sheet (research R14). Native glass → transparent.
                  contentStyle: { backgroundColor: glassBackground(glassMode, colors, 'panel') },
                }}
              />
              <Stack.Screen
                name="line/[base]"
                options={{
                  // Evolution stack over the grid (research R17): native back handling, our own motion.
                  presentation: 'transparentModal',
                  animation: 'none',
                  headerShown: false,
                  gestureEnabled: false,
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              />
            </Stack>
          </LineTransitionProvider>
        </BrowseQueryProvider>
      </DataLayerProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerGlass: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});

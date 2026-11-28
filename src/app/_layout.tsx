import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DataLayerProvider } from '@/data/DataLayerProvider';
import { useAppTheme } from '@/theme/useAppTheme';

export default function RootLayout() {
  const { colors, scheme, tokens } = useAppTheme();

  return (
    <GestureHandlerRootView style={styles.root}>
      <DataLayerProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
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
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
        </Stack>
      </DataLayerProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});

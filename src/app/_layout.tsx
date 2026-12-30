import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { PlantsProvider } from '@/context/PlantsContext';
import { configureNotificationHandler } from '@/services/notificationService';

SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PlantsProvider>
        <AnimatedSplashOverlay />
        <AppTabs />
      </PlantsProvider>
    </ThemeProvider>
  );
}

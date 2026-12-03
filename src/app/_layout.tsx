import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { DictionaryProvider } from '@/components/dictionary-provider';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <DictionaryProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </DictionaryProvider>
    </ThemeProvider>
  );
}

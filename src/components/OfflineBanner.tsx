import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Aviso reutilizable que se muestra en cualquier pantalla cuando no hay conexión.
 */
export function OfflineBanner({ message }: { message?: string }) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.offlineBg,
          borderColor: theme.attention,
        },
      ]}>
      <SymbolView
        name={{ ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' }}
        size={18}
        tintColor={theme.offlineText}
      />
      <ThemedText style={[styles.text, { color: theme.offlineText }]} type="smallBold">
        {message ?? 'Sin conexión. Puedes ver tus plantas, pero la IA necesita internet.'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: 14,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    lineHeight: 18,
  },
});

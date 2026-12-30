import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StatusBannerProps = {
  tone: 'error' | 'warning' | 'success';
  message: string;
  onDismiss?: () => void;
};

/**
 * Banner reutilizable con el mismo diseño visual que OfflineBanner.
 * Permite mostrar errores de IA, avisos de permisos o confirmaciones
 * justo en el campo de visión del usuario.
 */
export function StatusBanner({ tone, message, onDismiss }: StatusBannerProps) {
  const theme = useTheme();

  const palette =
    tone === 'error'
      ? {
          bg: theme.criticalSoft,
          border: theme.critical,
          fg: theme.critical,
          icon: { ios: 'exclamationmark.triangle.fill', android: 'error', web: 'error' } as const,
        }
      : tone === 'success'
        ? {
            bg: theme.healthySoft,
            border: theme.healthy,
            fg: theme.healthy,
            icon: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' } as const,
          }
        : {
            bg: theme.offlineBg,
            border: theme.attention,
            fg: theme.offlineText,
            icon: { ios: 'exclamationmark.circle.fill', android: 'warning', web: 'warning' } as const,
          };

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
      ]}>
      <SymbolView name={palette.icon} size={18} tintColor={palette.fg} />
      <ThemedText style={[styles.text, { color: palette.fg }]} type="smallBold">
        {message}
      </ThemedText>
      {onDismiss && (
        <Pressable
          onPress={onDismiss}
          hitSlop={8}
          accessibilityLabel="Cerrar aviso">
          <SymbolView
            name={{ ios: 'xmark', android: 'close', web: 'close' }}
            size={15}
            tintColor={palette.fg}
          />
        </Pressable>
      )}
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

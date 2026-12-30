import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

const BUTTON_HEIGHT = 44;
const FILL_DURATION_MS = 1850;

type WaterButtonProps = {
  isDue: boolean;
  isFirstWatering: boolean;
  onConfirmWater: () => void;
  onEarlyWaterPress: (startAnimation: () => void) => void;
};

/**
 * Botón interactivo con efecto de agua agitándose en un contenedor.
 *
 * En vez de repetir muchas bolitas (que parecían nubes), usamos dos planos
 * líquidos anchos inclinándose en sentidos opuestos (`rotate` de -7° a +7° y
 * viceversa) mientras el nivel sube suavemente hasta llenar todo el botón.
 */
export function WaterButton({
  isDue,
  isFirstWatering,
  onConfirmWater,
  onEarlyWaterPress,
}: WaterButtonProps) {
  const theme = useTheme();
  const [isFilling, setIsFilling] = useState(false);

  const fillProgress = useSharedValue(0);
  const slosh = useSharedValue(0);

  const liquidLevelStyle = useAnimatedStyle(() => {
    // Arranca debajo del botón y sube hasta cubrir incluso el lado inclinado más bajo.
    const translateY = (1 - fillProgress.value) * (BUTTON_HEIGHT + 34) - 28;
    return {
      transform: [{ translateY }],
    };
  });

  // Plano frontal: se inclina de izquierda (-7°) a derecha (+7°) y oscila suave.
  const frontLiquidStyle = useAnimatedStyle(() => {
    const deg = (slosh.value * 2 - 1) * 7;
    const shiftX = (slosh.value * 2 - 1) * 10;
    return {
      transform: [{ translateX: shiftX }, { rotate: `${deg}deg` }],
    };
  });

  // Plano trasero translúcido: se inclina al revés para crear el cruce real de una ola.
  const backLiquidStyle = useAnimatedStyle(() => {
    const deg = (1 - slosh.value * 2) * 5.5;
    const shiftX = (1 - slosh.value * 2) * 12;
    return {
      transform: [{ translateX: shiftX }, { rotate: `${deg}deg` }],
    };
  });

  function handleAnimationDone() {
    cancelAnimation(slosh);
    setIsFilling(false);
    fillProgress.set(0);
    slosh.set(0);
    onConfirmWater();
  }

  function startWaterAnimation() {
    if (isFilling) return;

    setIsFilling(true);
    fillProgress.set(0);
    slosh.set(0);

    // 1) Agitación continua del agua de lado a lado mientras se llena.
    slosh.set(
      withRepeat(
        withTiming(1, { duration: 480, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      )
    );

    // 2) Subida del nivel del agua hasta inundar todo el botón.
    fillProgress.set(
      withTiming(
        1,
        { duration: FILL_DURATION_MS, easing: Easing.inOut(Easing.quad) },
        (finished) => {
          'worklet';
          if (finished) {
            scheduleOnRN(handleAnimationDone);
          }
        }
      )
    );
  }

  function handlePress() {
    if (isFilling) return;

    if (!isDue) {
      onEarlyWaterPress(startWaterAnimation);
      return;
    }

    startWaterAnimation();
  }

  useEffect(() => {
    return () => {
      cancelAnimation(fillProgress);
      cancelAnimation(slosh);
    };
  }, [fillProgress, slosh]);

  const label = isFilling
    ? 'Regando...'
    : isFirstWatering
      ? 'Registrar primer riego'
      : isDue
        ? 'Regar hoy'
        : 'Al día';

  // Pendiente = azul vibrante; Al día = azulito suave;
  // Llenando = fondo azul profundo para que resalten las olas y el texto blanco siga legible.
  const baseBackground = isFilling
    ? '#0F2F42'
    : isDue
      ? theme.water
      : theme.waterSoft;
  const contentColor = isFilling || isDue ? '#FFFFFF' : theme.waterMutedText;

  return (
    <Pressable
      disabled={isFilling}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: baseBackground },
        pressed && !isFilling && styles.pressed,
      ]}>
      {isFilling && (
        <Animated.View pointerEvents="none" style={[styles.liquidContainer, liquidLevelStyle]}>
          {/* Ola trasera translúcida */}
          <Animated.View
            style={[
              styles.liquidPlane,
              styles.backPlane,
              { backgroundColor: theme.waterWaveBack },
              backLiquidStyle,
            ]}
          />
          {/* Ola frontal principal */}
          <Animated.View
            style={[
              styles.liquidPlane,
              styles.frontPlane,
              { backgroundColor: theme.water },
              frontLiquidStyle,
            ]}
          />
        </Animated.View>
      )}

      <View style={styles.labelRow}>
        <SymbolView
          name={{
            ios: isDue || isFilling ? 'drop.fill' : 'checkmark.circle.fill',
            android: isDue || isFilling ? 'water_drop' : 'check_circle',
            web: isDue || isFilling ? 'water_drop' : 'check_circle',
          }}
          size={15}
          tintColor={contentColor}
        />
        <ThemedText style={[styles.label, { color: contentColor }]}>{label}</ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    height: BUTTON_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  liquidContainer: {
    position: 'absolute',
    left: -80,
    right: -80,
    top: 0,
    height: BUTTON_HEIGHT + 80,
  },
  liquidPlane: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -40,
    height: BUTTON_HEIGHT + 100,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
  },
  backPlane: {
    top: 0,
    opacity: 0.55,
  },
  frontPlane: {
    top: 5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    zIndex: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
});

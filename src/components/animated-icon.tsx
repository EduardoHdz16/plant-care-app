import * as SplashScreen from 'expo-splash-screen';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const BRAND_GREEN = '#2D6A4F';
const TOTAL_DURATION_MS = 900;

/**
 * Pantalla inicial animada (Splash Overlay) con Reanimated 4.
 *
 * ¿Por qué usar Reanimated en vez de la API `Animated` básica de JS?
 * Reanimated ejecuta la animación en el hilo nativo de UI (a través de un
 * "worklet"), logrando 60/120 fps suaves incluso mientras JavaScript monta
 * las pantallas y carga datos.
 */
export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  // 1) El fondo verde se mantiene sólido mientras la hoja crece y se desvanece al final.
  const backgroundFade = new Keyframe({
    0: { opacity: 1 },
    62: { opacity: 1 },
    100: {
      opacity: 0,
      easing: Easing.out(Easing.cubic),
    },
  });

  // 2) La hoja blanca primero se encoge ligeramente ("anticipación", clásico principio
  // de animación) y luego hace zoom rápido hacia el usuario para abrir la app.
  const leafZoom = new Keyframe({
    0: {
      opacity: 1,
      transform: [{ scale: 1 }],
    },
    22: {
      opacity: 1,
      transform: [{ scale: 0.84 }],
      easing: Easing.out(Easing.quad),
    },
    75: {
      opacity: 1,
      transform: [{ scale: 18 }],
      easing: Easing.in(Easing.cubic),
    },
    100: {
      opacity: 0,
      transform: [{ scale: 26 }],
    },
  });

  const leaf = (
    <SymbolView
      name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
      size={96}
      tintColor="#FFFFFF"
    />
  );

  return animate ? (
    <Animated.View
      pointerEvents="none"
      entering={backgroundFade.duration(TOTAL_DURATION_MS).withCallback((finished) => {
        'worklet';
        if (finished) {
          // Cuando termina en el hilo UI, avisamos a React (hilo JS) para desmontar.
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      <Animated.View entering={leafZoom.duration(TOTAL_DURATION_MS)}>{leaf}</Animated.View>
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {leaf}
    </View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BRAND_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    overflow: 'hidden',
  },
});

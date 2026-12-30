import type { HealthStatus, SunlightLevel } from '@/types/plant';

/**
 * Constantes centralizadas de negocio y multimedia.
 * Evita "números mágicos" regados por la app y facilita ajustarlos en QA.
 */
export const APP_CONFIG = {
  /** Confianza mínima (0 a 1) para considerar que la foto coincide con una planta registrada. */
  MATCH_CONFIDENCE_THRESHOLD: 0.7,
  /** Ancho máximo al comprimir fotos antes de subirlas o enviarlas a la IA. */
  IMAGE_MAX_WIDTH: 1024,
  /** Calidad JPEG (0 a 1): buen equilibrio entre nitidez y peso en red móvil. */
  IMAGE_COMPRESS_QUALITY: 0.75,
  /** Delay artificial en el mock para simular latencia real y probar loaders. */
  MOCK_AI_DELAY_MS: 1100,
  /** ownerId temporal hasta que conectemos Firebase Auth en una fase posterior. */
  DEMO_OWNER_ID: 'demo-user',
} as const;

export const SUNLIGHT_LABELS: Record<SunlightLevel, string> = {
  full_sun: 'Sol directo',
  partial_shade: 'Semisombra',
  shade: 'Sombra',
};

export const HEALTH_STATUS_LABELS: Record<HealthStatus, string> = {
  healthy: 'Saludable',
  attention: 'Requiere atención',
  critical: 'Estado crítico',
  unknown: 'Sin evaluar',
};

/**
 * Modelos de dominio principales de la app.
 *
 * Usar tipos de unión literal (como SunlightLevel y HealthStatus) evita errores
 * de escritura ("sombra" vs "shade") y nos da autocompletado en todo el proyecto.
 */

export type SunlightLevel = 'full_sun' | 'partial_shade' | 'shade';

export type HealthStatus = 'healthy' | 'attention' | 'critical' | 'unknown';

export type AiSource = 'mock' | 'live';

/**
 * Representa una planta registrada por el usuario.
 * Esta estructura coincide con el documento que luego guardaremos en Firestore
 * (`plants/{plantId}`), usando fechas ISO en memoria para serializarlas fácil.
 */
export type Plant = {
  id: string;
  name: string;
  species: string | null;
  location: string;
  referencePhotoUri: string;
  /** Ruta interna en Firebase Storage (se usará en Fase 3 para poder borrar la foto). */
  referencePhotoPath: string | null;
  wateringIntervalDays: number;
  sunlight: SunlightLevel;
  careTips: string[];
  lastWateredAt: string | null;
  nextWateringAt: string | null;
  healthStatus: HealthStatus;
  notes: string;
  /** ID de la notificación local programada para poder cancelarla/reprogramarla. */
  reminderNotificationId: string | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

/**
 * Datos necesarios para crear una planta nueva (los campos automáticos como `id`,
 * `createdAt` o `nextWateringAt` los calcula el servicio/contexto).
 */
export type NewPlantInput = {
  name: string;
  species: string | null;
  location: string;
  referencePhotoUri: string;
  wateringIntervalDays: number;
  sunlight: SunlightLevel;
  careTips: string[];
  healthStatus: HealthStatus;
  notes: string;
};

/**
 * Campos que el usuario puede editar sobre una planta existente.
 */
export type UpdatePlantInput = Partial<NewPlantInput>;

/**
 * Registro histórico de un escaneo realizado sobre una planta.
 * En Fase 3 vivirá en la subcolección `plants/{plantId}/scans/{scanId}`.
 */
export type ScanRecord = {
  id: string;
  plantId: string;
  photoUri: string;
  matchedConfidence: number;
  healthStatus: Exclude<HealthStatus, 'unknown'>;
  summary: string;
  observations: string[];
  immediateSteps: string[];
  suggestedIntervalDays: number;
  aiSource: AiSource;
  createdAt: string;
};

/**
 * Resumen liviano de cada planta que enviamos al escáner de IA
 * para que compare la foto nueva contra el catálogo del usuario.
 */
export type PlantCatalogSummary = Pick<
  Plant,
  'id' | 'name' | 'species' | 'location' | 'wateringIntervalDays' | 'sunlight'
>;

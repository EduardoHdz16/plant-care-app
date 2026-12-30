import type { AiSource, PlantCatalogSummary } from '@/types/plant';

import type { NewPlantSuggestion, PlantScanResult } from './scanSchema';

/**
 * Escenarios controlados que soporta el mock para pruebas manuales y de QA.
 * En la implementación real se ignoran y manda la respuesta del modelo de IA.
 */
export type MockScenario =
  | 'matched_healthy'
  | 'matched_attention'
  | 'matched_critical'
  | 'low_confidence'
  | 'no_match'
  | 'network_error';

export type IdentifyPlantRequest = {
  photoUri: string;
  /** Solo lo usa el mock para probar errores o distintos resultados en QA. */
  mockScenario?: MockScenario;
};

export type ScanPlantRequest = {
  photoUri: string;
  registeredPlants: PlantCatalogSummary[];
  mockScenario?: MockScenario;
};

/**
 * Interfaz común del servicio de IA.
 *
 * ¿Por qué definir esta interfaz?
 * Las pantallas y hooks solo dependen de este contrato, NO de si los datos
 * vienen de un mock local o de Gemini/OpenAI detrás de una API.
 * Cambiar de mock a IA real será cambiar una sola instancia/import.
 */
export interface PlantScannerService {
  readonly source: AiSource;
  identifyNewPlant(request: IdentifyPlantRequest): Promise<NewPlantSuggestion>;
  scanPlant(request: ScanPlantRequest): Promise<PlantScanResult>;
}

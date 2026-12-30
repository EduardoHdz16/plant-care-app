import { z } from 'zod';

/**
 * Esquemas de validación en tiempo de ejecución (runtime) con Zod.
 *
 * ¿Por qué Zod además de TypeScript?
 * TypeScript desaparece al compilar la app; NO protege contra una respuesta
 * malformada de una API o de una IA. Zod verifica en vivo que el JSON recibido
 * cumpla el contrato antes de mostrarlo en pantalla o guardarlo en Firestore.
 */

export const sunlightLevelSchema = z.enum(['full_sun', 'partial_shade', 'shade']);

export const evaluatedHealthStatusSchema = z.enum(['healthy', 'attention', 'critical']);

export const matchStatusSchema = z.enum(['matched', 'low_confidence', 'no_match']);

export const wateringActionSchema = z.enum(['water_now', 'keep_schedule', 'delay']);

/**
 * Contrato JSON que devuelve la IA al analizar una foto para registrar una planta nueva.
 * Sirve para auto-rellenar el formulario editable (patrón "human-in-the-loop").
 */
export const newPlantSuggestionSchema = z.object({
  schemaVersion: z.literal('1.0'),
  suggestedName: z.string().min(1),
  species: z.string().min(1).nullable(),
  confidence: z.number().min(0).max(1),
  wateringIntervalDays: z.number().int().min(1).max(90),
  sunlight: sunlightLevelSchema,
  healthStatus: evaluatedHealthStatusSchema,
  careTips: z.array(z.string().min(1)).min(1),
  notes: z.string(),
});

export type NewPlantSuggestion = z.infer<typeof newPlantSuggestionSchema>;

/**
 * Contrato JSON que devuelve el escáner al comparar una foto contra las plantas registradas.
 */
export const plantScanResultSchema = z.object({
  schemaVersion: z.literal('1.0'),
  match: z.object({
    status: matchStatusSchema,
    plantId: z.string().min(1).nullable(),
    matchedName: z.string().min(1).nullable(),
    confidence: z.number().min(0).max(1),
    reasoning: z.string().min(1),
    alternatives: z.array(
      z.object({
        plantId: z.string().min(1),
        name: z.string().min(1),
        confidence: z.number().min(0).max(1),
      })
    ),
  }),
  healthAssessment: z.object({
    status: evaluatedHealthStatusSchema,
    summary: z.string().min(1),
    observations: z.array(z.string().min(1)),
  }),
  careRecommendations: z.object({
    watering: z.object({
      action: wateringActionSchema,
      suggestedIntervalDays: z.number().int().min(1).max(90),
      rationale: z.string().min(1),
    }),
    immediateSteps: z.array(z.string().min(1)),
  }),
  warnings: z.array(z.string().min(1)),
  /**
   * Sugerencia opcional para pre-llenar el alta si el resultado es `no_match`.
   * Así conectamos el escáner directamente con la pantalla "Agregar planta".
   */
  suggestedNewPlant: newPlantSuggestionSchema.nullable(),
});

export type PlantScanResult = z.infer<typeof plantScanResultSchema>;

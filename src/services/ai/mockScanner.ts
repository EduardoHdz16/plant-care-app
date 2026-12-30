import { APP_CONFIG } from '@/constants/config';

import {
  newPlantSuggestionSchema,
  plantScanResultSchema,
  type NewPlantSuggestion,
  type PlantScanResult,
} from './scanSchema';
import type {
  IdentifyPlantRequest,
  PlantScannerService,
  ScanPlantRequest,
} from './scannerService';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SAMPLE_NEW_PLANTS: NewPlantSuggestion[] = [
  {
    schemaVersion: '1.0',
    suggestedName: 'Monstera deliciosa',
    species: 'Monstera deliciosa',
    confidence: 0.91,
    wateringIntervalDays: 7,
    sunlight: 'partial_shade',
    healthStatus: 'healthy',
    careTips: [
      'Ubicar con luz indirecta brillante; evitar sol directo de mediodía.',
      'Regar cuando los primeros 3-5 cm de sustrato estén secos.',
      'Limpiar las hojas con un paño húmedo una vez al mes.',
    ],
    notes: 'Follaje verde intenso y buen porte general.',
  },
  {
    schemaVersion: '1.0',
    suggestedName: 'Sansevieria (Lengua de suegra)',
    species: 'Dracaena trifasciata',
    confidence: 0.88,
    wateringIntervalDays: 14,
    sunlight: 'shade',
    healthStatus: 'healthy',
    careTips: [
      'Tolera sombra y poca luz, aunque crece mejor con luz indirecta.',
      'Dejar secar completamente el sustrato entre riegos.',
      'Usar maceta con buen drenaje para prevenir pudrición de raíces.',
    ],
    notes: 'Planta muy resistente y de bajo mantenimiento.',
  },
  {
    schemaVersion: '1.0',
    suggestedName: 'Suculenta Echeveria',
    species: 'Echeveria elegans',
    confidence: 0.86,
    wateringIntervalDays: 10,
    sunlight: 'full_sun',
    healthStatus: 'attention',
    careTips: [
      'Necesita varias horas de sol suave o directo al día.',
      'Regar directo en el sustrato sin mojar el centro de la roseta.',
      'Usar sustrato mineral con buen drenaje (perlita o arena gruesa).',
    ],
    notes: 'Conviene vigilar que no se estire por falta de luz.',
  },
];

let sampleIndex = 0;

/**
 * Implementación simulada del escáner de IA.
 *
 * Aun siendo un mock, pasamos la salida por Zod (`.parse()`) para asegurar que
 * nuestros datos de prueba jamás se desalineen del contrato real.
 */
export class MockPlantScannerService implements PlantScannerService {
  readonly source = 'mock' as const;

  async identifyNewPlant(request: IdentifyPlantRequest): Promise<NewPlantSuggestion> {
    await wait(APP_CONFIG.MOCK_AI_DELAY_MS);

    if (request.mockScenario === 'network_error') {
      throw new Error('No se pudo conectar con el servicio de identificación. Intenta de nuevo.');
    }

    const suggestion = SAMPLE_NEW_PLANTS[sampleIndex % SAMPLE_NEW_PLANTS.length];
    sampleIndex += 1;

    return newPlantSuggestionSchema.parse(suggestion);
  }

  async scanPlant(request: ScanPlantRequest): Promise<PlantScanResult> {
    await wait(APP_CONFIG.MOCK_AI_DELAY_MS);

    const scenario = request.mockScenario ?? 'matched_attention';
    if (scenario === 'network_error') {
      throw new Error('Error de red al analizar la imagen. Verifica tu conexión.');
    }

    const [firstPlant, secondPlant] = request.registeredPlants;

    if (!firstPlant || scenario === 'no_match') {
      const suggestedNewPlant = newPlantSuggestionSchema.parse(SAMPLE_NEW_PLANTS[2]);
      return plantScanResultSchema.parse({
        schemaVersion: '1.0',
        match: {
          status: 'no_match',
          plantId: null,
          matchedName: null,
          confidence: 0.24,
          reasoning: firstPlant
            ? 'La forma y textura de las hojas no coinciden con ninguna de tus plantas registradas.'
            : 'Todavía no tienes plantas registradas para comparar.',
          alternatives: firstPlant
            ? [{ plantId: firstPlant.id, name: firstPlant.name, confidence: 0.24 }]
            : [],
        },
        healthAssessment: {
          status: 'attention',
          summary: 'Parece una planta no registrada en tu colección.',
          observations: ['Puedes agregarla ahora mismo usando los datos sugeridos.'],
        },
        careRecommendations: {
          watering: {
            action: 'keep_schedule',
            suggestedIntervalDays: suggestedNewPlant.wateringIntervalDays,
            rationale: 'Revisa el sustrato antes de regar por primera vez.',
          },
          immediateSteps: ['Registra la planta para llevar su historial y alertas de riego.'],
        },
        warnings: [],
        suggestedNewPlant,
      });
    }

    if (scenario === 'low_confidence') {
      return plantScanResultSchema.parse({
        schemaVersion: '1.0',
        match: {
          status: 'low_confidence',
          plantId: firstPlant.id,
          matchedName: firstPlant.name,
          confidence: 0.56,
          reasoning:
            'La iluminación o el ángulo dificultan confirmar con seguridad si es esta planta.',
          alternatives: secondPlant
            ? [{ plantId: secondPlant.id, name: secondPlant.name, confidence: 0.41 }]
            : [],
        },
        healthAssessment: {
          status: 'healthy',
          summary: 'No se observan daños graves evidentes, pero conviene repetir la foto.',
          observations: ['Toma una foto con más luz natural y enfocando hojas y sustrato.'],
        },
        careRecommendations: {
          watering: {
            action: 'keep_schedule',
            suggestedIntervalDays: firstPlant.wateringIntervalDays,
            rationale: 'Mantén su calendario actual hasta confirmar la planta.',
          },
          immediateSteps: ['Confirma manualmente qué planta escaneaste o repite la captura.'],
        },
        warnings: ['Confianza por debajo del umbral recomendado (70%).'],
        suggestedNewPlant: null,
      });
    }

    if (scenario === 'matched_healthy') {
      return plantScanResultSchema.parse({
        schemaVersion: '1.0',
        match: {
          status: 'matched',
          plantId: firstPlant.id,
          matchedName: firstPlant.name,
          confidence: 0.92,
          reasoning: 'Patrón de hojas y coloración consistentes con la foto de referencia.',
          alternatives: secondPlant
            ? [{ plantId: secondPlant.id, name: secondPlant.name, confidence: 0.12 }]
            : [],
        },
        healthAssessment: {
          status: 'healthy',
          summary: 'Se ve vigorosa, con hojas firmes y color uniforme.',
          observations: [
            'Sin manchas amarillas ni bordes secos visibles.',
            'No se aprecian signos de plagas en el área enfocada.',
          ],
        },
        careRecommendations: {
          watering: {
            action: 'keep_schedule',
            suggestedIntervalDays: firstPlant.wateringIntervalDays,
            rationale: 'El cuidado actual le sienta muy bien; mantén su frecuencia.',
          },
          immediateSteps: ['Continúa revisando la humedad del sustrato antes de cada riego.'],
        },
        warnings: [],
        suggestedNewPlant: null,
      });
    }

    if (scenario === 'matched_critical') {
      return plantScanResultSchema.parse({
        schemaVersion: '1.0',
        match: {
          status: 'matched',
          plantId: firstPlant.id,
          matchedName: firstPlant.name,
          confidence: 0.84,
          reasoning: 'Silueta y ubicación compatibles con tu planta registrada.',
          alternatives: [],
        },
        healthAssessment: {
          status: 'critical',
          summary: 'Hojas caídas y bordes muy secos; requiere atención pronta.',
          observations: [
            'Posible deshidratación severa o daño en raíces.',
            'Conviene aislarla si detectas manchas o insectos en el envés.',
          ],
        },
        careRecommendations: {
          watering: {
            action: 'water_now',
            suggestedIntervalDays: Math.max(2, firstPlant.wateringIntervalDays - 2),
            rationale: 'Comprueba si el sustrato está completamente seco y rehidrata gradualmente.',
          },
          immediateSteps: [
            'Toca el sustrato: si está seco y duro, realiza un riego profundo con buen drenaje.',
            'Retira hojas completamente secas con tijera limpia.',
            'Revisa el envés de las hojas por posibles plagas.',
          ],
        },
        warnings: ['Si no mejora en 48-72 horas, revisa raíces y posible pudrición o plaga.'],
        suggestedNewPlant: null,
      });
    }

    // Escenario por defecto: matched_attention
    return plantScanResultSchema.parse({
      schemaVersion: '1.0',
      match: {
        status: 'matched',
        plantId: firstPlant.id,
        matchedName: firstPlant.name,
        confidence: 0.87,
        reasoning: 'Forma y coloración de hojas muy similares a la foto de referencia.',
        alternatives: secondPlant
          ? [{ plantId: secondPlant.id, name: secondPlant.name, confidence: 0.14 }]
          : [],
      },
      healthAssessment: {
        status: 'attention',
        summary: 'Se observan bordes amarillentos leves en algunas hojas inferiores.',
        observations: [
          'Posible exceso de riego o drenaje lento en la maceta.',
          'Sin signos evidentes de plagas en la zona enfocada.',
        ],
      },
      careRecommendations: {
        watering: {
          action: 'delay',
          suggestedIntervalDays: firstPlant.wateringIntervalDays + 2,
          rationale: 'Verifica que los primeros 3-5 cm de sustrato estén secos antes de regar.',
        },
        immediateSteps: [
          'Revisa que no quede agua estancada en el plato de la maceta.',
          'Evita sol directo intenso hasta que recupere firmeza.',
        ],
      },
      warnings: [
        'Si las hojas se ablandan o aparece mal olor en el sustrato, revisa las raíces.',
      ],
      suggestedNewPlant: null,
    });
  }
}

/**
 * Punto único de exportación del servicio de IA.
 * En la Fase 4 bastará cambiar esta instancia por la implementación conectada
 * a nuestra mini-API real sin modificar ninguna pantalla.
 */
export const plantScannerService: PlantScannerService = new MockPlantScannerService();

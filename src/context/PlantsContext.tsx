import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { APP_CONFIG } from '@/constants/config';
import type { NewPlantSuggestion } from '@/services/ai/scanSchema';
import {
  cancelWateringReminder,
  scheduleWateringReminder,
} from '@/services/notificationService';
import type {
  NewPlantInput,
  Plant,
  PlantCatalogSummary,
  ScanRecord,
  UpdatePlantInput,
} from '@/types/plant';

function addDaysIso(fromIso: string, days: number): string {
  const date = new Date(fromIso);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function createInitialPlants(): Plant[] {
  const now = new Date();
  const threeDaysAgo = new Date(now);
  threeDaysAgo.setDate(now.getDate() - 3);
  const tenDaysAgo = new Date(now);
  tenDaysAgo.setDate(now.getDate() - 10);

  return [
    {
      id: 'plant-monstera-1',
      name: 'Monstera del salón',
      species: 'Monstera deliciosa',
      location: 'Sala junto a ventana',
      referencePhotoUri: '',
      referencePhotoPath: null,
      wateringIntervalDays: 7,
      sunlight: 'partial_shade',
      careTips: [
        'Luz indirecta brillante; evitar sol directo fuerte.',
        'Regar cuando los primeros 3-5 cm de sustrato estén secos.',
      ],
      lastWateredAt: threeDaysAgo.toISOString(),
      nextWateringAt: addDaysIso(threeDaysAgo.toISOString(), 7),
      healthStatus: 'healthy',
      notes: 'Planta de ejemplo para probar el escáner y el calendario.',
      reminderNotificationId: null,
      ownerId: APP_CONFIG.DEMO_OWNER_ID,
      createdAt: tenDaysAgo.toISOString(),
      updatedAt: threeDaysAgo.toISOString(),
    },
    {
      id: 'plant-potus-2',
      name: 'Potus cocina',
      species: 'Epipremnum aureum',
      location: 'Repisa alta de cocina',
      referencePhotoUri: '',
      referencePhotoPath: null,
      wateringIntervalDays: 5,
      sunlight: 'shade',
      careTips: [
        'Tolera sombra y luz baja; crece más rápido con luz indirecta.',
        'Revisar que la maceta drene bien el exceso de agua.',
      ],
      lastWateredAt: tenDaysAgo.toISOString(),
      nextWateringAt: addDaysIso(tenDaysAgo.toISOString(), 5),
      healthStatus: 'attention',
      notes: 'Riego pendiente (ejemplo de alerta visual).',
      reminderNotificationId: null,
      ownerId: APP_CONFIG.DEMO_OWNER_ID,
      createdAt: tenDaysAgo.toISOString(),
      updatedAt: tenDaysAgo.toISOString(),
    },
  ];
}

export type NewPlantDraft = {
  id: string;
  photoUri: string;
  suggestion: NewPlantSuggestion;
};

type PlantsContextValue = {
  plants: Plant[];
  scans: ScanRecord[];
  catalogSummaries: PlantCatalogSummary[];
  /** Borrador temporal cuando el escáner no reconoce la planta y manda a "Agregar". */
  newPlantDraft: NewPlantDraft | null;
  addPlant: (input: NewPlantInput) => Plant;
  updatePlant: (plantId: string, patch: UpdatePlantInput) => void;
  deletePlant: (plantId: string) => void;
  waterPlant: (plantId: string) => void;
  recordScan: (scan: Omit<ScanRecord, 'id' | 'createdAt'>) => ScanRecord;
  setNewPlantDraft: (draft: NewPlantDraft | null) => void;
};

const PlantsContext = createContext<PlantsContextValue | null>(null);

/**
 * Proveedor de estado en memoria para el MVP (Fase 2).
 *
 * ¿Por qué estructurarlo con estas funciones (`addPlant`, `waterPlant`, `recordScan`)?
 * Porque son exactamente las mismas operaciones que en la Fase 3 conectaremos a
 * Firestore y Storage, sin tener que reescribir las 3 pantallas.
 */
export function PlantsProvider({ children }: { children: ReactNode }) {
  const [plants, setPlants] = useState<Plant[]>(createInitialPlants);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [newPlantDraft, setNewPlantDraft] = useState<NewPlantDraft | null>(null);

  const catalogSummaries = useMemo<PlantCatalogSummary[]>(
    () =>
      plants.map(({ id, name, species, location, wateringIntervalDays, sunlight }) => ({
        id,
        name,
        species,
        location,
        wateringIntervalDays,
        sunlight,
      })),
    [plants]
  );

  function addPlant(input: NewPlantInput): Plant {
    const nowIso = new Date().toISOString();
    const newPlant: Plant = {
      id: `plant-${Date.now()}`,
      ...input,
      referencePhotoPath: null,
      // Al registrar una planta nueva aún no confirmamos el primer riego,
      // por eso nace lista para "Primer riego" hoy.
      lastWateredAt: null,
      nextWateringAt: nowIso,
      reminderNotificationId: null,
      ownerId: APP_CONFIG.DEMO_OWNER_ID,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setPlants((prev) => [newPlant, ...prev]);
    return newPlant;
  }

  function updatePlant(plantId: string, patch: UpdatePlantInput): void {
    const nowIso = new Date().toISOString();
    const target = plants.find((p) => p.id === plantId);
    const nextInterval = patch.wateringIntervalDays ?? target?.wateringIntervalDays ?? 7;
    const baseDate = target?.lastWateredAt ?? nowIso;
    const nextWateringAt = addDaysIso(baseDate, nextInterval);

    setPlants((prev) =>
      prev.map((plant) => {
        if (plant.id !== plantId) return plant;
        return {
          ...plant,
          ...patch,
          wateringIntervalDays: nextInterval,
          nextWateringAt,
          updatedAt: nowIso,
        };
      })
    );

    if (target && (patch.wateringIntervalDays !== undefined || patch.name !== undefined)) {
      void scheduleWateringReminder({
        plantId,
        plantName: patch.name ?? target.name,
        nextWateringIso: nextWateringAt,
        previousNotificationId: target.reminderNotificationId,
      }).then((newNotificationId) => {
        if (!newNotificationId) return;
        setPlants((prev) =>
          prev.map((p) =>
            p.id === plantId ? { ...p, reminderNotificationId: newNotificationId } : p
          )
        );
      });
    }
  }

  function deletePlant(plantId: string): void {
    const target = plants.find((p) => p.id === plantId);
    if (target?.reminderNotificationId) {
      void cancelWateringReminder(target.reminderNotificationId);
    }

    setPlants((prev) => prev.filter((plant) => plant.id !== plantId));
    setScans((prev) => prev.filter((scan) => scan.plantId !== plantId));
  }

  function waterPlant(plantId: string): void {
    const nowIso = new Date().toISOString();
    const target = plants.find((p) => p.id === plantId);
    const nextWateringAt = target
      ? addDaysIso(nowIso, target.wateringIntervalDays)
      : nowIso;

    setPlants((prev) =>
      prev.map((plant) => {
        if (plant.id !== plantId) return plant;
        return {
          ...plant,
          lastWateredAt: nowIso,
          nextWateringAt,
          updatedAt: nowIso,
        };
      })
    );

    if (target) {
      void scheduleWateringReminder({
        plantId,
        plantName: target.name,
        nextWateringIso: nextWateringAt,
        previousNotificationId: target.reminderNotificationId,
      }).then((newNotificationId) => {
        if (!newNotificationId) return;
        setPlants((prev) =>
          prev.map((p) =>
            p.id === plantId ? { ...p, reminderNotificationId: newNotificationId } : p
          )
        );
      });
    }
  }

  function recordScan(scanInput: Omit<ScanRecord, 'id' | 'createdAt'>): ScanRecord {
    const nowIso = new Date().toISOString();
    const savedScan: ScanRecord = {
      ...scanInput,
      id: `scan-${Date.now()}`,
      createdAt: nowIso,
    };

    setScans((prev) => [savedScan, ...prev]);
    setPlants((prev) =>
      prev.map((plant) => {
        if (plant.id !== scanInput.plantId) return plant;
        return {
          ...plant,
          healthStatus: scanInput.healthStatus,
          wateringIntervalDays: scanInput.suggestedIntervalDays,
          nextWateringAt: addDaysIso(
            plant.lastWateredAt ?? nowIso,
            scanInput.suggestedIntervalDays
          ),
          updatedAt: nowIso,
        };
      })
    );

    return savedScan;
  }

  const value: PlantsContextValue = {
    plants,
    scans,
    catalogSummaries,
    newPlantDraft,
    addPlant,
    updatePlant,
    deletePlant,
    waterPlant,
    recordScan,
    setNewPlantDraft,
  };

  return <PlantsContext.Provider value={value}>{children}</PlantsContext.Provider>;
}

export function usePlants(): PlantsContextValue {
  const ctx = useContext(PlantsContext);
  if (!ctx) {
    throw new Error('usePlants debe usarse dentro de un <PlantsProvider>.');
  }
  return ctx;
}

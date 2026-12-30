/**
 * Funciones puras de utilidad para fechas y formato.
 *
 * ¿Por qué ponerlas en `src/utils/`?
 * Son funciones sin React ni UI: entran datos y sale un resultado predecible.
 * Eso las hace ideales para escribir pruebas unitarias (QA) en Jest.
 */

export type WateringStatus = {
  label: string;
  isDueOrOverdue: boolean;
  daysDiff: number;
};

/**
 * Calcula cuántos días faltan (o se pasaron) para el próximo riego.
 */
export function getWateringStatus(nextWateringAt: string | null): WateringStatus {
  if (!nextWateringAt) {
    return { label: 'Sin programar', isDueOrOverdue: false, daysDiff: 0 };
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(nextWateringAt);
  const targetStart = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysDiff = Math.round((targetStart - todayStart) / msPerDay);

  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff);
    return {
      label: overdueDays === 1 ? 'Atrasada 1 día' : `Atrasada ${overdueDays} días`,
      isDueOrOverdue: true,
      daysDiff,
    };
  }

  if (daysDiff === 0) {
    return { label: 'Toca regar hoy', isDueOrOverdue: true, daysDiff: 0 };
  }

  if (daysDiff === 1) {
    return { label: 'Regar mañana', isDueOrOverdue: false, daysDiff: 1 };
  }

  return { label: `En ${daysDiff} días`, isDueOrOverdue: false, daysDiff };
}

export function formatConfidencePercent(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

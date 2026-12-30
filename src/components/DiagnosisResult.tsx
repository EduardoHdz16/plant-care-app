import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { HEALTH_STATUS_LABELS, SUNLIGHT_LABELS } from '@/constants/config';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PlantScanResult } from '@/services/ai/scanSchema';
import type { PlantCatalogSummary } from '@/types/plant';
import { formatConfidencePercent } from '@/utils/dateUtils';

const WATERING_ACTION_LABELS = {
  water_now: 'Regar ahora',
  keep_schedule: 'Mantener calendario',
  delay: 'Retrasar riego',
} as const;

type DiagnosisResultProps = {
  result: PlantScanResult;
  registeredPlants: PlantCatalogSummary[];
  onSaveScan: (plantId: string) => void;
  onQuickSaveNewPlant: () => void;
  onEditNewPlant: () => void;
  isSaved: boolean;
};

/**
 * Componente visual dedicado a renderizar el JSON validado del escáner.
 * Mantiene `scanner.tsx` corto y fácil de leer o probar en QA.
 */
export function DiagnosisResult({
  result,
  registeredPlants,
  onSaveScan,
  onQuickSaveNewPlant,
  onEditNewPlant,
  isSaved,
}: DiagnosisResultProps) {
  const theme = useTheme();
  const [manualPlantId, setManualPlantId] = useState<string | null>(
    result.match.plantId ?? registeredPlants[0]?.id ?? null
  );

  const confidencePercent = Math.round(result.match.confidence * 100);

  const matchBadge =
    result.match.status === 'matched'
      ? { label: 'Coincidencia confirmada', bg: theme.healthySoft, fg: theme.healthy }
      : result.match.status === 'low_confidence'
        ? { label: 'Baja confianza', bg: theme.attentionSoft, fg: theme.attention }
        : { label: 'Nueva planta identificada', bg: theme.accentSoft, fg: theme.accent };

  const healthColors =
    result.healthAssessment.status === 'healthy'
      ? { bg: theme.healthySoft, fg: theme.healthy }
      : result.healthAssessment.status === 'attention'
        ? { bg: theme.attentionSoft, fg: theme.attention }
        : { bg: theme.criticalSoft, fg: theme.critical };

  const targetPlantId =
    result.match.status === 'matched' ? result.match.plantId : manualPlantId;

  return (
    <View style={styles.wrapper}>
      {/* 1. Coincidencia + confianza */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}>
        <View style={styles.rowBetween}>
          <ThemedText type="smallBold" style={styles.cardTitle}>
            Identificación
          </ThemedText>
          <View style={[styles.badge, { backgroundColor: matchBadge.bg }]}>
            <ThemedText style={[styles.badgeText, { color: matchBadge.fg }]}>
              {matchBadge.label}
            </ThemedText>
          </View>
        </View>

        {result.match.matchedName && (
          <ThemedText type="subtitle">{result.match.matchedName}</ThemedText>
        )}

        {result.match.status === 'no_match' && result.suggestedNewPlant && (
          <View style={[styles.identifiedBox, { backgroundColor: theme.background }]}>
            <ThemedText type="subtitle">{result.suggestedNewPlant.suggestedName}</ThemedText>
            {result.suggestedNewPlant.species && (
              <ThemedText type="small" themeColor="textSecondary">
                {result.suggestedNewPlant.species}
              </ThemedText>
            )}
            <View style={styles.chipsRow}>
              <View style={[styles.infoChip, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText style={styles.infoChipText}>
                  Luz: {SUNLIGHT_LABELS[result.suggestedNewPlant.sunlight]}
                </ThemedText>
              </View>
              <View style={[styles.infoChip, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText style={styles.infoChipText}>
                  Riego: cada {result.suggestedNewPlant.wateringIntervalDays} días
                </ThemedText>
              </View>
            </View>
            {result.suggestedNewPlant.careTips.map((tip, idx) => (
              <View key={`${idx}-${tip}`} style={styles.bulletRow}>
                <ThemedText style={{ color: theme.accent }}>•</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.bulletText}>
                  {tip}
                </ThemedText>
              </View>
            ))}
          </View>
        )}

        <View style={styles.confidenceBlock}>
          <View style={styles.rowBetween}>
            <ThemedText type="small" themeColor="textSecondary">
              Confianza del modelo
            </ThemedText>
            <ThemedText type="smallBold">
              {formatConfidencePercent(result.match.confidence)}
            </ThemedText>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.backgroundSelected }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(4, Math.min(100, confidencePercent))}%`,
                  backgroundColor: matchBadge.fg,
                },
              ]}
            />
          </View>
        </View>

        <ThemedText type="small" themeColor="textSecondary">
          {result.match.reasoning}
        </ThemedText>

        {result.match.status === 'low_confidence' && registeredPlants.length > 0 && (
          <View style={styles.manualBlock}>
            <ThemedText type="smallBold">Confirma manualmente qué planta es:</ThemedText>
            <View style={styles.chipsRow}>
              {registeredPlants.map((plant) => {
                const selected = plant.id === manualPlantId;
                return (
                  <Pressable
                    key={plant.id}
                    onPress={() => setManualPlantId(plant.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.accent : theme.backgroundSelected,
                      },
                    ]}>
                    <ThemedText
                      style={[
                        styles.chipText,
                        { color: selected ? theme.accentText : theme.text },
                      ]}>
                      {plant.name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>

      {/* 2. Estado de salud + recomendaciones */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}>
        <View style={styles.rowBetween}>
          <ThemedText type="smallBold" style={styles.cardTitle}>
            Diagnóstico visual
          </ThemedText>
          <View style={[styles.badge, { backgroundColor: healthColors.bg }]}>
            <ThemedText style={[styles.badgeText, { color: healthColors.fg }]}>
              {HEALTH_STATUS_LABELS[result.healthAssessment.status]}
            </ThemedText>
          </View>
        </View>

        <ThemedText type="smallBold">{result.healthAssessment.summary}</ThemedText>

        {result.healthAssessment.observations.map((obs, idx) => (
          <View key={`${idx}-${obs}`} style={styles.bulletRow}>
            <ThemedText style={{ color: theme.accent }}>•</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.bulletText}>
              {obs}
            </ThemedText>
          </View>
        ))}

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.wateringBox}>
          <View style={styles.rowStart}>
            <SymbolView
              name={{ ios: 'drop.fill', android: 'water_drop', web: 'water_drop' }}
              size={16}
              tintColor={theme.accent}
            />
            <ThemedText type="smallBold">
              Riego: {WATERING_ACTION_LABELS[result.careRecommendations.watering.action]} (c/
              {result.careRecommendations.watering.suggestedIntervalDays} días)
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {result.careRecommendations.watering.rationale}
          </ThemedText>
        </View>

        {result.careRecommendations.immediateSteps.length > 0 && (
          <View style={styles.stepsBlock}>
            <ThemedText type="smallBold">Pasos recomendados:</ThemedText>
            {result.careRecommendations.immediateSteps.map((step, idx) => (
              <View key={`${idx}-${step}`} style={styles.bulletRow}>
                <ThemedText style={{ color: theme.accent }}>✓</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.bulletText}>
                  {step}
                </ThemedText>
              </View>
            ))}
          </View>
        )}

        {result.warnings.length > 0 && (
          <View style={[styles.warningBox, { backgroundColor: theme.attentionSoft }]}>
            {result.warnings.map((warning, idx) => (
              <ThemedText
                key={`${idx}-${warning}`}
                style={[styles.warningText, { color: theme.attention }]}>
                ⚠ {warning}
              </ThemedText>
            ))}
          </View>
        )}
      </View>

      {/* 3. Acción principal */}
      {result.match.status === 'no_match' && result.suggestedNewPlant ? (
        <View style={styles.newPlantActions}>
          <Pressable
            disabled={isSaved}
            onPress={onQuickSaveNewPlant}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: isSaved ? theme.backgroundSelected : theme.accent },
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={{
                ios: isSaved ? 'checkmark.circle.fill' : 'plus.circle.fill',
                android: isSaved ? 'check_circle' : 'add_circle',
                web: isSaved ? 'check_circle' : 'add_circle',
              }}
              size={18}
              tintColor={isSaved ? theme.textSecondary : theme.accentText}
            />
            <ThemedText
              style={[
                styles.primaryButtonText,
                { color: isSaved ? theme.textSecondary : theme.accentText },
              ]}>
              {isSaved ? 'Guardada en Mis Plantas' : 'Guardar en Mis Plantas y recordar riego'}
            </ThemedText>
          </Pressable>

          {!isSaved && (
            <Pressable
              onPress={onEditNewPlant}
              style={({ pressed }) => [
                styles.secondaryActionButton,
                { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                size={16}
                tintColor={theme.text}
              />
              <ThemedText type="smallBold">Editar datos antes de guardar</ThemedText>
            </Pressable>
          )}
        </View>
      ) : (
        targetPlantId && (
          <Pressable
            disabled={isSaved}
            onPress={() => onSaveScan(targetPlantId)}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: isSaved ? theme.backgroundSelected : theme.accent,
              },
              pressed && styles.pressed,
            ]}>
            <SymbolView
              name={{
                ios: isSaved ? 'checkmark.circle.fill' : 'tray.and.arrow.down.fill',
                android: isSaved ? 'check_circle' : 'save',
                web: isSaved ? 'check_circle' : 'save',
              }}
              size={18}
              tintColor={isSaved ? theme.textSecondary : theme.accentText}
            />
            <ThemedText
              style={[
                styles.primaryButtonText,
                { color: isSaved ? theme.textSecondary : theme.accentText },
              ]}>
              {isSaved ? 'Escaneo guardado en historial' : 'Guardar escaneo y actualizar cuidado'}
            </ThemedText>
          </Pressable>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.three,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  cardTitle: {
    fontSize: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  confidenceBlock: {
    gap: 6,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  manualBlock: {
    marginTop: Spacing.one,
    gap: Spacing.two,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  bulletText: {
    flex: 1,
    lineHeight: 19,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.one,
  },
  wateringBox: {
    gap: 4,
  },
  stepsBlock: {
    gap: 4,
  },
  warningBox: {
    padding: Spacing.two + 2,
    borderRadius: 12,
    gap: 4,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  identifiedBox: {
    padding: Spacing.three,
    borderRadius: 14,
    gap: 6,
  },
  infoChip: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 5,
    borderRadius: 999,
  },
  infoChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  newPlantActions: {
    gap: Spacing.two,
  },
  secondaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
  },
});

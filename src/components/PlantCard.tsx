import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WaterButton } from '@/components/WaterButton';
import { HEALTH_STATUS_LABELS, SUNLIGHT_LABELS } from '@/constants/config';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HealthStatus, Plant, SunlightLevel } from '@/types/plant';
import { getWateringStatus } from '@/utils/dateUtils';

type PlantCardProps = {
  plant: Plant;
  onWaterConfirm: (plantId: string) => void;
  onEarlyWaterPress: (plant: Plant, startAnimation: () => void) => void;
  onEdit: (plant: Plant) => void;
  onDelete: (plant: Plant) => void;
};

function getSunlightIcon(level: SunlightLevel) {
  switch (level) {
    case 'full_sun':
      return { ios: 'sun.max.fill', android: 'wb_sunny', web: 'wb_sunny' } as const;
    case 'partial_shade':
      return { ios: 'cloud.sun.fill', android: 'partly_cloudy_day', web: 'partly_cloudy_day' } as const;
    case 'shade':
      return { ios: 'cloud.fill', android: 'cloud', web: 'cloud' } as const;
  }
}

function getSunlightColors(
  level: SunlightLevel,
  theme: ReturnType<typeof useTheme>
): { bg: string; fg: string } {
  switch (level) {
    case 'full_sun':
      return { bg: theme.sunBg, fg: theme.sunFg };
    case 'partial_shade':
      return { bg: theme.partialShadeBg, fg: theme.partialShadeFg };
    case 'shade':
      return { bg: theme.shadeBg, fg: theme.shadeFg };
  }
}

function getHealthColors(
  status: HealthStatus,
  theme: ReturnType<typeof useTheme>
): { bg: string; fg: string } {
  switch (status) {
    case 'healthy':
      return { bg: theme.healthySoft, fg: theme.healthy };
    case 'attention':
      return { bg: theme.attentionSoft, fg: theme.attention };
    case 'critical':
      return { bg: theme.criticalSoft, fg: theme.critical };
    default:
      return { bg: theme.backgroundSelected, fg: theme.textSecondary };
  }
}

export function PlantCard({
  plant,
  onWaterConfirm,
  onEarlyWaterPress,
  onEdit,
  onDelete,
}: PlantCardProps) {
  const theme = useTheme();
  const watering = getWateringStatus(plant.nextWateringAt);
  const isFirstWatering = plant.lastWateredAt === null;
  const healthColors = getHealthColors(plant.healthStatus, theme);
  const sunlightColors = getSunlightColors(plant.sunlight, theme);
  const sunlightIcon = getSunlightIcon(plant.sunlight);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      <View style={styles.topRow}>
        {plant.referencePhotoUri ? (
          <Image
            source={{ uri: plant.referencePhotoUri }}
            style={styles.photo}
            contentFit="cover"
          />
        ) : (
          <View style={[styles.photoPlaceholder, { backgroundColor: theme.accentSoft }]}>
            <SymbolView
              name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
              size={30}
              tintColor={theme.accent}
            />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.titleRow}>
            <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
              {plant.name}
            </ThemedText>
            <View style={[styles.badge, { backgroundColor: healthColors.bg }]}>
              <ThemedText style={[styles.badgeText, { color: healthColors.fg }]}>
                {HEALTH_STATUS_LABELS[plant.healthStatus]}
              </ThemedText>
            </View>
          </View>

          {plant.species && (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {plant.species}
            </ThemedText>
          )}

          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {plant.location || 'Sin ubicación'}
          </ThemedText>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.metaChip, { backgroundColor: sunlightColors.bg }]}>
          <SymbolView name={sunlightIcon} size={14} tintColor={sunlightColors.fg} />
          <ThemedText style={[styles.metaText, { color: sunlightColors.fg }]}>
            {SUNLIGHT_LABELS[plant.sunlight]}
          </ThemedText>
        </View>

        <View
          style={[
            styles.metaChip,
            {
              backgroundColor: watering.isDueOrOverdue
                ? theme.attentionSoft
                : theme.waterSoft,
            },
          ]}>
          <SymbolView
            name={{ ios: 'drop.fill', android: 'water_drop', web: 'water_drop' }}
            size={14}
            tintColor={watering.isDueOrOverdue ? theme.attention : theme.waterMutedText}
          />
          <ThemedText
            style={[
              styles.metaText,
              {
                color: watering.isDueOrOverdue ? theme.attention : theme.waterMutedText,
              },
            ]}>
            {isFirstWatering ? 'Primer riego pendiente' : watering.label} (c/
            {plant.wateringIntervalDays}d)
          </ThemedText>
        </View>
      </View>

      {plant.careTips[0] && (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          Consejo: {plant.careTips[0]}
        </ThemedText>
      )}

      <View style={[styles.actionsRow, { borderTopColor: theme.border }]}>
        <WaterButton
          isDue={watering.isDueOrOverdue}
          isFirstWatering={isFirstWatering}
          onConfirmWater={() => onWaterConfirm(plant.id)}
          onEarlyWaterPress={(startAnimation) => onEarlyWaterPress(plant, startAnimation)}
        />

        <Pressable
          onPress={() => onEdit(plant)}
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}
          accessibilityLabel={`Editar ${plant.name}`}>
          <SymbolView
            name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
            size={16}
            tintColor={theme.text}
          />
        </Pressable>

        <Pressable
          onPress={() => onDelete(plant)}
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: theme.criticalSoft },
            pressed && styles.pressed,
          ]}
          accessibilityLabel={`Eliminar ${plant.name}`}>
          <SymbolView
            name={{ ios: 'trash', android: 'delete', web: 'delete' }}
            size={16}
            tintColor={theme.critical}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  topRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'center',
  },
  photo: {
    width: 68,
    height: 68,
    borderRadius: 16,
  },
  photoPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});

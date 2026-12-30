import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EditPlantModal } from '@/components/EditPlantModal';
import { OfflineBanner } from '@/components/OfflineBanner';
import { PlantCard } from '@/components/PlantCard';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { usePlants } from '@/context/PlantsContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTheme } from '@/hooks/use-theme';
import type { Plant } from '@/types/plant';
import { getWateringStatus } from '@/utils/dateUtils';

export default function PlantsScreen() {
  const theme = useTheme();
  const { plants, waterPlant, updatePlant, deletePlant } = usePlants();
  const { isOffline } = useNetworkStatus();
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);

  const dueCount = plants.filter(
    (plant) => getWateringStatus(plant.nextWateringAt).isDueOrOverdue
  ).length;

  function handleEarlyWaterPress(plant: Plant, startAnimation: () => void) {
    const watering = getWateringStatus(plant.nextWateringAt);
    Alert.alert(
      'Aún no le toca riego',
      `Ya regaste "${plant.name}" recientemente (próximo riego: ${watering.label.toLowerCase()}).\n\nEl exceso de agua ahoga las raíces y puede provocar pudrición. Solo riega antes si el sustrato está completamente seco.`,
      [
        { text: 'Esperar', style: 'cancel' },
        {
          text: 'Regar igual',
          style: 'destructive',
          onPress: startAnimation,
        },
      ]
    );
  }

  function confirmDelete(plant: Plant) {
    Alert.alert(
      'Eliminar planta',
      `¿Seguro que quieres eliminar "${plant.name}" y su historial de escaneos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deletePlant(plant.id),
        },
      ]
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/*
          Usamos FlatList en lugar de `.map()` dentro de ScrollView porque
          FlatList virtualiza los elementos: solo renderiza las tarjetas visibles,
          cuidando memoria y fluidez cuando la colección crece.
        */}
        <FlatList
          data={plants}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.three }} />}
          ListHeaderComponent={
            <View style={styles.header}>
              <View style={styles.titleBlock}>
                <ThemedText type="subtitle">Mis Plantas</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {plants.length === 1
                    ? '1 planta registrada'
                    : `${plants.length} plantas registradas`}
                  {dueCount > 0 ? ` · ${dueCount} por regar` : ' · Todo al día'}
                </ThemedText>
              </View>

              {isOffline && <OfflineBanner />}
            </View>
          }
          renderItem={({ item }) => (
            <PlantCard
              plant={item}
              onWaterConfirm={waterPlant}
              onEarlyWaterPress={handleEarlyWaterPress}
              onEdit={setEditingPlant}
              onDelete={confirmDelete}
            />
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyState,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
                <SymbolView
                  name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
                  size={34}
                  tintColor={theme.accent}
                />
              </View>
              <ThemedText type="smallBold" style={styles.emptyTitle}>
                Aún no tienes plantas registradas
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.emptySubtitle}>
                Toma una foto en Agregar y la IA te ayudará a llenar sus cuidados automáticamente.
              </ThemedText>
              <Pressable
                onPress={() => router.navigate('/add')}
                style={[styles.emptyButton, { backgroundColor: theme.accent }]}>
                <ThemedText style={[styles.emptyButtonText, { color: theme.accentText }]}>
                  Agregar mi primera planta
                </ThemedText>
              </Pressable>
            </View>
          }
        />

        <EditPlantModal
          plant={editingPlant}
          onClose={() => setEditingPlant(null)}
          onSave={updatePlant}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  listContent: {
    padding: Spacing.three,
    paddingBottom: 110,
  },
  header: {
    gap: Spacing.three,
    marginBottom: Spacing.three,
  },
  titleBlock: {
    gap: 2,
  },
  emptyState: {
    marginTop: Spacing.five,
    borderRadius: 22,
    borderWidth: 1,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two + 2,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyButton: {
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 14,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DiagnosisResult } from '@/components/DiagnosisResult';
import { OfflineBanner } from '@/components/OfflineBanner';
import { StatusBanner } from '@/components/StatusBanner';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HEALTH_STATUS_LABELS } from '@/constants/config';
import { Spacing } from '@/constants/theme';
import { usePlants } from '@/context/PlantsContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTheme } from '@/hooks/use-theme';
import { plantScannerService } from '@/services/ai/mockScanner';
import type { PlantScanResult } from '@/services/ai/scanSchema';
import type { MockScenario } from '@/services/ai/scannerService';
import { pickPlantPhotoFromLibrary, takePlantPhoto } from '@/services/imageService';
import { formatConfidencePercent } from '@/utils/dateUtils';

const QA_SCENARIOS: { id: MockScenario; label: string }[] = [
  { id: 'matched_attention', label: 'Atención' },
  { id: 'matched_healthy', label: 'Saludable' },
  { id: 'matched_critical', label: 'Crítica' },
  { id: 'low_confidence', label: 'Baja confianza' },
  { id: 'no_match', label: 'No registrada' },
  { id: 'network_error', label: 'Error de red' },
];

export default function ScannerScreen() {
  const theme = useTheme();
  const { plants, scans, catalogSummaries, addPlant, recordScan, setNewPlantDraft } = usePlants();
  const { isOffline } = useNetworkStatus();

  const [photoUri, setPhotoUri] = useState('');
  const [selectedScenario, setSelectedScenario] = useState<MockScenario>('matched_attention');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState<PlantScanResult | null>(null);
  const [isCurrentScanSaved, setIsCurrentScanSaved] = useState(false);

  const [scanError, setScanError] = useState<string | null>(null);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handlePickImage(source: 'camera' | 'library') {
    setPermissionMessage(null);
    setScanError(null);
    setSuccessMessage(null);

    const result =
      source === 'camera' ? await takePlantPhoto() : await pickPlantPhotoFromLibrary();

    if (result.status === 'permission_denied') {
      setPermissionMessage(result.message);
      return;
    }

    if (result.status === 'success') {
      setPhotoUri(result.uri);
      setScanResult(null);
      setIsCurrentScanSaved(false);
    }
  }

  async function handleScan() {
    if (!photoUri) {
      setScanError('Primero toma o elige una foto para analizar.');
      return;
    }

    if (isOffline) {
      setScanError('Sin conexión. Necesitas internet para analizar la foto.');
      return;
    }

    setIsAnalyzing(true);
    setScanError(null);
    setSuccessMessage(null);
    setScanResult(null);
    setIsCurrentScanSaved(false);

    try {
      const result = await plantScannerService.scanPlant({
        photoUri,
        registeredPlants: catalogSummaries,
        mockScenario: selectedScenario,
      });
      setScanResult(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo analizar la imagen. Intenta de nuevo.';
      setScanError(message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleSaveScan(plantId: string) {
    if (!scanResult || isCurrentScanSaved) return;

    const matchedPlant = plants.find((p) => p.id === plantId);

    recordScan({
      plantId,
      photoUri,
      matchedConfidence: scanResult.match.confidence,
      healthStatus: scanResult.healthAssessment.status,
      summary: scanResult.healthAssessment.summary,
      observations: scanResult.healthAssessment.observations,
      immediateSteps: scanResult.careRecommendations.immediateSteps,
      suggestedIntervalDays: scanResult.careRecommendations.watering.suggestedIntervalDays,
      aiSource: plantScannerService.source,
    });

    setIsCurrentScanSaved(true);
    setSuccessMessage(
      `Escaneo guardado en ${matchedPlant?.name ?? 'tu planta'}. Su salud y calendario fueron actualizados.`
    );
  }

  function handleQuickSaveNewPlant() {
    if (!scanResult?.suggestedNewPlant || isCurrentScanSaved) return;

    const suggestion = scanResult.suggestedNewPlant;
    addPlant({
      name: suggestion.suggestedName,
      species: suggestion.species,
      location: '',
      referencePhotoUri: photoUri,
      wateringIntervalDays: suggestion.wateringIntervalDays,
      sunlight: suggestion.sunlight,
      healthStatus: suggestion.healthStatus,
      careTips: suggestion.careTips,
      notes: suggestion.notes,
    });

    setIsCurrentScanSaved(true);
    setSuccessMessage(
      `¡${suggestion.suggestedName} guardada! Te recordaré cuidarla cada ${suggestion.wateringIntervalDays} días.`
    );
  }

  function handleEditNewPlant() {
    if (!scanResult?.suggestedNewPlant) return;

    setNewPlantDraft({
      id: `draft-${Date.now()}`,
      photoUri,
      suggestion: scanResult.suggestedNewPlant,
    });
    router.navigate('/add');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <ThemedText type="subtitle">Escáner de Plantas</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Identifica cuál de tus plantas es, revisa su salud y recibe sugerencias de cuidado.
            </ThemedText>
          </View>

          {isOffline && (
            <OfflineBanner message="Sin conexión. El escáner necesita internet para comparar tu foto." />
          )}

          {scanError && (
            <StatusBanner
              tone="error"
              message={scanError}
              onDismiss={() => setScanError(null)}
            />
          )}

          {permissionMessage && (
            <StatusBanner
              tone="warning"
              message={permissionMessage}
              onDismiss={() => setPermissionMessage(null)}
            />
          )}

          {successMessage && (
            <StatusBanner
              tone="success"
              message={successMessage}
              onDismiss={() => setSuccessMessage(null)}
            />
          )}

          {/* Captura / selección de foto */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.preview} contentFit="cover" />
            ) : (
              <View style={[styles.previewPlaceholder, { backgroundColor: theme.accentSoft }]}>
                <SymbolView
                  name={{
                    ios: 'camera.viewfinder',
                    android: 'document_scanner',
                    web: 'document_scanner',
                  }}
                  size={40}
                  tintColor={theme.accent}
                />
                <ThemedText type="small" style={{ color: theme.accent }}>
                  Toma o elige una foto para diagnosticar
                </ThemedText>
              </View>
            )}

            <View style={styles.photoButtons}>
              <Pressable
                onPress={() => handlePickImage('camera')}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  { backgroundColor: theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <SymbolView
                  name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
                  size={16}
                  tintColor={theme.text}
                />
                <ThemedText type="smallBold">Cámara</ThemedText>
              </Pressable>

              <Pressable
                onPress={() => handlePickImage('library')}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  { backgroundColor: theme.backgroundSelected },
                  pressed && styles.pressed,
                ]}>
                <SymbolView
                  name={{ ios: 'photo', android: 'photo_library', web: 'photo_library' }}
                  size={16}
                  tintColor={theme.text}
                />
                <ThemedText type="smallBold">Galería</ThemedText>
              </Pressable>
            </View>

            {plantScannerService.source === 'mock' && (
              <View style={styles.qaBox}>
                <ThemedText type="small" themeColor="textSecondary">
                  Escenario de prueba QA (solo en modo mock):
                </ThemedText>
                <View style={styles.chipsRow}>
                  {QA_SCENARIOS.map((scenario) => {
                    const selected = scenario.id === selectedScenario;
                    return (
                      <Pressable
                        key={scenario.id}
                        onPress={() => setSelectedScenario(scenario.id)}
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
                          {scenario.label}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            <Pressable
              disabled={isAnalyzing || !photoUri || isOffline}
              onPress={handleScan}
              style={({ pressed }) => [
                styles.analyzeButton,
                {
                  backgroundColor:
                    !photoUri || isOffline ? theme.backgroundSelected : theme.accent,
                },
                pressed && styles.pressed,
              ]}>
              {isAnalyzing ? (
                <ActivityIndicator size="small" color={theme.accentText} />
              ) : (
                <SymbolView
                  name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                  size={17}
                  tintColor={!photoUri || isOffline ? theme.textSecondary : theme.accentText}
                />
              )}
              <ThemedText
                style={[
                  styles.analyzeButtonText,
                  {
                    color: !photoUri || isOffline ? theme.textSecondary : theme.accentText,
                  },
                ]}>
                {isAnalyzing ? 'Analizando imagen...' : 'Analizar planta'}
              </ThemedText>
            </Pressable>
          </View>

          {scanResult && (
            <DiagnosisResult
              result={scanResult}
              registeredPlants={catalogSummaries}
              onSaveScan={handleSaveScan}
              onQuickSaveNewPlant={handleQuickSaveNewPlant}
              onEditNewPlant={handleEditNewPlant}
              isSaved={isCurrentScanSaved}
            />
          )}

          {/* Historial reciente de la sesión */}
          {scans.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <ThemedText type="smallBold" style={styles.sectionTitle}>
                Escaneos recientes ({scans.length})
              </ThemedText>
              {scans.slice(0, 3).map((scan) => {
                const plantName =
                  plants.find((p) => p.id === scan.plantId)?.name ?? 'Planta eliminada';
                return (
                  <View
                    key={scan.id}
                    style={[styles.historyRow, { borderTopColor: theme.border }]}>
                    <ThemedText type="smallBold">{plantName}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {HEALTH_STATUS_LABELS[scan.healthStatus]} ·{' '}
                      {formatConfidencePercent(scan.matchedConfidence)} · {scan.aiSource}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: 120,
    gap: Spacing.three,
  },
  header: {
    gap: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  preview: {
    width: '100%',
    height: 210,
    borderRadius: 16,
  },
  previewPlaceholder: {
    width: '100%',
    height: 170,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  photoButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  qaBox: {
    gap: Spacing.two,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  analyzeButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 15,
  },
  historyRow: {
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  pressed: {
    opacity: 0.8,
  },
});

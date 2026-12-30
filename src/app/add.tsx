import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/OfflineBanner';
import { StatusBanner } from '@/components/StatusBanner';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HEALTH_STATUS_LABELS, SUNLIGHT_LABELS } from '@/constants/config';
import { Spacing } from '@/constants/theme';
import { usePlants, type NewPlantDraft } from '@/context/PlantsContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTheme } from '@/hooks/use-theme';
import { plantScannerService } from '@/services/ai/mockScanner';
import { pickPlantPhotoFromLibrary, takePlantPhoto } from '@/services/imageService';
import type { HealthStatus, SunlightLevel } from '@/types/plant';
import { formatConfidencePercent } from '@/utils/dateUtils';

const SUNLIGHT_OPTIONS: SunlightLevel[] = ['full_sun', 'partial_shade', 'shade'];
const HEALTH_OPTIONS: Exclude<HealthStatus, 'unknown'>[] = ['healthy', 'attention', 'critical'];

export default function AddPlantScreen() {
  const { addPlant, newPlantDraft, setNewPlantDraft } = usePlants();

  // Patrón React 19 (sin `useEffect`): cuando llega un borrador nuevo desde el
  // Escáner, el `key` remonta el formulario con los valores iniciales precargados.
  return (
    <AddPlantForm
      key={newPlantDraft?.id ?? 'manual'}
      initialDraft={newPlantDraft}
      onAddPlant={addPlant}
      onClearDraft={() => setNewPlantDraft(null)}
    />
  );
}

function AddPlantForm({
  initialDraft,
  onAddPlant,
  onClearDraft,
}: {
  initialDraft: NewPlantDraft | null;
  onAddPlant: ReturnType<typeof usePlants>['addPlant'];
  onClearDraft: () => void;
}) {
  const theme = useTheme();
  const { isOffline } = useNetworkStatus();

  const [photoUri, setPhotoUri] = useState<string>(initialDraft?.photoUri ?? '');
  const [name, setName] = useState(initialDraft?.suggestion.suggestedName ?? '');
  const [species, setSpecies] = useState(initialDraft?.suggestion.species ?? '');
  const [location, setLocation] = useState('');
  const [intervalText, setIntervalText] = useState(
    initialDraft ? String(initialDraft.suggestion.wateringIntervalDays) : '7'
  );
  const [sunlight, setSunlight] = useState<SunlightLevel>(
    initialDraft?.suggestion.sunlight ?? 'partial_shade'
  );
  const [healthStatus, setHealthStatus] = useState<Exclude<HealthStatus, 'unknown'>>(
    initialDraft?.suggestion.healthStatus ?? 'healthy'
  );
  const [careTipsText, setCareTipsText] = useState(
    initialDraft ? initialDraft.suggestion.careTips.join('\n') : ''
  );
  const [notes, setNotes] = useState(initialDraft?.suggestion.notes ?? '');

  const [aiConfidence, setAiConfidence] = useState<number | null>(
    initialDraft?.suggestion.confidence ?? null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [simulateError, setSimulateError] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [permissionMessage, setPermissionMessage] = useState<string | null>(null);

  function applySuggestion(suggestion: {
    suggestedName: string;
    species: string | null;
    confidence: number;
    wateringIntervalDays: number;
    sunlight: SunlightLevel;
    healthStatus: Exclude<HealthStatus, 'unknown'>;
    careTips: string[];
    notes: string;
  }) {
    setName(suggestion.suggestedName);
    setSpecies(suggestion.species ?? '');
    setIntervalText(String(suggestion.wateringIntervalDays));
    setSunlight(suggestion.sunlight);
    setHealthStatus(suggestion.healthStatus);
    setCareTipsText(suggestion.careTips.join('\n'));
    setNotes(suggestion.notes);
    setAiConfidence(suggestion.confidence);
    setAiError(null);
    setFormError(null);
  }

  async function handlePickImage(source: 'camera' | 'library') {
    setPermissionMessage(null);
    setAiError(null);
    setFormError(null);

    const result =
      source === 'camera' ? await takePlantPhoto() : await pickPlantPhotoFromLibrary();

    if (result.status === 'permission_denied') {
      setPermissionMessage(result.message);
      return;
    }

    if (result.status === 'success') {
      setPhotoUri(result.uri);
      setAiConfidence(null);
    }
  }

  async function handleAnalyzeWithAi() {
    if (!photoUri) {
      setAiError('Primero toma o elige una foto de tu planta.');
      return;
    }

    if (isOffline) {
      setAiError('Sin conexión. Puedes llenar los datos manualmente mientras tanto.');
      return;
    }

    setIsAnalyzing(true);
    setAiError(null);

    try {
      const suggestion = await plantScannerService.identifyNewPlant({
        photoUri,
        mockScenario: simulateError ? 'network_error' : undefined,
      });
      applySuggestion(suggestion);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos analizar la foto. Intenta de nuevo o llena los campos manualmente.';
      setAiError(message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function resetForm() {
    setPhotoUri('');
    setName('');
    setSpecies('');
    setLocation('');
    setIntervalText('7');
    setSunlight('partial_shade');
    setHealthStatus('healthy');
    setCareTipsText('');
    setNotes('');
    setAiConfidence(null);
    setAiError(null);
    setFormError(null);
    setPermissionMessage(null);
  }

  function handleSave() {
    const trimmedName = name.trim();
    const parsedDays = Number.parseInt(intervalText, 10);

    if (!trimmedName) {
      setFormError('Escribe un nombre para tu planta antes de guardar.');
      return;
    }

    if (Number.isNaN(parsedDays) || parsedDays < 1 || parsedDays > 90) {
      setFormError('Los días entre riegos deben ser un número entre 1 y 90.');
      return;
    }

    const careTips = careTipsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    onAddPlant({
      name: trimmedName,
      species: species.trim() || null,
      location: location.trim(),
      referencePhotoUri: photoUri,
      wateringIntervalDays: parsedDays,
      sunlight,
      healthStatus,
      careTips,
      notes: notes.trim(),
    });

    onClearDraft();
    resetForm();
    router.navigate('/');
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <ThemedText type="subtitle">Agregar Planta</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Toma una foto, deja que la IA pre-llene los cuidados y edita lo que gustes.
              </ThemedText>
            </View>

            {isOffline && (
              <OfflineBanner message="Sin conexión. La IA no está disponible, pero puedes registrar tu planta manualmente." />
            )}

            {aiError && (
              <StatusBanner
                tone="error"
                message={aiError}
                onDismiss={() => setAiError(null)}
              />
            )}

            {permissionMessage && (
              <StatusBanner
                tone="warning"
                message={permissionMessage}
                onDismiss={() => setPermissionMessage(null)}
              />
            )}

            {/* 1. Bloque de foto */}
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
                    name={{ ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' }}
                    size={36}
                    tintColor={theme.accent}
                  />
                  <ThemedText type="small" style={{ color: theme.accent }}>
                    Agrega una foto de referencia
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

              <Pressable
                disabled={isAnalyzing || !photoUri || isOffline}
                onPress={handleAnalyzeWithAi}
                style={({ pressed }) => [
                  styles.aiButton,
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
                    styles.aiButtonText,
                    {
                      color: !photoUri || isOffline ? theme.textSecondary : theme.accentText,
                    },
                  ]}>
                  {isAnalyzing ? 'Analizando planta...' : 'Analizar con IA (auto-rellenar)'}
                </ThemedText>
              </Pressable>

              {plantScannerService.source === 'mock' && (
                <Pressable
                  onPress={() => setSimulateError((prev) => !prev)}
                  style={styles.qaToggleRow}>
                  <SymbolView
                    name={{
                      ios: simulateError ? 'checkmark.square.fill' : 'square',
                      android: simulateError ? 'check_box' : 'check_box_outline_blank',
                      web: simulateError ? 'check_box' : 'check_box_outline_blank',
                    }}
                    size={18}
                    tintColor={simulateError ? theme.critical : theme.textSecondary}
                  />
                  <ThemedText type="small" themeColor="textSecondary">
                    QA (mock): simular error de red al analizar
                  </ThemedText>
                </Pressable>
              )}
            </View>

            {aiConfidence !== null && (
              <View style={[styles.aiBanner, { backgroundColor: theme.healthySoft }]}>
                <SymbolView
                  name={{ ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' }}
                  size={16}
                  tintColor={theme.healthy}
                />
                <ThemedText style={[styles.aiBannerText, { color: theme.healthy }]}>
                  Datos sugeridos por IA ({formatConfidencePercent(aiConfidence)} confianza).
                  Revisa y ajusta lo que necesites antes de guardar.
                </ThemedText>
              </View>
            )}

            {/* 2. Formulario editable (human-in-the-loop) */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <ThemedText type="smallBold" style={styles.sectionTitle}>
                Datos de tu planta
              </ThemedText>

              <View style={styles.field}>
                <ThemedText type="smallBold">Nombre *</ThemedText>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Ej. Monstera del salón"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Especie (opcional)</ThemedText>
                <TextInput
                  value={species}
                  onChangeText={setSpecies}
                  placeholder="Ej. Monstera deliciosa"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Ubicación</ThemedText>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Ej. Balcón, sala, cocina..."
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Regar cada cuántos días *</ThemedText>
                <TextInput
                  value={intervalText}
                  onChangeText={setIntervalText}
                  keyboardType="number-pad"
                  placeholder="7"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Luz recomendada</ThemedText>
                <View style={styles.chipsRow}>
                  {SUNLIGHT_OPTIONS.map((option) => {
                    const selected = option === sunlight;
                    return (
                      <Pressable
                        key={option}
                        onPress={() => setSunlight(option)}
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
                          {SUNLIGHT_LABELS[option]}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Estado inicial</ThemedText>
                <View style={styles.chipsRow}>
                  {HEALTH_OPTIONS.map((option) => {
                    const selected = option === healthStatus;
                    return (
                      <Pressable
                        key={option}
                        onPress={() => setHealthStatus(option)}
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
                          {HEALTH_STATUS_LABELS[option]}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Cuidados clave (uno por línea)</ThemedText>
                <TextInput
                  value={careTipsText}
                  onChangeText={setCareTipsText}
                  multiline
                  placeholder={'Luz indirecta brillante.\nRegar cuando seque la capa superior.'}
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    styles.textArea,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <ThemedText type="smallBold">Notas personales</ThemedText>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  placeholder="Ej. Comprada en vivero, maceta de barro..."
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    styles.textArea,
                    { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                />
              </View>
            </View>

            {formError && (
              <StatusBanner
                tone="error"
                message={formError}
                onDismiss={() => setFormError(null)}
              />
            )}

            <Pressable
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: theme.accent },
                pressed && styles.pressed,
              ]}>
              <ThemedText style={[styles.saveButtonText, { color: theme.accentText }]}>
                Guardar planta
              </ThemedText>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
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
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
  },
  aiButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  qaToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.three,
    borderRadius: 14,
  },
  aiBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 16,
  },
  field: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 11,
    fontSize: 15,
  },
  textArea: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 9,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  errorBox: {
    padding: Spacing.three,
    borderRadius: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 16,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});

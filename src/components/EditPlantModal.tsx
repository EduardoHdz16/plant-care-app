import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { SUNLIGHT_LABELS } from '@/constants/config';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Plant, SunlightLevel, UpdatePlantInput } from '@/types/plant';

const SUNLIGHT_OPTIONS: SunlightLevel[] = ['full_sun', 'partial_shade', 'shade'];

type EditPlantModalProps = {
  plant: Plant | null;
  onClose: () => void;
  onSave: (plantId: string, patch: UpdatePlantInput) => void;
};

/**
 * Modal reutilizable para editar una planta existente.
 *
 * Patrón React 19 (sin `useEffect`): montamos `<EditPlantForm key={plant.id} />`
 * para que cada planta arranque con su estado limpio al abrirse, evitando
 * re-renders en cascada.
 */
export function EditPlantModal({ plant, onClose, onSave }: EditPlantModalProps) {
  return (
    <Modal visible={plant !== null} animationType="slide" transparent onRequestClose={onClose}>
      {plant && (
        <EditPlantForm key={plant.id} plant={plant} onClose={onClose} onSave={onSave} />
      )}
    </Modal>
  );
}

function EditPlantForm({
  plant,
  onClose,
  onSave,
}: {
  plant: Plant;
  onClose: () => void;
  onSave: (plantId: string, patch: UpdatePlantInput) => void;
}) {
  const theme = useTheme();
  const [name, setName] = useState(plant.name);
  const [location, setLocation] = useState(plant.location);
  const [intervalText, setIntervalText] = useState(String(plant.wateringIntervalDays));
  const [sunlight, setSunlight] = useState<SunlightLevel>(plant.sunlight);
  const [notes, setNotes] = useState(plant.notes);
  const [error, setError] = useState<string | null>(null);

  function handleSave() {
    const trimmedName = name.trim();
    const parsedDays = Number.parseInt(intervalText, 10);

    if (!trimmedName) {
      setError('Escribe un nombre para tu planta.');
      return;
    }

    if (Number.isNaN(parsedDays) || parsedDays < 1 || parsedDays > 90) {
      setError('Los días de riego deben ser un número entre 1 y 90.');
      return;
    }

    onSave(plant.id, {
      name: trimmedName,
      location: location.trim(),
      wateringIntervalDays: parsedDays,
      sunlight,
      notes: notes.trim(),
    });
    onClose();
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.backdrop}>
      <View style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">Editar planta</ThemedText>

          <View style={styles.field}>
            <ThemedText type="smallBold">Nombre</ThemedText>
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
            <ThemedText type="smallBold">Ubicación</ThemedText>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Ej. Sala junto a ventana"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="smallBold">Cada cuántos días regar</ThemedText>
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
            <ThemedText type="smallBold">Nivel de luz</ThemedText>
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
            <ThemedText type="smallBold">Notas</ThemedText>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              placeholder="Observaciones o cuidados personales..."
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                styles.textArea,
                { color: theme.text, borderColor: theme.border, backgroundColor: theme.background },
              ]}
            />
          </View>

          {error && (
            <ThemedText style={[styles.errorText, { color: theme.critical }]}>{error}</ThemedText>
          )}

          <View style={styles.buttonsRow}>
            <Pressable
              onPress={onClose}
              style={[styles.button, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="smallBold">Cancelar</ThemedText>
            </Pressable>

            <Pressable
              onPress={handleSave}
              style={[styles.button, { backgroundColor: theme.accent }]}>
              <ThemedText style={[styles.saveText, { color: theme.accentText }]}>
                Guardar cambios
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  field: {
    gap: Spacing.one + 2,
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
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
  },
  saveText: {
    fontSize: 15,
    fontWeight: '700',
  },
});

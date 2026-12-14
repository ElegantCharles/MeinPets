import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { NotesScreenProps } from '../navigation/types';
import {
  NOTE_MAX_LENGTH,
  PetNote,
  addNote,
  deleteNote,
  fetchNotes,
  noteTitle,
  notePlace,
  sortNotes,
  updateNote,
} from '../services/notes';
import {
  BottomSheet,
  Chip,
  ConfirmDialog,
  ErrorBox,
  ErrorState,
  IconPlus,
  PrimaryButton,
  ScreenBody,
  StateView,
  TextButton,
  TextField,
  TopBar,
  useToast,
} from '../components';
import { addDaysIso, colors, fonts, formatDateLong, parseIso, radii, todayIso, type as t } from '../theme';

const DATE_SHORTCUTS = [
  { label: 'Hoy', ago: 0 },
  { label: 'Ayer', ago: 1 },
];

interface Draft {
  id: number | null;
  fecha: string;
  lugar: string;
  motivo: string;
  indicaciones: string;
}

function emptyDraft(): Draft {
  return { id: null, fecha: todayIso(), lugar: '', motivo: '', indicaciones: '' };
}

export default function NotesScreen({ navigation, route }: NotesScreenProps) {
  const { petId, petName } = route.params;
  const toast = useToast();
  const [notes, setNotes] = useState<PetNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [otherDate, setOtherDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<PetNote | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setNotes(await fetchNotes(petId));
    } catch (err) {
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [petId]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setError(null);
    setOtherDate(false);
    setDraft(emptyDraft());
  };

  const openNote = (note: PetNote) => {
    setError(null);
    setOtherDate(note.fecha !== todayIso() && note.fecha !== addDaysIso(todayIso(), -1));
    setDraft({
      id: note.id,
      fecha: note.fecha,
      lugar: note.lugar ?? '',
      motivo: note.motivo ?? '',
      indicaciones: note.indicaciones,
    });
  };

  const change = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));

  const save = async () => {
    if (!draft) return;
    setError(null);
    if (!draft.indicaciones.trim()) {
      setError('Escribe lo que te indicó el veterinario.');
      return;
    }
    if (!parseIso(draft.fecha) || draft.fecha > todayIso()) {
      setError('Revisa la fecha: escríbela como AAAA-MM-DD y que no sea futura.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        fecha: draft.fecha,
        lugar: draft.lugar,
        motivo: draft.motivo,
        indicaciones: draft.indicaciones,
      };
      if (draft.id === null) {
        const created = await addNote(petId, payload);
        setNotes((current) => sortNotes([created, ...current]));
        toast.show('Nota guardada');
      } else {
        const saved = await updateNote(petId, draft.id, payload);
        setNotes((current) => sortNotes(current.map((item) => (item.id === saved.id ? saved : item))));
        toast.show('Nota actualizada');
      }
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la nota. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const askRemove = (note: PetNote) => {
    setDraft(null);
    setTimeout(() => setConfirmRemove(note), 300);
  };

  const remove = async (note: PetNote) => {
    setConfirmRemove(null);
    try {
      await deleteNote(petId, note.id);
      setNotes((current) => current.filter((item) => item.id !== note.id));
      toast.show('Nota borrada');
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'No se pudo borrar la nota.');
    }
  };

  const editing = draft !== null && draft.id !== null;
  const noteOfDraft = editing ? notes.find((item) => item.id === draft?.id) ?? null : null;
  const left = draft ? NOTE_MAX_LENGTH - draft.indicaciones.length : NOTE_MAX_LENGTH;

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <TopBar title={`Notas de ${petName}`} onBack={() => navigation.goBack()} />
        {loading && notes.length === 0 ? (
          <ActivityIndicator color={colors.teal} style={{ marginTop: 32 }} accessibilityLabel="Cargando…" />
        ) : loadError && notes.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <ErrorState error={loadError} title="No pudimos cargar las notas" onRetry={load} />
          </View>
        ) : notes.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <StateView
              pose="vacio"
              title="Aún no hay notas"
              message={`Después de cada visita, anota lo que te dijeron de ${petName}. Así no se te olvida y el próximo veterinario lo puede leer.`}
              actionLabel="Anotar una consulta"
              onAction={openNew}
              actionIcon={<IconPlus size={20} color={colors.onTeal} />}
            />
          </View>
        ) : (
          <ScreenBody
            footer={
              <PrimaryButton
                label="Anotar una consulta"
                onPress={openNew}
                icon={<IconPlus size={20} color={colors.onTeal} />}
              />
            }
          >
            <Text style={[t.body, { color: colors.inkSoft }]}>
              {notes.length === 1 ? '1 consulta anotada' : `${notes.length} consultas anotadas`}. Salen en el
              carnet que compartes.
            </Text>

            {notes.map((note) => (
              <View key={note.id} style={styles.card}>
                <Text style={[t.small, { color: colors.inkSoft }]}>{formatDateLong(note.fecha)}</Text>
                <Text style={[t.cardTitle, { color: colors.ink }]}>{noteTitle(note)}</Text>
                {notePlace(note) ? (
                  <Text style={[t.small, { color: colors.teal, fontFamily: fonts.textMedium }]}>
                    {notePlace(note)}
                  </Text>
                ) : null}
                <Text style={[t.body, { color: colors.ink }]}>{note.indicaciones}</Text>
                <TextButton label="Editar nota" onPress={() => openNote(note)} />
              </View>
            ))}

            <Text style={[t.small, { color: colors.inkSoft }]}>
              Es tu registro de lo que entendiste en la consulta, no una ficha clínica ni un diagnóstico. Si
              tienes dudas sobre un tratamiento, pregúntale a su veterinario.
            </Text>
          </ScreenBody>
        )}
      </View>

      <BottomSheet
        visible={draft !== null}
        onClose={() => (saving ? undefined : setDraft(null))}
        title={editing ? 'Editar nota' : 'Anotar una consulta'}
      >
        {draft ? (
          <View style={{ gap: 14, paddingTop: 4 }}>
            {error ? <ErrorBox message={error} /> : null}
            <Text style={[t.label, { color: colors.inkLabel }]}>Fecha de la consulta</Text>
            <View style={styles.chips}>
              {DATE_SHORTCUTS.map((item) => (
                <Chip
                  key={item.label}
                  label={item.label}
                  selected={!otherDate && draft.fecha === addDaysIso(todayIso(), -item.ago)}
                  onPress={() => {
                    setOtherDate(false);
                    change({ fecha: addDaysIso(todayIso(), -item.ago) });
                  }}
                />
              ))}
              <Chip label="Otra fecha" selected={otherDate} onPress={() => setOtherDate(true)} />
            </View>
            {otherDate ? (
              <TextField
                label="Fecha (AAAA-MM-DD)"
                value={draft.fecha}
                onChangeText={(value) => change({ fecha: value })}
                autoCapitalize="none"
                editable={!saving}
              />
            ) : null}
            <TextField
              label="Motivo de la visita"
              placeholder="Ej. control anual"
              value={draft.motivo}
              onChangeText={(value) => change({ motivo: value })}
              editable={!saving}
            />
            <TextField
              label="Veterinaria o clínica"
              placeholder="Ej. Clínica Las Rosas"
              value={draft.lugar}
              onChangeText={(value) => change({ lugar: value })}
              editable={!saving}
            />
            <TextField
              label="Lo que te indicaron"
              placeholder="Ej. comida sin cereal, volver en 15 días a control"
              value={draft.indicaciones}
              onChangeText={(value) => change({ indicaciones: value.slice(0, NOTE_MAX_LENGTH) })}
              multiline
              editable={!saving}
            />
            <Text style={[t.small, { color: colors.inkSoft, marginTop: -8 }]}>
              {left < 200 ? `Te quedan ${left} caracteres.` : 'Escríbelo como lo entendiste, con tus palabras.'}
            </Text>
            <PrimaryButton
              label={editing ? 'Guardar cambios' : 'Guardar nota'}
              onPress={save}
              loading={saving}
            />
            {noteOfDraft ? (
              <TextButton
                label="Borrar esta nota"
                color={colors.danger}
                onPress={() => askRemove(noteOfDraft)}
                style={{ alignSelf: 'center' }}
              />
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <ConfirmDialog
        visible={confirmRemove !== null}
        title="¿Borrar esta nota?"
        message="Se borra de tu cuenta y del carnet que compartes. No se puede recuperar."
        confirmLabel="Borrar"
        destructive
        onCancel={() => setConfirmRemove(null)}
        onConfirm={() => (confirmRemove ? remove(confirmRemove) : undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 16,
    gap: 6,
    alignItems: 'flex-start',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

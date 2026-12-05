import React, { useEffect, useState } from 'react';
import { Image, PermissionsAndroid, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { ImagePickerResponse, launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import Toast from 'react-native-toast-message';
import { Camera, FileText, Image as ImageIcon, Plus, X } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppInput from '@components/AppInput';
import AppDatePicker from '@components/AppDatePicker';
import AppDropdown from '@components/AppDropdown';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { BottomTabParamList } from '@navigation/types';
import { CATEGORIES, RecordType, TYPE_LABELS, TYPE_TO_KIND, UNKNOWN_HOSPITAL } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';

type Props = BottomTabScreenProps<BottomTabParamList, 'Add'>;
type PickedFile = { uri: string; name: string; type: string };

const PICK_OPTIONS = {
  mediaType: 'photo' as const,
  quality: 0.7 as const,
  maxWidth: 2000,
  maxHeight: 2000,
};
const NEW = '__new__';
// Per file. The backend allows 15 MB (MAX_UPLOAD_MB); the app is stricter.
const MAX_FILE_MB = 10;
const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

// F1-3 Add record: several photos + PDFs at once; pick category, type, hospital, doctor, date; optional note.
// No AI extraction is shown: the app files and shows originals.
const AddRecordScreen = ({ route, navigation }: Props) => {
  const { session, records, refresh } = useCare();
  const [files, setFiles] = useState<PickedFile[]>([]);
  // '' = Auto: the backend fills the category (and doctor, if left empty) from the AI once it reads the file.
  const [category, setCategory] = useState('');
  const [otherCategory, setOtherCategory] = useState<string | null>(null);
  const [type, setType] = useState<RecordType>('prescription');
  const [hospital, setHospital] = useState('');
  const [newHospital, setNewHospital] = useState(false);
  const [doctor, setDoctor] = useState('');
  const [newDoctor, setNewDoctor] = useState(false);
  const [date, setDate] = useState<Date | null>(new Date());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploaded, setUploaded] = useState(0); // files sent so far, for "Uploading 2 of 3…"

  const hospitals = [...new Set(records.map((r) => r.hospital).filter((h) => h !== UNKNOWN_HOSPITAL))];
  const doctors = [...new Set(records.filter((r) => r.hospital === hospital && r.doctor).map((r) => r.doctor!))];
  const noHospitals = hospitals.length === 0;

  // "+ Add record to this folder" pre-fills hospital and doctor.
  useEffect(() => {
    if (route.params?.hospital) {
      setHospital(route.params.hospital);
      setNewHospital(false);
    }
    if (route.params?.doctor) {
      setDoctor(route.params.doctor);
      setNewDoctor(false);
    }
  }, [route.params?.hospital, route.params?.doctor]);

  // Files over the limit are dropped with a message; an unknown size is let through (the backend answers 413).
  const addFiles = (picked: (PickedFile & { size?: number | null })[]) => {
    const tooBig = picked.filter((f) => (f.size ?? 0) > MAX_FILE_BYTES);
    if (tooBig.length) {
      Toast.show({
        type: 'error',
        text1: `${tooBig.length} file${tooBig.length > 1 ? 's are' : ' is'} over ${MAX_FILE_MB} MB and ${
          tooBig.length > 1 ? 'were' : 'was'
        } not added`,
        text2: tooBig.map((f) => f.name).join(', '),
      });
    }
    const ok = picked.filter((f) => !tooBig.includes(f)).map((f) => ({ uri: f.uri, name: f.name, type: f.type }));
    setFiles((f) => [...f, ...ok]);
  };

  const onPhotos = (res: ImagePickerResponse) => {
    if (res.errorCode)
      Toast.show({
        type: 'error',
        text1: res.errorMessage || 'Could not open camera',
      });
    addFiles(
      (res.assets ?? []).map((a) => ({
        uri: a.uri!,
        name: a.fileName || `photo-${Date.now()}.jpg`,
        type: a.type || 'image/jpeg',
        size: a.fileSize,
      })),
    );
  };

  // The manifest declares CAMERA, so Android needs it granted before the image picker can open the camera.
  const openCamera = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        return Toast.show({
          type: 'error',
          text1: 'Allow camera access in Settings to scan records',
        });
      }
    }
    launchCamera(PICK_OPTIONS, onPhotos);
  };

  const pickPdf = async () => {
    try {
      const res = await pick({ type: [types.pdf], allowMultiSelection: true });
      addFiles(
        res.map((d) => ({
          uri: d.uri,
          name: d.name || `record-${Date.now()}.pdf`,
          type: d.type || 'application/pdf',
          size: d.size,
        })),
      );
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
        Toast.show({ type: 'error', text1: 'Could not open files' });
      }
    }
  };

  const finalCategory = otherCategory?.trim() || category || undefined;
  const hospitalName = hospital.trim();
  const doctorName = doctor.trim();
  const target = [hospitalName, doctorName].filter(Boolean).join(' › ');

  const save = async () => {
    if (!session || !files.length) return;
    if (!hospitalName) return Toast.show({ type: 'error', text1: 'Choose the hospital' });
    setSaving(true);
    setUploaded(0);
    const recordId = `rec-${Date.now()}`;
    let done = 0;
    try {
      for (const [page, f] of files.entries()) {
        await careService.uploadDocument(session.id, {
          ...f,
          kind: TYPE_TO_KIND[type],
          source: f.type === 'application/pdf' ? 'pdf' : 'scan',
          providerName: hospitalName,
          providerType: type === 'test' ? 'lab' : 'hospital',
          docDate: date?.toISOString(),
          recordId,
          page,
          category: finalCategory,
          doctorName: doctorName || undefined,
          note: note.trim() || undefined,
        });
        done++;
        setUploaded(done);
      }
      setFiles([]);
      setNote('');
      await refresh();
      Toast.show({
        type: 'success',
        text1: `Saved ${done} file${done > 1 ? 's' : ''}${target ? ` to ${target}` : ''}`,
      });
      navigation.getParent()?.navigate('Record', { recordId });
    } catch (e) {
      setFiles((f) => f.slice(done));
      refresh();
      Toast.show({
        type: 'error',
        text1: getErrorMessage(e, 'Save failed'),
        text2: `${done} of ${files.length} saved`,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      title="Add record"
      footer={
        <AppButton
          label={
            saving
              ? `Uploading ${Math.min(uploaded + 1, files.length)} of ${files.length}…`
              : files.length
              ? `Save ${files.length} file${files.length > 1 ? 's' : ''}${target ? ` to ${target}` : ''}`
              : 'Add a photo or PDF first'
          }
          onPress={save}
          disabled={saving || !files.length || !session}
          fullWidth
        />
      }
    >
      <Card>
        <AppText style={styles.label}>
          Files · {files.length} added · max {MAX_FILE_MB} MB each
        </AppText>
        <View style={styles.files}>
          {files.map((f, i) => (
            <View key={`${f.uri}-${i}`}>
              {f.type === 'application/pdf' ? (
                <View style={[styles.tile, styles.center, styles.pdfTile]}>
                  <AppText style={styles.pdfLabel}>PDF</AppText>
                </View>
              ) : (
                <Image source={{ uri: f.uri }} style={styles.tile} />
              )}
              <TouchableOpacity
                style={styles.remove}
                onPress={() => setFiles((all) => all.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel={`Remove file ${i + 1}`}
              >
                <X size={ms(12)} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity
            style={[styles.tile, styles.center, styles.addTile]}
            onPress={() => launchImageLibrary({ ...PICK_OPTIONS, selectionLimit: 0 }, onPhotos)}
            accessibilityRole="button"
            accessibilityLabel="Add more files"
          >
            <Plus size={ms(22)} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        <View style={styles.row}>
          <AppButton
            label="Camera"
            variant="secondary"
            size="sm"
            style={styles.source}
            leftIcon={<Camera size={ms(16)} color={COLORS.primaryDark} />}
            onPress={openCamera}
          />
          <AppButton
            label="Gallery"
            variant="secondary"
            size="sm"
            style={styles.source}
            leftIcon={<ImageIcon size={ms(16)} color={COLORS.primaryDark} />}
            onPress={() => launchImageLibrary({ ...PICK_OPTIONS, selectionLimit: 0 }, onPhotos)}
          />
          <AppButton
            label="PDF / Files"
            variant="secondary"
            size="sm"
            style={styles.source}
            leftIcon={<FileText size={ms(16)} color={COLORS.primaryDark} />}
            onPress={pickPdf}
          />
        </View>
      </Card>

      <SectionTitle caps>Category (body area)</SectionTitle>
      <Chips>
        <Chip
          label="Auto"
          selected={otherCategory === null && category === ''}
          onPress={() => {
            setCategory('');
            setOtherCategory(null);
          }}
        />
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            selected={otherCategory === null && category === c}
            onPress={() => {
              setCategory(c);
              setOtherCategory(null);
            }}
          />
        ))}
        <Chip label="+ Other" selected={otherCategory !== null} onPress={() => setOtherCategory('')} />
      </Chips>
      {otherCategory !== null && <AppInput placeholder="e.g. Eyes" value={otherCategory} onChangeText={setOtherCategory} autoFocus />}
      {otherCategory === null && category === '' && (
        <AppText style={styles.hint}>
          {type === 'bill'
            ? 'Bills are not read automatically, so they are filed under General. Pick a category to file it elsewhere.'
            : 'Detected from the document once it is read, usually within a minute. Doctor too, if you leave it empty.'}
        </AppText>
      )}

      <SectionTitle caps>Record type</SectionTitle>
      <Chips>
        {(Object.keys(TYPE_LABELS) as RecordType[]).map((t) => (
          <Chip key={t} label={TYPE_LABELS[t]} selected={type === t} onPress={() => setType(t)} />
        ))}
      </Chips>

      <View style={styles.row}>
        <View style={styles.flex}>
          {newHospital || noHospitals ? (
            <AppInput label="Hospital" placeholder="e.g. Hospital A" value={hospital} onChangeText={setHospital} />
          ) : (
            <AppDropdown
              label="Hospital"
              placeholder="Choose"
              data={[...hospitals.map((h) => ({ label: h, value: h })), { label: '+ New', value: NEW }]}
              value={hospital || null}
              onChange={(item) => {
                const v = String(item.value);
                setNewHospital(v === NEW);
                setHospital(v === NEW ? '' : v);
                setDoctor('');
                setNewDoctor(false);
              }}
            />
          )}
        </View>
        <View style={styles.flex}>
          {newDoctor || doctors.length === 0 ? (
            <AppInput label="Doctor" placeholder="e.g. Dr. Kumar" value={doctor} onChangeText={setDoctor} />
          ) : (
            <AppDropdown
              label="Doctor"
              placeholder="Choose"
              data={[...doctors.map((d) => ({ label: d, value: d })), { label: '+ New', value: NEW }]}
              value={doctor || null}
              onChange={(item) => {
                const v = String(item.value);
                setNewDoctor(v === NEW);
                setDoctor(v === NEW ? '' : v);
              }}
            />
          )}
        </View>
      </View>
      <AppDatePicker label="Date" mode="date" value={date} onChange={setDate} maximumDate={new Date()} />
      <AppInput
        label="Notes (optional)"
        placeholder="e.g. Dose changed after June review. Bring to next neuro visit."
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={3}
        inputStyle={styles.notes}
      />
    </Screen>
  );
};

const TILE = ws(56);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: SPACING.sm },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { ...TYPO.label, fontSize: ms(13), color: COLORS.text.secondary },
  hint: { ...TYPO.caption, color: COLORS.text.secondary },
  files: { flexDirection: 'row', flexWrap: 'wrap', gap: ws(6) },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pdfTile: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.surface,
  },
  pdfLabel: { ...TYPO.chip, fontFamily: FONTS.bold, color: COLORS.primary },
  addTile: {
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primarySubtle,
  },
  remove: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    width: ms(20),
    height: ms(20),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Three tonal source buttons share one row, so trim the side padding.
  source: { flex: 1, paddingHorizontal: SPACING.xs, borderRadius: ms(10) },
  notes: { minHeight: hs(80), textAlignVertical: 'top' },
});

export default AddRecordScreen;

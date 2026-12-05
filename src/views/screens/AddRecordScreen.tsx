import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { Asset, ImagePickerResponse, launchCamera, launchImageLibrary } from 'react-native-image-picker';
import Toast from 'react-native-toast-message';
import { Camera, Images, X } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppInput from '@components/AppInput';
import AppDatePicker from '@components/AppDatePicker';
import AppText from '@components/AppText';
import { Chip, Chips, Note, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { DocumentKind, ProviderType } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { BottomTabParamList } from '@navigation/types';
import { KIND_LABELS, PROVIDER_TYPE_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

type Props = BottomTabScreenProps<BottomTabParamList, 'Add'>;

const PICK_OPTIONS = { mediaType: 'photo' as const, quality: 0.7 as const, maxWidth: 2000, maxHeight: 2000 };

// Paper → digital: photograph each page, tag who it is from, upload. The backend reads it in the background.
// ponytail: photos only; PDF upload needs a document picker (@react-native-documents/picker + native rebuild).
const AddRecordScreen = ({ route, navigation }: Props) => {
  const { session, history, refresh } = useCare();
  const [files, setFiles] = useState<Asset[]>([]);
  const [kind, setKind] = useState<DocumentKind>('prescription');
  const [providerName, setProviderName] = useState('');
  const [providerType, setProviderType] = useState<ProviderType>('hospital');
  const [docDate, setDocDate] = useState<Date | null>(null);
  const [uploading, setUploading] = useState(false);

  // "Add record to this folder" pre-fills the provider.
  useEffect(() => {
    const name = route.params?.providerName;
    if (!name) return;
    setProviderName(name);
    const known = history?.providers.find((p) => p.name === name);
    if (known) setProviderType(known.type);
  }, [route.params?.providerName, history?.providers]);

  const onPicked = (res: ImagePickerResponse) => {
    if (res.errorCode) Toast.show({ type: 'error', text1: res.errorMessage || 'Could not open camera' });
    if (res.assets?.length) setFiles((f) => [...f, ...res.assets!]);
  };

  const upload = async () => {
    if (!session || !files.length) return;
    setUploading(true);
    let done = 0;
    try {
      for (const f of files) {
        await careService.uploadDocument(session.id, {
          uri: f.uri!,
          name: f.fileName || `scan-${Date.now()}.jpg`,
          type: f.type || 'image/jpeg',
          kind,
          source: 'scan',
          providerName: providerName.trim() || undefined,
          providerType,
          docDate: docDate?.toISOString(),
        });
        done++;
      }
      Toast.show({ type: 'success', text1: `${done} record(s) added`, text2: 'Reading the details now…' });
      setFiles([]);
      setDocDate(null);
      refresh();
      navigation.navigate('Home');
    } catch (e) {
      setFiles((f) => f.slice(done));
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Upload failed'), text2: `${done} of ${files.length} uploaded` });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen
      title="Add record"
      subtitle="Photograph each page of a prescription, report or discharge summary"
      footer={
        <AppButton
          label={
            files.length
              ? `Save ${files.length} photo(s)${providerName.trim() ? ` to ${providerName.trim()}` : ''}`
              : 'Add a photo first'
          }
          onPress={upload}
          loading={uploading}
          disabled={!files.length || !session}
          fullWidth
        />
      }
    >
      <View style={styles.row}>
        <AppButton
          label="Camera"
          variant="secondary"
          style={styles.flex}
          leftIcon={<Camera size={18} color={COLORS.white} />}
          onPress={() => launchCamera(PICK_OPTIONS, onPicked)}
        />
        <AppButton
          label="Gallery"
          variant="outline"
          style={styles.flex}
          leftIcon={<Images size={18} color={COLORS.primary} />}
          onPress={() => launchImageLibrary({ ...PICK_OPTIONS, selectionLimit: 0 }, onPicked)}
        />
      </View>

      {files.length > 0 && (
        <ScrollView horizontal contentContainerStyle={styles.thumbs}>
          {files.map((f, i) => (
            <View key={`${f.uri}-${i}`}>
              <Image source={{ uri: f.uri }} style={styles.thumb} />
              <TouchableOpacity
                style={styles.remove}
                onPress={() => setFiles((all) => all.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${i + 1}`}
              >
                <X size={14} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      <SectionTitle>Record type</SectionTitle>
      <Chips>
        {(Object.keys(KIND_LABELS) as DocumentKind[]).map((k) => (
          <Chip key={k} label={k === 'other' ? 'Not sure' : KIND_LABELS[k]} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </Chips>

      <SectionTitle>From</SectionTitle>
      {!!history?.providers.length && (
        <Chips>
          {history.providers.map((p) => (
            <Chip
              key={p.name}
              label={p.name}
              selected={providerName === p.name}
              onPress={() => {
                setProviderName(p.name);
                setProviderType(p.type);
              }}
            />
          ))}
        </Chips>
      )}
      <AppInput
        placeholder="Hospital, lab or clinic name (or leave empty to read it from the record)"
        value={providerName}
        onChangeText={setProviderName}
      />
      <Chips>
        {(Object.keys(PROVIDER_TYPE_LABELS) as ProviderType[]).map((t) => (
          <Chip key={t} label={PROVIDER_TYPE_LABELS[t]} selected={providerType === t} onPress={() => setProviderType(t)} />
        ))}
      </Chips>
      <AppDatePicker label="Date on the record (optional)" mode="date" value={docDate} onChange={setDocDate} maximumDate={new Date()} />

      <Note tone="info">
        <AppText size={FONT_SIZES.sm}>
          Photos are stored for this patient only. Details read from them stay hidden from the doctor until you check them.
        </AppText>
      </Note>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: SPACING.sm },
  thumbs: { gap: SPACING.sm },
  thumb: { width: 72, height: 96, borderRadius: RADIUS.md, backgroundColor: COLORS.background },
  remove: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AddRecordScreen;

import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronRight, Folder } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Chip, DocThumb, Empty, Screen, Segmented } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { CareRecord, filesLabel, formatDate, TYPE_LABELS, UNKNOWN_DOCTOR, UNKNOWN_HOSPITAL } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Folder'>;
type Tab = 'records' | 'tests' | 'bills';

const tabOf = (r: CareRecord): Tab => (r.type === 'bill' ? 'bills' : r.type === 'test' || r.type === 'scan' ? 'tests' : 'records');

// F1-2 Doctor folder: Records / Tests / Bills tabs, each card shows category + note.
// The same screen lists a hospital's doctors, a category (Emergency summary) or all bills.
const FolderScreen = ({ route, navigation }: Props) => {
  const { hospital, doctor, category, bills, readOnly } = route.params;
  const { records, loading, refresh } = useCare();
  const [tab, setTab] = useState<Tab>('records');

  let list = records;
  if (hospital) list = list.filter((r) => r.hospital === hospital);
  if (doctor) list = list.filter((r) => (r.doctor ?? UNKNOWN_DOCTOR) === doctor);
  if (category) list = list.filter((r) => r.category === category);
  if (bills) list = list.filter((r) => r.type === 'bill');

  // A hospital with several doctors opens as a list of doctor folders first.
  const doctors = [...new Set(list.map((r) => r.doctor ?? UNKNOWN_DOCTOR))];
  const showDoctors = !!hospital && !doctor && doctors.length > 1;

  const title = bills ? 'All bills' : category ?? doctor ?? hospital ?? 'Records';
  const crumbs = ['Records', hospital, doctor].filter(Boolean).join(' › ');
  const subtitle = category || bills ? `${list.length} items` : [hospital, `${list.length} items`].filter(Boolean).join(' · ');
  const counts = { records: 0, tests: 0, bills: 0 };
  list.forEach((r) => counts[tabOf(r)]++);
  const shown = category || bills ? list : list.filter((r) => tabOf(r) === tab);

  return (
    <Screen
      onBack={navigation.goBack}
      title={title}
      subtitle={subtitle}
      refreshing={loading}
      onRefresh={refresh}
      footer={
        !readOnly &&
        !category &&
        !bills && (
          <AppButton
            label="+ Add record to this folder"
            variant="outline"
            fullWidth
            onPress={() =>
              navigation.navigate('Main', {
                screen: 'Add',
                params: {
                  hospital: hospital === UNKNOWN_HOSPITAL ? undefined : hospital,
                  doctor: doctor === UNKNOWN_DOCTOR ? undefined : doctor,
                },
              })
            }
          />
        )
      }
    >
      {!category && !bills && (
        <AppText variant="secondary" size={FONT_SIZES.xs}>
          {crumbs}
        </AppText>
      )}

      {showDoctors ? (
        doctors.map((d) => (
          <TouchableOpacity
            key={d}
            style={styles.card}
            onPress={() => navigation.push('Folder', { hospital, doctor: d })}
            accessibilityRole="button"
          >
            <Folder size={22} color={COLORS.text.primary} />
            <View style={styles.flex}>
              <AppText bold>{d}</AppText>
              <AppText variant="secondary" size={FONT_SIZES.xs}>
                {list.filter((r) => (r.doctor ?? UNKNOWN_DOCTOR) === d).length} items
              </AppText>
            </View>
            <ChevronRight size={18} color={COLORS.text.secondary} />
          </TouchableOpacity>
        ))
      ) : (
        <>
          {!category && !bills && (
            <Segmented
              options={[
                { value: 'records', label: `Records ${counts.records}` },
                { value: 'tests', label: `Tests ${counts.tests}` },
                { value: 'bills', label: `Bills ${counts.bills}` },
              ]}
              value={tab}
              onChange={setTab}
            />
          )}
          {shown.map((r) => (
            <TouchableOpacity
              key={r.id}
              style={styles.card}
              onPress={() => navigation.navigate('Record', { recordId: r.id, readOnly })}
              accessibilityRole="button"
            >
              <DocThumb doc={r.files[0]} size={48} />
              <View style={[styles.flex, styles.gap]}>
                <AppText bold>{TYPE_LABELS[r.type]}</AppText>
                <AppText variant="secondary" size={FONT_SIZES.xs}>
                  {[formatDate(r.date), filesLabel(r), r.note && `“${r.note}”`].filter(Boolean).join(' · ')}
                </AppText>
                {(category || bills) && (
                  <AppText variant="secondary" size={FONT_SIZES.xs}>
                    {[r.hospital, r.doctor].filter(Boolean).join(' › ')}
                  </AppText>
                )}
                <View style={styles.row}>
                  <Chip label={r.category} tone="dark" />
                </View>
              </View>
            </TouchableOpacity>
          ))}
          {shown.length === 0 && <Empty text="Nothing here yet." />}
        </>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: SPACING.xs },
  row: { flexDirection: 'row' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
  },
});

export default FolderScreen;

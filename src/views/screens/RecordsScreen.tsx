import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ChevronRight, Folder } from 'lucide-react-native';
import AppInput from '@components/AppInput';
import AppText from '@components/AppText';
import { Empty, ListRow, Screen, Segmented, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppNavigation } from '@navigation/types';
import { CareRecord, formatDate, formatMonth, TYPE_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const recordMatches = (r: CareRecord, q: string) =>
  [r.hospital, r.doctor, r.category, TYPE_LABELS[r.type], r.note, formatDate(r.date)].some((p) =>
    p?.toLowerCase().includes(q),
  );

// F1-1 Records: browse by hospital, bills folder at the bottom.
const RecordsScreen = () => {
  const nav = useAppNavigation();
  const { records, loading, refresh } = useCare();
  const [tab, setTab] = useState<'folders' | 'timeline'>('folders');
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();

  const hospitals = new Map<string, CareRecord[]>();
  for (const r of records) hospitals.set(r.hospital, [...(hospitals.get(r.hospital) ?? []), r]);
  const bills = records.filter((r) => r.type === 'bill');
  const billProviders = new Set(bills.map((b) => b.hospital)).size;

  const recordRow = (r: CareRecord) => (
    <ListRow
      key={r.id}
      title={`${TYPE_LABELS[r.type]} · ${r.category}`}
      subtitle={[r.hospital, r.doctor, formatDate(r.date)].filter(Boolean).join(' › ')}
      onPress={() => nav.navigate('Record', { recordId: r.id })}
    />
  );

  return (
    <Screen title="Records" refreshing={loading} onRefresh={refresh}>
      <Segmented
        options={[
          { value: 'folders', label: 'Folders' },
          { value: 'timeline', label: 'Timeline' },
        ]}
        value={tab}
        onChange={setTab}
      />
      <AppInput label="Search records" placeholder="e.g. MRI, Heart, Dr. Kumar" value={q} onChangeText={setQ} />

      {!!query && (
        <>
          {records.filter((r) => recordMatches(r, query)).map(recordRow)}
          {!records.some((r) => recordMatches(r, query)) && <Empty text="No record matches." />}
        </>
      )}

      {!query && tab === 'folders' && (
        <>
          {[...hospitals.entries()].map(([name, recs]) => {
            const doctors = new Set(recs.map((r) => r.doctor).filter(Boolean)).size;
            const nBills = recs.filter((r) => r.type === 'bill').length;
            return (
              <TouchableOpacity
                key={name}
                style={styles.folder}
                onPress={() => nav.navigate('Folder', { hospital: name })}
                accessibilityRole="button"
              >
                <Folder size={22} color={COLORS.text.primary} />
                <View style={styles.flex}>
                  <AppText bold size={FONT_SIZES.base}>
                    {name}
                  </AppText>
                  <AppText variant="secondary" size={FONT_SIZES.xs}>
                    {[doctors && plural(doctors, 'doctor'), plural(recs.length - nBills, 'record'), nBills && plural(nBills, 'bill')]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </View>
                <ChevronRight size={18} color={COLORS.text.secondary} />
              </TouchableOpacity>
            );
          })}
          {records.length === 0 && <Empty text="No records yet. Tap Add to save one." />}

          <TouchableOpacity
            style={[styles.folder, styles.bills]}
            onPress={() => nav.navigate('Folder', { bills: true })}
            accessibilityRole="button"
          >
            <View style={styles.rupee}>
              <AppText bold>₹</AppText>
            </View>
            <View style={styles.flex}>
              <AppText bold size={FONT_SIZES.base}>
                All bills
              </AppText>
              <AppText variant="secondary" size={FONT_SIZES.xs}>
                {plural(bills.length, 'bill')} across {plural(billProviders, 'provider')} · claim pack (stretch)
              </AppText>
            </View>
            <ChevronRight size={18} color={COLORS.text.secondary} />
          </TouchableOpacity>
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            A folder is created when you add a record for a new hospital or doctor.
          </AppText>
        </>
      )}

      {!query &&
        tab === 'timeline' &&
        records.map((r, i) => {
          const month = formatMonth(r.date ?? r.createdAt);
          const showMonth = i === 0 || month !== formatMonth(records[i - 1].date ?? records[i - 1].createdAt);
          return (
            <React.Fragment key={r.id}>
              {showMonth && <SectionTitle caps>{month}</SectionTitle>}
              {recordRow(r)}
            </React.Fragment>
          );
        })}
      {!query && tab === 'timeline' && records.length === 0 && <Empty text="No records yet." />}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  folder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    minHeight: 60,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
  },
  bills: { borderStyle: 'dashed', borderColor: COLORS.text.secondary, marginTop: SPACING.sm },
  rupee: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RecordsScreen;

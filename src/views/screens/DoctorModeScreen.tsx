import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppText from '@components/AppText';
import { Empty, Screen } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { RootStackParamList } from '@navigation/types';
import { patientLine } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { HistorySections } from './SummaryScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'DoctorMode'>;

// Hand the phone to the doctor: read-only, no edit buttons. Exit needs a long press so it is not tapped by accident.
const DoctorModeScreen = ({ navigation }: Props) => {
  const { history } = useCare();
  const user = useAppSelector(selectUser);
  const p = history?.patient;

  return (
    <Screen
      footer={
        <TouchableOpacity
          style={styles.exit}
          onLongPress={navigation.goBack}
          delayLongPress={800}
          accessibilityRole="button"
          accessibilityHint="Press and hold to exit"
        >
          <AppText bold>Hold to exit Doctor Mode</AppText>
        </TouchableOpacity>
      }
    >
      <View style={styles.banner}>
        <AppText variant="white" bold size={FONT_SIZES.sm}>
          DOCTOR MODE · read-only
        </AppText>
        <AppText variant="white" size={FONT_SIZES.sm}>
          Shown by {user?.name ?? 'caregiver'}
        </AppText>
      </View>
      {p && (
        <>
          <AppText bold size={FONT_SIZES.xxl}>
            {p.name}
          </AppText>
          <AppText variant="secondary">{patientLine(p)}</AppText>
        </>
      )}
      {history ? (
        <HistorySections history={history} onOpenDocument={(id) => navigation.navigate('Document', { documentId: id, readOnly: true })} />
      ) : (
        <Empty text="Loading…" />
      )}
      <AppText variant="secondary" size={FONT_SIZES.xs}>
        Collected by the family from records of different providers. Includes details not yet checked by the family. Not a
        diagnosis or treatment advice.
      </AppText>
    </Screen>
  );
};

const styles = StyleSheet.create({
  exit: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
  },
  banner: {
    marginTop: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.secondary,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
});

export default DoctorModeScreen;

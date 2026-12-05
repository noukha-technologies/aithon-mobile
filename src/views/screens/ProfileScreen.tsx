import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { hs } from '@config/measurements.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import AppText from '@components/AppText';
import AppButton from '@components/AppButton';
import { Card, Screen } from '@components/CareUI';
import { useAppSelector, useAppDispatch } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { logout } from '@redux/slices/auth/auth.thunk';
import { useAppNavigation } from '@navigation/types';

const ProfileScreen = () => {
  const nav = useAppNavigation();
  const user = useAppSelector(selectUser);
  const dispatch = useAppDispatch();
  const { t, i18n } = useTranslation();

  // Ask first: logging out by mistake in the ER would mean logging in again under stress.
  const confirmLogout = () =>
    Alert.alert('Log out?', 'You will need your mobile number and OTP to log in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: t('logout'), style: 'destructive', onPress: () => dispatch(logout()) },
    ]);

  const languages = [
    { code: 'en', label: t('english') },
    { code: 'tn', label: t('tamil') },
  ];

  return (
    <Screen
      title="Profile"
      onBack={nav.goBack}
      footer={<AppButton label={t('logout')} variant="outline" fullWidth onPress={confirmLogout} />}
    >
      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <AppText style={styles.infoLabel}>Name</AppText>
          <AppText style={styles.infoValue}>{user?.name ?? 'N/A'}</AppText>
        </View>
        <View style={[styles.infoRow, styles.infoDivider]}>
          <AppText style={styles.infoLabel}>Mobile number</AppText>
          <AppText style={styles.infoValue}>{user?.phone ?? 'N/A'}</AppText>
        </View>
      </Card>
      <Card>
        <AppText style={styles.infoLabel}>{t('language')}</AppText>
        <View style={styles.languages}>
          {languages.map((l) => {
            const active = i18n.language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                style={[styles.lang, active && styles.langActive]}
                onPress={() => i18n.changeLanguage(l.code)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <AppText style={[styles.langText, active && styles.langTextActive]}>{l.label}</AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  infoCard: { paddingVertical: SPACING.xs, gap: 0 },
  infoRow: { paddingVertical: SPACING.md, gap: hs(2) },
  infoDivider: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  infoLabel: { ...TYPO.caption, color: COLORS.text.secondary },
  infoValue: { ...TYPO.cardTitle, color: COLORS.text.primary },
  languages: { flexDirection: 'row', gap: SPACING.sm },
  lang: {
    minHeight: hs(36),
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
  },
  langActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  langText: { ...TYPO.chip, color: COLORS.text.primary },
  langTextActive: { ...TYPO.chip, color: COLORS.white },
});

export default ProfileScreen;

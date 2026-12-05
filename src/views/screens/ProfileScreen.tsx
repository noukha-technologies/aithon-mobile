import React, { useEffect } from 'react';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { LogOut } from 'lucide-react-native';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';
import { Card } from '@views/components/CareUI';
import AppText from '@views/components/AppText';
import { useAppSelector, useAppDispatch } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { logout } from '@redux/slices/auth/auth.thunk';
import { useFcmToken } from '@hooks/getFcmToken';

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const user = useAppSelector(selectUser);
  const dispatch = useAppDispatch();
  const { t, i18n } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const handleLogout = () => {
    dispatch(logout());
  };
  const { fcmToken, loading, error } = useFcmToken();

  useEffect(() => {
    if (fcmToken) {
      console.log('✅ FCM Token:', fcmToken);
    }
    if (error) {
      console.log('❌ FCM Error:', error);
    }
  }, [fcmToken, error]);

  return (
    <View style={[styles.mainContainer, {
      paddingTop: insets.top,
      paddingLeft: insets.left,
      paddingRight: insets.right
    }]}>
      <StatusBar
        barStyle="dark-content"
      />
      <ScrollView contentContainerStyle={styles.container}>
        <AppText style={styles.title}>Profile</AppText>
        <View style={styles.content}>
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
                <AppText style={styles.sectionLabel}>{t('language')}</AppText>
                <View style={styles.languageContainer}>
                  <TouchableOpacity
                    style={[styles.langButton, i18n.language === 'en' && styles.activeLang]}
                    onPress={() => changeLanguage('en')}
                  >
                    <AppText style={[styles.langText, i18n.language === 'en' && styles.activeLangText]}>{t('english')}</AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.langButton, i18n.language === 'tn' && styles.activeLang]}
                    onPress={() => changeLanguage('tn')}
                  >
                    <AppText style={[styles.langText, i18n.language === 'tn' && styles.activeLangText]}>{t('tamil')}</AppText>
                  </TouchableOpacity>
                </View>
            </Card>

            <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
            >
                <LogOut size={ms(18)} color={COLORS.text.primary} />
                <AppText style={styles.logoutText}>{t('logout')}</AppText>
            </TouchableOpacity>

            <View style={styles.tokenContainer}>
              <Text style={styles.tokenLabel}>FCM Token Status:</Text>
              {loading ? (
                <Text style={styles.tokenValue}>Loading...</Text>
              ) : error ? (
                <Text style={[styles.tokenValue, styles.tokenError]}>{error}</Text>
              ) : (
                <Text
                  numberOfLines={2}
                  selectable
                  style={styles.tokenValue}
                >
                  {fcmToken || 'No Token'}
                </Text>
              )}
            </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  title: {
    ...TYPO.pageTitle,
    color: COLORS.text.primary,
    marginBottom: SPACING.lg,
  },
  content: {
    flex: 1,
    gap: SPACING.md,
  },
  infoCard: {
    paddingVertical: SPACING.xs,
    gap: 0,
  },
  infoRow: {
    paddingVertical: SPACING.md,
    gap: hs(2),
  },
  infoDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  infoLabel: {
    ...TYPO.caption,
    color: COLORS.text.secondary,
  },
  infoValue: {
    ...TYPO.cardTitle,
    color: COLORS.text.primary,
  },
  sectionLabel: {
    ...TYPO.label,
    color: COLORS.text.secondary,
  },
  // Neutral: red is reserved for allergy / emergency.
  logoutButton: {
    marginTop: 'auto',
    minHeight: hs(52),
    flexDirection: 'row',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoutText: {
    ...TYPO.button,
    color: COLORS.text.primary,
  },
  tokenContainer: {
    width: '100%',
    padding: ws(14),
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.lg,
  },
  tokenLabel: {
    ...TYPO.label,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  tokenValue: {
    ...TYPO.caption,
    color: COLORS.text.primary,
  },
  tokenError: {
    color: COLORS.text.error,
  },
  languageContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  langButton: {
    minHeight: hs(36),
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  activeLang: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  langText: {
    ...TYPO.chip,
    color: COLORS.text.primary,
  },
  activeLangText: {
    color: COLORS.white,
  },
});

export default ProfileScreen;

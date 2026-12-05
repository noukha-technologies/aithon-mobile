import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CirclePlus, Folder, House, Users } from 'lucide-react-native';
import AppText from '@views/components/AppText';
import { COLORS } from '@config/colors.config';
import { FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';
import { hs, ms } from '@config/measurements.config';
import { useBottomTab } from './BottomBarContext';

interface Props {
  state: any;
  descriptors: any;
  navigation: any;
}

const ICONS: Record<string, typeof House> = { Home: House, Records: Folder, Add: CirclePlus, Family: Users };

// Simple bottom bar: four tabs, icon + label, the active one in brand green.
const CustomTabBar = ({ state, navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { isTabBarVisible } = useBottomTab();
  const translateY = useRef(new Animated.Value(0)).current;

  // Slides out when a screen hides the tab bar.
  useEffect(() => {
    Animated.timing(translateY, { toValue: isTabBarVisible ? 0 : hs(120), duration: 220, useNativeDriver: true }).start();
  }, [isTabBarVisible, translateY]);

  return (
    <Animated.View style={[styles.bar, { paddingBottom: insets.bottom, transform: [{ translateY }] }]}>
      {state.routes.map((route: any, index: number) => {
        const focused = state.index === index;
        const Icon = ICONS[route.name];
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tab}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={route.name}
          >
            {Icon && <Icon size={ms(22)} color={focused ? COLORS.primary : COLORS.tabInactive} strokeWidth={focused ? 2.2 : 1.8} />}
            <AppText style={[styles.label, focused && styles.labelActive]}>{route.name}</AppText>
          </TouchableOpacity>
        );
      })}
    </Animated.View>
  );
};

export default CustomTabBar;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hs(4),
    height: hs(60),
  },
  label: { ...TYPO.tab, color: COLORS.tabInactive },
  labelActive: { fontFamily: FONTS.semiBold, color: COLORS.primary },
});

import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AgencyHeader } from '../../components/navigation/AgencyHeader';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { AppIcon, AppIconName } from '../../components/common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';

interface PlaceholderScreenProps {
  moduleTitle: string;
  moduleSubtitle?: string;
  iconName: AppIconName;
  activeRoute: keyof RootStackParamList;
}

export const PlaceholderScreen: React.FC<PlaceholderScreenProps> = ({
  moduleTitle,
  moduleSubtitle,
  iconName,
  activeRoute,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <View style={styles.root}>
      {/* Native App Header */}
      <AgencyHeader
        title={moduleTitle}
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
      />

      {/* Navigation Drawer */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute={activeRoute}
      />

      {/* Content Body */}
      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, 20) },
        ]}>
        {/* Module Badge & Icon */}
        <View style={styles.iconCircle}>
          <AppIcon name={iconName} size={32} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>{moduleTitle}</Text>
        <Text style={styles.subtitle}>
          {moduleSubtitle ||
            'This module is configured in the AgencyOS navigation structure and is queued for integration in the upcoming phase.'}
        </Text>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <View style={styles.statusDot} />
            <Text style={styles.statusLabel}>NAVIGATION STRUCTURE READY</Text>
          </View>
          <Text style={styles.statusDescription}>
            Routing, permission structure, and layout hooks are fully prepared.
            Integration of module-specific forms, tables, and actions will be
            established in the next phase.
          </Text>
        </View>

        {/* Back to Dashboard CTA */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Dashboard')}
          style={styles.actionBtn}>
          <AppIcon name="dashboard" size={17} color={COLORS.white} />
          <Text style={styles.actionBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 2,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    ...SHADOWS.md,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.xl,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textDark,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    maxWidth: 320,
  },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 16,
    marginTop: 24,
    width: '100%',
    maxWidth: 340,
    ...SHADOWS.sm,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  statusDescription: {
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: 28,
    ...SHADOWS.md,
  },
  actionBtnText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
});

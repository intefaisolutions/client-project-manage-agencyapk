import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useIsFocused, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import {
  AgencyEmailAccount,
  CreateEmailAccountPayload,
  NotificationSettingsData,
  QuotationSettingsData,
  settingsService,
  StatusConfigItem,
  TATSetting,
} from '../../api/settings.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

type HubTab = 'statuses' | 'tat' | 'notifications' | 'email' | 'quotations';

const HUB_TABS: { id: HubTab; label: string }[] = [
  { id: 'statuses', label: 'Status Config' },
  { id: 'tat', label: 'TAT Rules' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'email', label: 'Email / SMTP' },
  { id: 'quotations', label: 'Quotations' },
];

const ENTITY_TYPES = ['Task', 'Content', 'Project', 'Lead'] as const;
const PRESET_COLORS = [
  '#64748B',
  '#3B82F6',
  '#8B5CF6',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
  '#6366F1',
];

export default function SettingsHubScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'SettingsHub'>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<HubTab>(
    route.params?.tab || 'statuses',
  );
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Status Config
  const [selectedEntity, setSelectedEntity] = useState<string>('Task');
  const [statuses, setStatuses] = useState<StatusConfigItem[]>([]);
  const [statusLoading, setStatusLoading] = useState(true);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<StatusConfigItem | null>(null);
  const [stCode, setStCode] = useState('');
  const [stLabel, setStLabel] = useState('');
  const [stColor, setStColor] = useState('#3B82F6');
  const [stOrder, setStOrder] = useState('1');
  const [stIsFinal, setStIsFinal] = useState(false);
  const [stIsActive, setStIsActive] = useState(true);
  const [stSubmitting, setStSubmitting] = useState(false);

  // TAT
  const [tatList, setTatList] = useState<TATSetting[]>([]);
  const [tatLoading, setTatLoading] = useState(true);
  const [tatSaving, setTatSaving] = useState(false);
  const [newTaskType, setNewTaskType] = useState('');
  const [newTatDays, setNewTatDays] = useState('1');

  // Notifications
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifForm, setNotifForm] = useState<NotificationSettingsData>({
    emailAlerts: {
      taskAssigned: true,
      taskOverdue: true,
      shootScheduled: true,
      clientApproval: true,
    },
    inAppAlerts: {
      statusChanges: true,
      mentions: true,
      chatMessages: true,
      fileUploads: true,
    },
    frequency: 'INSTANT',
  });

  // Email / SMTP
  const [emailAccounts, setEmailAccounts] = useState<AgencyEmailAccount[]>([]);
  const [emailLoading, setEmailLoading] = useState(true);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<AgencyEmailAccount | null>(null);
  const [emLabel, setEmLabel] = useState('');
  const [emHost, setEmHost] = useState('');
  const [emPort, setEmPort] = useState('587');
  const [emSecure, setEmSecure] = useState(false);
  const [emUser, setEmUser] = useState('');
  const [emPass, setEmPass] = useState('');
  const [emFrom, setEmFrom] = useState('');
  const [emIsDefault, setEmIsDefault] = useState(false);
  const [emIsActive, setEmIsActive] = useState(true);
  const [emSubmitting, setEmSubmitting] = useState(false);
  const [emError, setEmError] = useState<string | null>(null);

  // Quotation Settings
  const [quotLoading, setQuotLoading] = useState(true);
  const [quotSaving, setQuotSaving] = useState(false);
  const [quotForm, setQuotForm] = useState<QuotationSettingsData>({
    branding: { companyName: '', phone: '', email: '', gstNumber: '', address: '' },
    appearance: { template: 'Modern', primaryColor: '#4F46E5', currency: 'INR ₹' },
    defaults: { validityDays: 15, termsAndConditions: '', notes: '' },
  });

  useEffect(() => {
    if (route.params?.tab) {
      setActiveTab(route.params.tab);
    }
  }, [route.params?.tab]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isEmailModalOpen) {
        if (!emSubmitting) setIsEmailModalOpen(false);
        return true;
      }
      if (isStatusModalOpen) {
        if (!stSubmitting) setIsStatusModalOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isEmailModalOpen, emSubmitting, isStatusModalOpen, stSubmitting, isDrawerOpen]);

  const loadStatuses = useCallback(async () => {
    setStatusLoading(true);
    try {
      setStatuses(await settingsService.getStatusConfigs(selectedEntity));
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load statuses.', type: 'error' });
    } finally {
      setStatusLoading(false);
    }
  }, [selectedEntity]);

  const loadTAT = useCallback(async () => {
    setTatLoading(true);
    try {
      setTatList(await settingsService.getTATSettings());
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load TAT settings.', type: 'error' });
    } finally {
      setTatLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const data = await settingsService.getNotificationSettings();
      setNotifForm({
        emailAlerts: {
          taskAssigned: data.emailAlerts?.taskAssigned ?? true,
          taskOverdue: data.emailAlerts?.taskOverdue ?? true,
          shootScheduled: data.emailAlerts?.shootScheduled ?? true,
          clientApproval: data.emailAlerts?.clientApproval ?? true,
        },
        inAppAlerts: {
          statusChanges: data.inAppAlerts?.statusChanges ?? true,
          mentions: data.inAppAlerts?.mentions ?? true,
          chatMessages: data.inAppAlerts?.chatMessages ?? true,
          fileUploads: data.inAppAlerts?.fileUploads ?? true,
        },
        frequency: data.frequency || 'INSTANT',
      });
    } catch {
      // keep defaults
    } finally {
      setNotifLoading(false);
    }
  }, []);

  const loadEmails = useCallback(async () => {
    setEmailLoading(true);
    try {
      const res = await settingsService.getEmailAccounts();
      setEmailAccounts(res.items || []);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load email accounts.', type: 'error' });
    } finally {
      setEmailLoading(false);
    }
  }, []);

  const loadQuotations = useCallback(async () => {
    setQuotLoading(true);
    try {
      const data = await settingsService.getQuotationSettings();
      setQuotForm({
        branding: data.branding || {},
        appearance: data.appearance || { template: 'Modern', primaryColor: '#4F46E5', currency: 'INR ₹' },
        defaults: data.defaults || {},
      });
    } catch {
      // keep defaults
    } finally {
      setQuotLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    if (activeTab === 'statuses') loadStatuses();
    else if (activeTab === 'tat') loadTAT();
    else if (activeTab === 'notifications') loadNotifications();
    else if (activeTab === 'email') loadEmails();
    else if (activeTab === 'quotations') loadQuotations();
  }, [
    isFocused,
    activeTab,
    loadStatuses,
    loadTAT,
    loadNotifications,
    loadEmails,
    loadQuotations,
  ]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'statuses') await loadStatuses();
      else if (activeTab === 'tat') await loadTAT();
      else if (activeTab === 'notifications') await loadNotifications();
      else if (activeTab === 'email') await loadEmails();
      else await loadQuotations();
    } finally {
      setRefreshing(false);
    }
  };

  // Status handlers
  const handleSaveStatus = async () => {
    if (!stCode.trim()) {
      Alert.alert('Validation', 'Status Key is required.');
      return;
    }
    setStSubmitting(true);
    try {
      await settingsService.upsertStatusConfig({
        entityType: selectedEntity,
        status: stCode.trim(),
        label: stLabel.trim() || stCode.trim(),
        color: stColor,
        order: parseInt(stOrder, 10) || 1,
        isFinal: stIsFinal,
        isActive: stIsActive,
      });
      setIsStatusModalOpen(false);
      setBanner({ text: 'Status saved.', type: 'success' });
      await loadStatuses();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save status.');
    } finally {
      setStSubmitting(false);
    }
  };

  const handleDeleteStatus = (id: string) => {
    Alert.alert('Delete Status', 'Remove this status stage?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await settingsService.deleteStatusConfig(id);
            await loadStatuses();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to delete status.', type: 'error' });
          }
        },
      },
    ]);
  };

  // Email handlers
  const handleSaveEmail = async () => {
    if (!emHost.trim() || !emUser.trim() || !emFrom.trim()) {
      setEmError('Host, Username, and From Address are required.');
      return;
    }
    const payload: CreateEmailAccountPayload = {
      label: emLabel.trim() || undefined,
      host: emHost.trim(),
      port: parseInt(emPort, 10) || 587,
      secure: emSecure,
      user: emUser.trim(),
      pass: emPass,
      from: emFrom.trim(),
      isDefault: emIsDefault,
      isActive: emIsActive,
    };
    setEmSubmitting(true);
    setEmError(null);
    try {
      if (editingEmail?._id) {
        const patch: any = { ...payload };
        if (!emPass) delete patch.pass;
        await settingsService.updateEmailAccount(editingEmail._id, patch);
      } else {
        await settingsService.createEmailAccount(payload);
      }
      setIsEmailModalOpen(false);
      setBanner({ text: 'SMTP account saved.', type: 'success' });
      await loadEmails();
    } catch (err: any) {
      setEmError(err?.message || 'Failed to save SMTP account.');
    } finally {
      setEmSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}>
          <AppIcon name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>Agency Settings</Text>
          <Text style={styles.topSub}>Statuses, TAT, notifications & SMTP</Text>
        </View>
      </View>

      <View style={styles.tabsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}>
          {HUB_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(t.id)}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {banner && (
        <View
          style={[
            styles.banner,
            banner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}>
          <Text
            style={[
              styles.bannerText,
              { color: banner.type === 'success' ? '#065F46' : '#991B1B' },
            ]}>
            {banner.text}
          </Text>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#4F46E5']}
            />
          }>
          {/* 1. STATUS CONFIG */}
          {activeTab === 'statuses' && (
            <View style={{ gap: 12 }}>
              <View style={styles.entityRow}>
                {ENTITY_TYPES.map((ent) => {
                  const active = selectedEntity === ent;
                  return (
                    <TouchableOpacity
                      key={ent}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedEntity(ent)}>
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}>
                        {ent}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.rowBetween}>
                <Text style={styles.metaText}>{statuses.length} stage(s)</Text>
                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={() => {
                    setEditingStatus(null);
                    setStCode('');
                    setStLabel('');
                    setStColor('#3B82F6');
                    setStOrder(String(statuses.length + 1));
                    setStIsFinal(false);
                    setStIsActive(true);
                    setIsStatusModalOpen(true);
                  }}>
                  <AppIcon name="plus" size={14} color="#FFFFFF" />
                  <Text style={styles.smallBtnText}>Add Status</Text>
                </TouchableOpacity>
              </View>

              {statusLoading ? (
                <ActivityIndicator size="large" color="#4F46E5" />
              ) : (
                statuses.map((st) => (
                  <View key={st._id} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.rowBetween}>
                      <View style={styles.rowGap}>
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: st.color || '#3B82F6' },
                          ]}
                        />
                        <View>
                          <Text style={styles.itemTitle}>
                            {st.label || st.status}
                          </Text>
                          <Text style={styles.metaText}>
                            Key: {st.status} • Order #{st.order}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.rowGap}>
                        <TouchableOpacity
                          style={styles.iconAction}
                          onPress={() => {
                            setEditingStatus(st);
                            setStCode(st.status);
                            setStLabel(st.label || st.status);
                            setStColor(st.color || '#3B82F6');
                            setStOrder(String(st.order ?? 1));
                            setStIsFinal(Boolean(st.isFinal));
                            setStIsActive(st.isActive !== false);
                            setIsStatusModalOpen(true);
                          }}>
                          <AppIcon name="edit" size={15} color="#4F46E5" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.iconAction}
                          onPress={() => handleDeleteStatus(st._id)}>
                          <AppIcon name="trash" size={15} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* 2. TAT RULES */}
          {activeTab === 'tat' &&
            (tatLoading ? (
              <ActivityIndicator size="large" color="#4F46E5" />
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Add Task Type TAT</Text>
                  <View style={styles.rowGap}>
                    <TextInput
                      value={newTaskType}
                      onChangeText={setNewTaskType}
                      placeholder="Task type (e.g. Reel Edit)"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={newTatDays}
                      onChangeText={(t) => setNewTatDays(t.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      style={[styles.input, { width: 64, textAlign: 'center' }]}
                    />
                    <TouchableOpacity
                      style={styles.addIconBtn}
                      onPress={() => {
                        if (!newTaskType.trim()) return;
                        setTatList((p) => [
                          ...p,
                          {
                            id: `tat_${Date.now()}`,
                            taskType: newTaskType.trim(),
                            days: Math.max(1, parseInt(newTatDays, 10) || 1),
                          },
                        ]);
                        setNewTaskType('');
                        setNewTatDays('1');
                      }}>
                      <AppIcon name="plus" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Configured Benchmarks</Text>
                  {tatList.map((t) => (
                    <View key={t.id} style={styles.tatRow}>
                      <Text style={{ flex: 1, fontWeight: '600', color: '#0F172A' }}>
                        {t.taskType}
                      </Text>
                      <TextInput
                        value={String(t.days)}
                        onChangeText={(v) => {
                          const days = Math.max(0, parseInt(v, 10) || 0);
                          setTatList((p) =>
                            p.map((x) => (x.id === t.id ? { ...x, days } : x)),
                          );
                        }}
                        keyboardType="number-pad"
                        style={styles.tatInput}
                      />
                      <Text style={styles.metaText}>days</Text>
                      <TouchableOpacity
                        style={styles.iconAction}
                        onPress={() =>
                          setTatList((p) => p.filter((x) => x.id !== t.id))
                        }>
                        <AppIcon name="trash" size={15} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={[styles.primaryBtn, tatSaving && { opacity: 0.65 }]}
                    disabled={tatSaving}
                    onPress={async () => {
                      setTatSaving(true);
                      try {
                        await settingsService.updateTATSettings(tatList);
                        setBanner({ text: 'TAT settings saved.', type: 'success' });
                      } catch (err: any) {
                        setBanner({
                          text: err?.message || 'Failed to save TAT.',
                          type: 'error',
                        });
                      } finally {
                        setTatSaving(false);
                      }
                    }}>
                    {tatSaving && <ActivityIndicator size="small" color="#FFFFFF" />}
                    <Text style={styles.primaryBtnText}>Save TAT Settings</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

          {/* 3. NOTIFICATIONS */}
          {activeTab === 'notifications' &&
            (notifLoading ? (
              <ActivityIndicator size="large" color="#4F46E5" />
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Email Alerts</Text>
                  {(
                    [
                      ['taskAssigned', 'Task Assigned'],
                      ['taskOverdue', 'Task Overdue'],
                      ['shootScheduled', 'Shoot Scheduled'],
                      ['clientApproval', 'Client Approval'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <View key={k} style={styles.switchRow}>
                      <Text style={styles.switchLabel}>{lbl}</Text>
                      <Switch
                        value={Boolean(notifForm.emailAlerts?.[k])}
                        onValueChange={(v) =>
                          setNotifForm((p) => ({
                            ...p,
                            emailAlerts: { ...p.emailAlerts, [k]: v },
                          }))
                        }
                      />
                    </View>
                  ))}
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>In-App Alerts</Text>
                  {(
                    [
                      ['statusChanges', 'Status Changes'],
                      ['mentions', 'Mentions (@)'],
                      ['chatMessages', 'Chat Messages'],
                      ['fileUploads', 'File Uploads'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <View key={k} style={styles.switchRow}>
                      <Text style={styles.switchLabel}>{lbl}</Text>
                      <Switch
                        value={Boolean(notifForm.inAppAlerts?.[k])}
                        onValueChange={(v) =>
                          setNotifForm((p) => ({
                            ...p,
                            inAppAlerts: { ...p.inAppAlerts, [k]: v },
                          }))
                        }
                      />
                    </View>
                  ))}

                  <Text style={[styles.label, { marginTop: 12 }]}>
                    DISPATCH FREQUENCY
                  </Text>
                  <View style={styles.rowGap}>
                    {(['INSTANT', 'DAILY_DIGEST', 'OFF'] as const).map((f) => {
                      const active = notifForm.frequency === f;
                      return (
                        <TouchableOpacity
                          key={f}
                          style={[
                            styles.chip,
                            { flex: 1 },
                            active && styles.chipActive,
                          ]}
                          onPress={() =>
                            setNotifForm((p) => ({ ...p, frequency: f }))
                          }>
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}>
                            {f === 'INSTANT'
                              ? 'Instant'
                              : f === 'DAILY_DIGEST'
                                ? 'Daily'
                                : 'Off'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.primaryBtn,
                      { marginTop: 14 },
                      notifSaving && { opacity: 0.65 },
                    ]}
                    disabled={notifSaving}
                    onPress={async () => {
                      setNotifSaving(true);
                      try {
                        await settingsService.updateNotificationSettings(notifForm);
                        setBanner({
                          text: 'Notification preferences saved.',
                          type: 'success',
                        });
                      } catch (err: any) {
                        setBanner({
                          text: err?.message || 'Failed to save.',
                          type: 'error',
                        });
                      } finally {
                        setNotifSaving(false);
                      }
                    }}>
                    {notifSaving && <ActivityIndicator size="small" color="#FFFFFF" />}
                    <Text style={styles.primaryBtnText}>Save Preferences</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

          {/* 4. EMAIL / SMTP */}
          {activeTab === 'email' && (
            <View style={{ gap: 12 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.metaText}>
                  {emailAccounts.length} SMTP account(s)
                </Text>
                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={() => {
                    setEditingEmail(null);
                    setEmLabel('');
                    setEmHost('');
                    setEmPort('587');
                    setEmSecure(false);
                    setEmUser('');
                    setEmPass('');
                    setEmFrom('');
                    setEmIsDefault(false);
                    setEmIsActive(true);
                    setEmError(null);
                    setIsEmailModalOpen(true);
                  }}>
                  <AppIcon name="plus" size={14} color="#FFFFFF" />
                  <Text style={styles.smallBtnText}>Add SMTP</Text>
                </TouchableOpacity>
              </View>

              {emailLoading ? (
                <ActivityIndicator size="large" color="#4F46E5" />
              ) : (
                emailAccounts.map((acc) => (
                  <View key={acc._id} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>
                          {acc.label || acc.user}{' '}
                          {acc.isDefault ? '(Default)' : ''}
                        </Text>
                        <Text style={styles.metaText}>
                          {acc.host}:{acc.port} • {acc.from}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: acc.isActive ? '#059669' : '#DC2626',
                        }}>
                        {acc.isActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                    <View style={styles.emailActions}>
                      {!acc.isDefault && acc._id && (
                        <TouchableOpacity
                          onPress={async () => {
                            await settingsService.setDefaultEmailAccount(acc._id!);
                            loadEmails();
                          }}>
                          <Text style={styles.linkBlue}>Set Default</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => {
                          setEditingEmail(acc);
                          setEmLabel(acc.label || '');
                          setEmHost(acc.host || '');
                          setEmPort(String(acc.port || 587));
                          setEmSecure(Boolean(acc.secure));
                          setEmUser(acc.user || '');
                          setEmPass('');
                          setEmFrom(acc.from || '');
                          setEmIsDefault(Boolean(acc.isDefault));
                          setEmIsActive(acc.isActive !== false);
                          setEmError(null);
                          setIsEmailModalOpen(true);
                        }}>
                        <Text style={styles.linkBlue}>Edit</Text>
                      </TouchableOpacity>
                      {acc._id && (
                        <TouchableOpacity
                          onPress={async () => {
                            await settingsService.toggleEmailAccountActive(acc._id!);
                            loadEmails();
                          }}>
                          <Text style={styles.linkAmber}>
                            {acc.isActive ? 'Disable' : 'Enable'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {acc._id && (
                        <TouchableOpacity
                          onPress={() =>
                            Alert.alert('Delete', `Delete ${acc.user}?`, [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Delete',
                                style: 'destructive',
                                onPress: async () => {
                                  await settingsService.deleteEmailAccount(acc._id!);
                                  loadEmails();
                                },
                              },
                            ])
                          }>
                          <Text style={styles.linkRed}>Delete</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* 5. QUOTATION SETTINGS */}
          {activeTab === 'quotations' &&
            (quotLoading ? (
              <ActivityIndicator size="large" color="#4F46E5" />
            ) : (
              <View style={[styles.card, SHADOWS.sm]}>
                <Text style={styles.cardHeading}>Quotation Branding & Defaults</Text>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>COMPANY NAME</Text>
                  <TextInput
                    value={quotForm.branding?.companyName || ''}
                    onChangeText={(v) =>
                      setQuotForm((p) => ({
                        ...p,
                        branding: { ...p.branding, companyName: v },
                      }))
                    }
                    style={styles.input}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>BRANDING EMAIL</Text>
                  <TextInput
                    value={quotForm.branding?.email || ''}
                    onChangeText={(v) =>
                      setQuotForm((p) => ({
                        ...p,
                        branding: { ...p.branding, email: v },
                      }))
                    }
                    autoCapitalize="none"
                    style={styles.input}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>DEFAULT VALIDITY (DAYS)</Text>
                  <TextInput
                    value={String(quotForm.defaults?.validityDays ?? 15)}
                    onChangeText={(v) =>
                      setQuotForm((p) => ({
                        ...p,
                        defaults: {
                          ...p.defaults,
                          validityDays: parseInt(v.replace(/[^0-9]/g, ''), 10) || 15,
                        },
                      }))
                    }
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>DEFAULT TERMS & CONDITIONS</Text>
                  <TextInput
                    value={quotForm.defaults?.termsAndConditions || ''}
                    onChangeText={(v) =>
                      setQuotForm((p) => ({
                        ...p,
                        defaults: { ...p.defaults, termsAndConditions: v },
                      }))
                    }
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    style={[styles.input, { minHeight: 80 }]}
                  />
                </View>
                <TouchableOpacity
                  style={[styles.primaryBtn, quotSaving && { opacity: 0.65 }]}
                  disabled={quotSaving}
                  onPress={async () => {
                    setQuotSaving(true);
                    try {
                      await settingsService.updateQuotationSettings(quotForm);
                      setBanner({ text: 'Quotation settings saved.', type: 'success' });
                    } catch (err: any) {
                      setBanner({ text: err?.message || 'Failed to save.', type: 'error' });
                    } finally {
                      setQuotSaving(false);
                    }
                  }}>
                  {quotSaving && <ActivityIndicator size="small" color="#FFFFFF" />}
                  <Text style={styles.primaryBtnText}>Save Quotation Settings</Text>
                </TouchableOpacity>
              </View>
            ))}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Status Modal */}
      <Modal
        visible={isStatusModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsStatusModalOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback onPress={() => setIsStatusModalOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editingStatus ? 'Edit Status' : `Add ${selectedEntity} Status`}
              </Text>
              <TouchableOpacity onPress={() => setIsStatusModalOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>STATUS KEY *</Text>
                <TextInput
                  value={stCode}
                  onChangeText={setStCode}
                  editable={!editingStatus}
                  placeholder="IN_REVIEW"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DISPLAY LABEL</Text>
                <TextInput
                  value={stLabel}
                  onChangeText={setStLabel}
                  placeholder="In Review"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>COLOR</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {PRESET_COLORS.map((hex) => (
                    <TouchableOpacity
                      key={hex}
                      style={[
                        styles.colorOpt,
                        { backgroundColor: hex },
                        stColor === hex && { borderWidth: 3, borderColor: '#0F172A' },
                      ]}
                      onPress={() => setStColor(hex)}
                    />
                  ))}
                </View>
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Final Stage</Text>
                <Switch value={stIsFinal} onValueChange={setStIsFinal} />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Active</Text>
                <Switch value={stIsActive} onValueChange={setStIsActive} />
              </View>
            </ScrollView>
            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={stSubmitting}
                onPress={handleSaveStatus}>
                <Text style={styles.primaryBtnText}>Save Status</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Email Modal */}
      <Modal
        visible={isEmailModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsEmailModalOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback onPress={() => setIsEmailModalOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editingEmail ? 'Edit SMTP' : 'Add SMTP Account'}
              </Text>
              <TouchableOpacity onPress={() => setIsEmailModalOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {emError && <Text style={{ color: '#DC2626', marginBottom: 10 }}>{emError}</Text>}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>LABEL</Text>
                <TextInput value={emLabel} onChangeText={setEmLabel} style={styles.input} />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>SMTP HOST *</Text>
                <TextInput
                  value={emHost}
                  onChangeText={setEmHost}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PORT *</Text>
                <TextInput
                  value={emPort}
                  onChangeText={(t) => setEmPort(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>USERNAME *</Text>
                <TextInput
                  value={emUser}
                  onChangeText={setEmUser}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PASSWORD</Text>
                <TextInput
                  value={emPass}
                  onChangeText={setEmPass}
                  secureTextEntry
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>FROM ADDRESS *</Text>
                <TextInput
                  value={emFrom}
                  onChangeText={setEmFrom}
                  autoCapitalize="none"
                  style={styles.input}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>SSL / TLS</Text>
                <Switch value={emSecure} onValueChange={setEmSecure} />
              </View>
            </ScrollView>
            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.primaryBtn}
                disabled={emSubmitting}
                onPress={handleSaveEmail}>
                <Text style={styles.primaryBtnText}>Save SMTP Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="SettingsHub"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  topSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  tabsBar: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tabsScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tabPill: {
    paddingHorizontal: 15,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  banner: { marginHorizontal: 16, marginTop: 10, padding: 10, borderRadius: 10, borderWidth: 1 },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { fontSize: 13, fontWeight: '600' },
  scrollContent: { padding: 16, gap: 12 },
  entityRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 12, color: '#64748B' },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 10,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  cardHeading: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  iconAction: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  fieldGroup: { marginBottom: 12 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', letterSpacing: 0.5, marginBottom: 6 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 44,
  },
  addIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tatInput: {
    width: 54,
    minHeight: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    textAlign: 'center',
    fontWeight: '700',
    color: '#0F172A',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4F46E5',
    minHeight: 46,
    borderRadius: 12,
    marginTop: 10,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  emailActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  linkBlue: { fontSize: 12, fontWeight: '700', color: '#4F46E5' },
  linkAmber: { fontSize: 12, fontWeight: '700', color: '#D97706' },
  linkRed: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingTop: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  colorOpt: { width: 30, height: 30, borderRadius: 15 },
  sheetFooter: { paddingHorizontal: 20, paddingTop: 10 },
});

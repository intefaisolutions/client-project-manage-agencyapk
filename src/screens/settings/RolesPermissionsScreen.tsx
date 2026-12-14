import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import {
  APP_MODULE_PERMISSIONS,
  extractPermissionCodes,
  formatPermissionsForPayload,
  RoleItem,
  rolesService,
} from '../../api/roles.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

const STATUS_TABS = ['All', 'ACTIVE', 'INACTIVE'] as const;

export default function RolesPermissionsScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>('All');

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isFormOpen) {
        if (!submitting) setIsFormOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isFormOpen, submitting, isDrawerOpen]);

  const loadRoles = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await rolesService.getRoles({
          search: debouncedSearch.trim() || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
          limit: 50,
        });
        setRoles(res.items || []);
      } catch (err: any) {
        setError(err?.message || 'Failed to load roles.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, statusFilter],
  );

  useEffect(() => {
    if (isFocused) loadRoles();
  }, [isFocused, loadRoles]);

  const handleOpenCreate = () => {
    setEditingRole(null);
    setFormName('');
    setFormDesc('');
    setFormStatus('ACTIVE');
    setSelectedCodes([]);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (role: RoleItem) => {
    setEditingRole(role);
    setFormName(role.name || '');
    setFormDesc(role.description || '');
    setFormStatus(role.status || 'ACTIVE');
    setSelectedCodes(extractPermissionCodes(role));
    setFormError(null);
    setIsFormOpen(true);
  };

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSaveRole = async () => {
    if (!formName.trim()) {
      setFormError('Role Name is required.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        name: formName.trim(),
        description: formDesc.trim() || undefined,
        status: formStatus,
        permissions: formatPermissionsForPayload(selectedCodes),
      };
      if (editingRole?._id) {
        await rolesService.updateRole(editingRole._id, payload);
        setBanner({ text: `Role "${payload.name}" updated.`, type: 'success' });
      } else {
        await rolesService.createRole(payload);
        setBanner({ text: `Role "${payload.name}" created.`, type: 'success' });
      }
      setIsFormOpen(false);
      await loadRoles();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save role.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = (role: RoleItem) => {
    const nextStatus = role.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    Alert.alert(
      `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} Role`,
      `Mark "${role.name}" as ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await rolesService.updateRoleStatus(role._id, nextStatus);
              setBanner({ text: `Role "${role.name}" updated.`, type: 'success' });
              await loadRoles();
            } catch (err: any) {
              setBanner({ text: err?.message || 'Failed to update status.', type: 'error' });
            }
          },
        },
      ],
    );
  };

  const handleDeleteRole = (role: RoleItem) => {
    if (role.usersCount && role.usersCount > 0) {
      Alert.alert(
        'Cannot Delete Role',
        `"${role.name}" is assigned to ${role.usersCount} user(s). Reassign them first.`,
      );
      return;
    }
    Alert.alert('Delete Role', `Delete "${role.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await rolesService.deleteRole(role._id);
            setBanner({ text: `Role "${role.name}" deleted.`, type: 'success' });
            await loadRoles();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to delete role.', type: 'error' });
          }
        },
      },
    ]);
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
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>Roles & Permissions</Text>
          <Text style={styles.topSub}>Access control & RBAC matrix</Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCreate}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>New Role</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterSection}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search roles..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
        <View style={styles.tabsRow}>
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setStatusFilter(tab)}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab === 'All' ? 'All' : tab === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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

      <FlatList
        data={loading || error ? [] : roles}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadRoles(true)}
            colors={['#4F46E5']}
          />
        }
        renderItem={({ item }) => {
          const isActive = item.status === 'ACTIVE';
          const permCount =
            item.permissionsCount ?? extractPermissionCodes(item).length;
          return (
            <View style={[styles.card, SHADOWS.sm]}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSub} numberOfLines={2}>
                    {item.description || 'No description'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: isActive ? '#ECFDF5' : '#FEF2F2' },
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      { color: isActive ? '#047857' : '#B91C1C' },
                    ]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.metaText}>
                {permCount} permission(s) • {item.usersCount ?? 0} user(s)
              </Text>

              <View style={styles.cardDivider} />

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleOpenEdit(item)}>
                  <AppIcon name="edit" size={14} color="#4F46E5" />
                  <Text style={[styles.actionText, { color: '#4F46E5' }]}>
                    Edit & Matrix
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleToggleStatus(item)}>
                  <AppIcon
                    name={isActive ? 'close' : 'check'}
                    size={14}
                    color={isActive ? '#D97706' : '#059669'}
                  />
                  <Text
                    style={[
                      styles.actionText,
                      { color: isActive ? '#D97706' : '#059669' },
                    ]}>
                    {isActive ? 'Disable' : 'Enable'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleDeleteRole(item)}>
                  <AppIcon name="trash" size={14} color="#DC2626" />
                  <Text style={[styles.actionText, { color: '#DC2626' }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={styles.stateTitle}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => loadRoles()}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.centerBox}>
              <Text style={styles.stateTitle}>No roles found</Text>
            </View>
          )
        }
      />

      {/* Create / Edit Role + Permissions Matrix Modal */}
      <Modal
        visible={isFormOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!submitting) setIsFormOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!submitting) setIsFormOpen(false);
            }}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editingRole ? 'Edit Role & Permissions' : 'Create Role'}
              </Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsFormOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {formError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>ROLE NAME *</Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="e.g. Account Manager"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DESCRIPTION</Text>
                <TextInput
                  value={formDesc}
                  onChangeText={setFormDesc}
                  placeholder="Role responsibilities..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <Text style={styles.label}>
                PERMISSIONS MATRIX ({selectedCodes.length} selected)
              </Text>
              {APP_MODULE_PERMISSIONS.map((mod) => (
                <View key={mod.module} style={styles.modCard}>
                  <Text style={styles.modTitle}>{mod.label}</Text>
                  <View style={styles.actRow}>
                    {mod.actions.map((act) => {
                      const code = `${mod.module}.${act}`;
                      const checked = selectedCodes.includes(code);
                      return (
                        <TouchableOpacity
                          key={code}
                          style={[
                            styles.actChip,
                            checked && styles.actChipActive,
                          ]}
                          onPress={() => toggleCode(code)}>
                          <Text
                            style={[
                              styles.actChipText,
                              checked && styles.actChipTextActive,
                            ]}>
                            {act === 'updated' ? 'Edit' : act.toUpperCase()}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={submitting}
                onPress={() => setIsFormOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
                disabled={submitting}
                onPress={handleSaveRole}>
                {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>Save Role</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="RolesPermissions"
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
  topTitleWrap: { flex: 1 },
  topTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  topSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 13,
    minHeight: 44,
    borderRadius: 12,
    gap: 5,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A', paddingVertical: 8 },
  tabsRow: { flexDirection: 'row', gap: 8 },
  tabPill: {
    paddingHorizontal: 16,
    minHeight: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  banner: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { fontSize: 13, fontWeight: '600' },
  listContent: { paddingHorizontal: 16, paddingTop: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 14, alignSelf: 'flex-start' },
  statusText: { fontSize: 10, fontWeight: '700' },
  metaText: { fontSize: 12, color: '#475569', marginTop: 8 },
  cardDivider: { height: 1, backgroundColor: '#F1F5F9', marginTop: 10, marginBottom: 4 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 42 },
  actionText: { fontSize: 12, fontWeight: '600' },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  stateTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  retryBtn: {
    marginTop: 12,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 18,
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: { color: '#4F46E5', fontWeight: '700' },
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
    maxHeight: '88%',
    paddingTop: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  fieldGroup: { marginBottom: 14 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 46,
  },
  modCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    marginBottom: 8,
  },
  modTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  actRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  actChipActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  actChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  actChipTextActive: { color: '#FFFFFF' },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
  },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

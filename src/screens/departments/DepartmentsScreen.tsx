import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AgencyHeader } from '../../components/navigation/AgencyHeader';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { AppIcon } from '../../components/common/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY, RADIUS } from '../../constants/theme';
import {
  departmentsService,
  DepartmentItem,
  DepartmentStats,
  CreateDepartmentPayload,
} from '../../api/departments.service';

interface FormState {
  name: string;
  description: string;
  sortOrder: number;
  status: 'ACTIVE' | 'INACTIVE';
}

const emptyFormState: FormState = {
  name: '',
  description: '',
  sortOrder: 0,
  status: 'ACTIVE',
};

export default function DepartmentsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Drawer & Nav state
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Listing state
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [stats, setStats] = useState<DepartmentStats>({
    totalDepartments: 0,
    activeDepartments: 0,
    inactiveDepartments: 0,
    totalTeamMembers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Form Modal (Create / Edit)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentItem | null>(null);
  const [formData, setFormData] = useState<FormState>(emptyFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail Modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentItem | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Banner message
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  // Fetch departments & stats
  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [deptRes, statsRes] = await Promise.all([
        departmentsService.getDepartments({
          page,
          limit,
          search: searchQuery.trim() || undefined,
          status: statusFilter,
        }),
        departmentsService.getDepartmentStats(),
      ]);

      setDepartments(deptRes.items);
      setTotal(deptRes.total);
      setStats(statsRes);
    } catch (err: any) {
      console.error('Failed to load departments:', err);
      setBannerMessage({
        text: err?.message || 'Failed to load departments from server.',
        type: 'error',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, searchQuery, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Android hardware back press
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
        return true;
      }
      if (isFormModalOpen) {
        setIsFormModalOpen(false);
        return true;
      }
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      navigation.navigate('Dashboard');
      return true;
    });
    return () => backHandler.remove();
  }, [isDetailModalOpen, isFormModalOpen, drawerOpen, navigation]);

  const handleOpenCreate = () => {
    setEditingDepartment(null);
    setFormData(emptyFormState);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (dept: DepartmentItem) => {
    setEditingDepartment(dept);
    setFormData({
      name: dept.name,
      description: dept.description || '',
      sortOrder: dept.sortOrder || 0,
      status: dept.status || 'ACTIVE',
    });
    setFormErrors({});
    setIsFormModalOpen(true);
    if (isDetailModalOpen) {
      setIsDetailModalOpen(false);
    }
  };

  const handleOpenDetails = async (dept: DepartmentItem) => {
    setSelectedDepartment(dept);
    setIsDetailModalOpen(true);
    try {
      setLoadingDetails(true);
      const detailed = await departmentsService.getDepartmentById(dept._id);
      setSelectedDepartment(detailed);
    } catch (err) {
      console.error('Failed to load department details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Department Name is required.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setBannerMessage(null);

    try {
      const payload: CreateDepartmentPayload = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        sortOrder: Number(formData.sortOrder) || 0,
        status: formData.status,
      };

      if (editingDepartment) {
        await departmentsService.updateDepartment(editingDepartment._id, payload);
        setBannerMessage({
          text: `Department "${payload.name}" updated successfully.`,
          type: 'success',
        });
      } else {
        await departmentsService.createDepartment(payload);
        setBannerMessage({
          text: `Department "${payload.name}" created successfully.`,
          type: 'success',
        });
      }

      setIsFormModalOpen(false);
      loadData();

      setTimeout(() => setBannerMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to save department:', err);
      setFormErrors({
        submit: err?.message || 'Failed to save department. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = (dept: DepartmentItem) => {
    const nextStatus = dept.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionWord = nextStatus === 'ACTIVE' ? 'activate' : 'deactivate';

    Alert.alert(
      `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} Department`,
      `Are you sure you want to ${actionWord} the "${dept.name}" department?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate',
          style: nextStatus === 'ACTIVE' ? 'default' : 'destructive',
          onPress: async () => {
            try {
              await departmentsService.updateDepartmentStatus(dept._id, nextStatus);
              setBannerMessage({
                text: `Department "${dept.name}" marked as ${nextStatus}.`,
                type: 'success',
              });
              if (selectedDepartment && selectedDepartment._id === dept._id) {
                setSelectedDepartment({ ...selectedDepartment, status: nextStatus });
              }
              loadData();
              setTimeout(() => setBannerMessage(null), 4000);
            } catch (err: any) {
              Alert.alert('Status Change Failed', err?.message || 'Unable to update status.');
            }
          },
        },
      ]
    );
  };

  const handleDelete = (dept: DepartmentItem) => {
    const membersCount = dept.memberCount || dept.teamMembers?.length || 0;

    if (membersCount > 0) {
      Alert.alert(
        'Cannot Delete Department',
        `Department "${dept.name}" has ${membersCount} assigned team member(s). Please reassign or remove all members before deleting this department.`,
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Department',
      `Are you sure you want to permanently delete "${dept.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await departmentsService.deleteDepartment(dept._id);
              setBannerMessage({
                text: `Department "${dept.name}" deleted successfully.`,
                type: 'success',
              });
              if (isDetailModalOpen) {
                setIsDetailModalOpen(false);
              }
              loadData();
              setTimeout(() => setBannerMessage(null), 4000);
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Unable to delete department.');
            }
          },
        },
      ]
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <View style={styles.root}>
      {/* ── Native App Header ── */}
      <AgencyHeader
        title="Departments"
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
        showSearchBar={false}
      />

      {/* ── Navigation Drawer ── */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="DepartmentManagement"
      />

      {/* ── Main Scroll View ── */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Page Title & Add Button */}
        <View style={styles.titleSection}>
          <View style={styles.titleTextWrap}>
            <Text style={styles.pageTitle}>Departments</Text>
            <Text style={styles.pageSubtitle}>
              Manage the departments used across your agency team.
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleOpenCreate}
            style={styles.createBtn}>
            <AppIcon name="plus" size={16} color={COLORS.white} />
            <Text style={styles.createBtnText}>Create Department</Text>
          </TouchableOpacity>
        </View>

        {/* Feedback Banner */}
        {bannerMessage && (
          <View
            style={[
              styles.bannerCard,
              bannerMessage.type === 'success'
                ? styles.bannerCardSuccess
                : styles.bannerCardError,
            ]}>
            <AppIcon
              name={bannerMessage.type === 'success' ? 'check' : 'alert'}
              size={18}
              color={
                bannerMessage.type === 'success'
                  ? COLORS.successText
                  : COLORS.dangerText
              }
            />
            <Text
              style={[
                styles.bannerText,
                bannerMessage.type === 'success'
                  ? styles.bannerTextSuccess
                  : styles.bannerTextError,
              ]}>
              {bannerMessage.text}
            </Text>
          </View>
        )}

        {/* Metric Summary Cards matching Web Admin */}
        <View style={styles.metricsGrid}>
          {/* Total */}
          <View style={styles.metricCard}>
            <View style={styles.metricCardTop}>
              <Text style={styles.metricCardLabel}>TOTAL DEPARTMENTS</Text>
              <AppIcon name="building" size={16} color={COLORS.textMuted} />
            </View>
            <Text style={styles.metricCardValue}>
              {stats.totalDepartments || total}
            </Text>
          </View>

          {/* Active */}
          <View style={styles.metricCard}>
            <View style={styles.metricCardTop}>
              <Text style={[styles.metricCardLabel, { color: COLORS.success }]}>
                ACTIVE
              </Text>
              <AppIcon name="check-circle" size={16} color={COLORS.success} />
            </View>
            <Text style={styles.metricCardValue}>{stats.activeDepartments}</Text>
          </View>

          {/* Inactive */}
          <View style={styles.metricCard}>
            <View style={styles.metricCardTop}>
              <Text style={styles.metricCardLabel}>INACTIVE</Text>
              <AppIcon name="close" size={15} color={COLORS.textMuted} />
            </View>
            <Text style={styles.metricCardValue}>{stats.inactiveDepartments}</Text>
          </View>
        </View>

        {/* Search & Status Filter Controls */}
        <View style={styles.filtersCard}>
          <View style={styles.searchRow}>
            <AppIcon name="search" size={16} color={COLORS.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={(val) => {
                setSearchQuery(val);
                setPage(1);
              }}
              placeholder="Search departments..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <AppIcon name="close" size={14} color={COLORS.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Status Filter Tabs */}
          <View style={styles.filterPillsRow}>
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((filter) => {
              const isActive = statusFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  activeOpacity={0.7}
                  onPress={() => {
                    setStatusFilter(filter);
                    setPage(1);
                  }}
                  style={[
                    styles.filterPill,
                    isActive && styles.filterPillActive,
                  ]}>
                  <Text
                    style={[
                      styles.filterPillText,
                      isActive && styles.filterPillTextActive,
                    ]}>
                    {filter === 'ALL'
                      ? 'All'
                      : filter === 'ACTIVE'
                      ? 'Active'
                      : 'Inactive'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Listing Container */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading departments...</Text>
          </View>
        ) : departments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <AppIcon name="building" size={32} color={COLORS.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No departments found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery.trim()
                ? `No departments matching "${searchQuery}".`
                : 'Define functional departments to organize your agency team.'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleOpenCreate}
              style={styles.emptyCreateBtn}>
              <AppIcon name="plus" size={15} color={COLORS.white} />
              <Text style={styles.emptyCreateBtnText}>Create Department</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.departmentsList}>
            {departments.map((dept) => {
              const membersCount =
                dept.memberCount || dept.teamMembers?.length || 0;
              const isActive = dept.status === 'ACTIVE';

              return (
                <View key={dept._id} style={styles.deptCard}>
                  {/* Card Header */}
                  <View style={styles.deptCardHeader}>
                    <View style={styles.deptTitleWrap}>
                      <View style={styles.deptIconBadge}>
                        <AppIcon name="building" size={18} color={COLORS.primary} />
                      </View>
                      <View style={styles.deptHeaderTexts}>
                        <Text style={styles.deptName}>{dept.name}</Text>
                        <View style={styles.metaBadgeRow}>
                          <View
                            style={[
                              styles.statusBadge,
                              isActive
                                ? styles.statusBadgeActive
                                : styles.statusBadgeInactive,
                            ]}>
                            <View
                              style={[
                                styles.statusBadgeDot,
                                isActive
                                  ? styles.statusBadgeDotActive
                                  : styles.statusBadgeDotInactive,
                              ]}
                            />
                            <Text
                              style={[
                                styles.statusBadgeText,
                                isActive
                                  ? styles.statusBadgeTextActive
                                  : styles.statusBadgeTextInactive,
                              ]}>
                              {isActive ? 'Active' : 'Inactive'}
                            </Text>
                          </View>

                          <View style={styles.membersBadge}>
                            <AppIcon
                              name="users"
                              size={12}
                              color={COLORS.textSecondary}
                            />
                            <Text style={styles.membersBadgeText}>
                              {membersCount} {membersCount === 1 ? 'member' : 'members'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Description snippet */}
                  {dept.description ? (
                    <Text style={styles.deptDescription} numberOfLines={2}>
                      {dept.description}
                    </Text>
                  ) : null}

                  {/* Card Actions Footer */}
                  <View style={styles.deptCardFooter}>
                    {/* View Details */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleOpenDetails(dept)}
                      style={styles.cardActionBtn}>
                      <AppIcon name="eye" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.cardActionBtnText}>Details</Text>
                    </TouchableOpacity>

                    {/* Edit */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleOpenEdit(dept)}
                      style={styles.cardActionBtn}>
                      <AppIcon name="edit" size={14} color={COLORS.textSecondary} />
                      <Text style={styles.cardActionBtnText}>Edit</Text>
                    </TouchableOpacity>

                    {/* Toggle Status */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleToggleStatus(dept)}
                      style={[
                        styles.cardActionBtn,
                        isActive
                          ? styles.cardActionBtnWarn
                          : styles.cardActionBtnSuccess,
                      ]}>
                      <AppIcon
                        name={isActive ? 'close' : 'check'}
                        size={13}
                        color={isActive ? COLORS.warningText : COLORS.successText}
                      />
                      <Text
                        style={[
                          styles.cardActionBtnText,
                          isActive
                            ? styles.cardActionTextWarn
                            : styles.cardActionTextSuccess,
                        ]}>
                        {isActive ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>

                    {/* Delete */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => handleDelete(dept)}
                      style={[styles.cardActionBtn, styles.cardActionBtnDanger]}>
                      <AppIcon name="trash" size={14} color={COLORS.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Pagination Bar */}
        {total > limit && (
          <View style={styles.paginationCard}>
            <Text style={styles.paginationText}>
              Showing {(page - 1) * limit + 1} to{' '}
              {Math.min(page * limit, total)} of {total}
            </Text>
            <View style={styles.paginationBtns}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}>
                <AppIcon name="back" size={14} color={COLORS.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.pageIndicator}>
                {page} / {totalPages}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={[
                  styles.pageBtn,
                  page >= totalPages && styles.pageBtnDisabled,
                ]}>
                <AppIcon
                  name="chevron-right"
                  size={14}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── CREATE / EDIT DEPARTMENT MODAL ── */}
      <Modal
        visible={isFormModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsFormModalOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableWithoutFeedback onPress={() => setIsFormModalOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleGroup}>
                <View style={styles.modalHeaderIconBadge}>
                  <AppIcon name="building" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.modalHeaderTitle}>
                    {editingDepartment ? 'Edit Department' : 'Create Department'}
                  </Text>
                  <Text style={styles.modalHeaderSubtitle}>
                    {editingDepartment
                      ? 'Update department details and configurations'
                      : 'Define a new functional department for team organization'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsFormModalOpen(false)}
                style={styles.modalCloseBtn}>
                <AppIcon name="close" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Error Message */}
            {formErrors.submit && (
              <View style={styles.modalErrorBanner}>
                <AppIcon name="alert" size={15} color={COLORS.dangerText} />
                <Text style={styles.modalErrorBannerText}>
                  {formErrors.submit}
                </Text>
              </View>
            )}

            {/* Form Fields */}
            <ScrollView
              contentContainerStyle={styles.modalFormContent}
              keyboardShouldPersistTaps="handled">
              {/* Department Name */}
              <View style={styles.modalFieldGroup}>
                <Text style={styles.modalFieldLabel}>
                  DEPARTMENT NAME <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  value={formData.name}
                  onChangeText={(val) => {
                    setFormData((prev) => ({ ...prev, name: val }));
                    if (formErrors.name) setFormErrors({});
                  }}
                  placeholder="Enter department name"
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="words"
                  style={[
                    styles.modalInput,
                    formErrors.name && styles.modalInputError,
                  ]}
                />
                {formErrors.name && (
                  <Text style={styles.modalFieldErrorText}>
                    {formErrors.name}
                  </Text>
                )}
              </View>

              {/* Description */}
              <View style={styles.modalFieldGroup}>
                <Text style={styles.modalFieldLabel}>DESCRIPTION</Text>
                <TextInput
                  value={formData.description}
                  onChangeText={(val) =>
                    setFormData((prev) => ({ ...prev, description: val }))
                  }
                  placeholder="Brief summary of department responsibilities and scope..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  numberOfLines={3}
                  style={[styles.modalInput, styles.modalMultilineInput]}
                />
              </View>

              {/* Display Order & Status Row */}
              <View style={styles.modalRowFields}>
                {/* Display Order */}
                <View style={[styles.modalFieldGroup, { flex: 1 }]}>
                  <Text style={styles.modalFieldLabel}>DISPLAY ORDER</Text>
                  <TextInput
                    value={String(formData.sortOrder)}
                    onChangeText={(val) =>
                      setFormData((prev) => ({
                        ...prev,
                        sortOrder: parseInt(val, 10) || 0,
                      }))
                    }
                    placeholder="0"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    style={styles.modalInput}
                  />
                </View>

                {/* Status Selector */}
                <View style={[styles.modalFieldGroup, { flex: 1 }]}>
                  <Text style={styles.modalFieldLabel}>STATUS</Text>
                  <View style={styles.statusToggleRow}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() =>
                        setFormData((prev) => ({ ...prev, status: 'ACTIVE' }))
                      }
                      style={[
                        styles.statusToggleBtn,
                        formData.status === 'ACTIVE' &&
                          styles.statusToggleBtnActive,
                      ]}>
                      <Text
                        style={[
                          styles.statusToggleBtnText,
                          formData.status === 'ACTIVE' &&
                            styles.statusToggleBtnTextActive,
                        ]}>
                        Active
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() =>
                        setFormData((prev) => ({ ...prev, status: 'INACTIVE' }))
                      }
                      style={[
                        styles.statusToggleBtn,
                        formData.status === 'INACTIVE' &&
                          styles.statusToggleBtnInactive,
                      ]}>
                      <Text
                        style={[
                          styles.statusToggleBtnText,
                          formData.status === 'INACTIVE' &&
                            styles.statusToggleBtnTextInactive,
                        ]}>
                        Inactive
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Modal Actions Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={() => setIsFormModalOpen(false)}
                disabled={isSubmitting}
                style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleFormSubmit}
                disabled={isSubmitting}
                style={[
                  styles.modalSubmitBtn,
                  isSubmitting && styles.saveBtnDisabled,
                ]}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalSubmitText}>
                    {editingDepartment ? 'Save Changes' : 'Create Department'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── DEPARTMENT DETAILS MODAL ── */}
      <Modal
        visible={isDetailModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailModalOpen(false)}>
        <View style={styles.detailModalOverlay}>
          <TouchableWithoutFeedback
            onPress={() => setIsDetailModalOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.detailDrawerContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}>
            {/* Detail Header */}
            <View style={styles.detailHeader}>
              <View style={styles.detailTitleGroup}>
                <View style={styles.detailIconBadge}>
                  <AppIcon name="building" size={20} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.detailTitleName}>
                    {selectedDepartment?.name}
                  </Text>
                  <Text style={styles.detailTitleSub}>
                    Department Details & Assigned Members
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsDetailModalOpen(false)}
                style={styles.modalCloseBtn}>
                <AppIcon name="close" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.detailScrollArea}
              contentContainerStyle={styles.detailScrollContent}>
              {/* Metadata Card */}
              <View style={styles.detailMetaCard}>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Status</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      selectedDepartment?.status === 'ACTIVE'
                        ? styles.statusBadgeActive
                        : styles.statusBadgeInactive,
                    ]}>
                    <View
                      style={[
                        styles.statusBadgeDot,
                        selectedDepartment?.status === 'ACTIVE'
                          ? styles.statusBadgeDotActive
                          : styles.statusBadgeDotInactive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusBadgeText,
                        selectedDepartment?.status === 'ACTIVE'
                          ? styles.statusBadgeTextActive
                          : styles.statusBadgeTextInactive,
                      ]}>
                      {selectedDepartment?.status === 'ACTIVE'
                        ? 'Active'
                        : 'Inactive'}
                    </Text>
                  </View>
                </View>

                {selectedDepartment?.description ? (
                  <View style={styles.detailMetaBlock}>
                    <Text style={styles.detailMetaLabel}>Description</Text>
                    <Text style={styles.detailMetaDescText}>
                      {selectedDepartment.description}
                    </Text>
                  </View>
                ) : null}

                <View style={[styles.detailMetaRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailMetaLabel}>Created Date</Text>
                  <Text style={styles.detailMetaValue}>
                    {selectedDepartment?.createdAt
                      ? new Date(
                          selectedDepartment.createdAt
                        ).toLocaleDateString()
                      : 'N/A'}
                  </Text>
                </View>
              </View>

              {/* Assigned Members Section */}
              <View style={styles.membersSectionHeader}>
                <View style={styles.membersSectionTitleWrap}>
                  <AppIcon name="users" size={16} color={COLORS.primary} />
                  <Text style={styles.membersSectionTitle}>
                    Assigned Team Members
                  </Text>
                </View>
                <View style={styles.membersCountPill}>
                  <Text style={styles.membersCountPillText}>
                    {selectedDepartment?.teamMembers?.length || 0}
                  </Text>
                </View>
              </View>

              {loadingDetails ? (
                <View style={styles.detailLoadingRow}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.detailLoadingText}>
                    Loading team members...
                  </Text>
                </View>
              ) : !selectedDepartment?.teamMembers ||
                selectedDepartment.teamMembers.length === 0 ? (
                <View style={styles.emptyMembersBox}>
                  <AppIcon name="users" size={24} color={COLORS.textMuted} />
                  <Text style={styles.emptyMembersText}>
                    No team members assigned
                  </Text>
                  <Text style={styles.emptyMembersSubText}>
                    Assign this department when creating or editing a team
                    member.
                  </Text>
                </View>
              ) : (
                <View style={styles.membersList}>
                  {selectedDepartment.teamMembers.map((member) => {
                    const initials = (
                      (member.firstName?.[0] || 'T') +
                      (member.lastName?.[0] || 'M')
                    ).toUpperCase();
                    const fullName = `${member.firstName || ''} ${
                      member.lastName || ''
                    }`.trim();

                    return (
                      <View key={member._id} style={styles.memberCard}>
                        <View style={styles.memberAvatar}>
                          <Text style={styles.memberAvatarText}>
                            {initials}
                          </Text>
                        </View>
                        <View style={styles.memberInfo}>
                          <Text style={styles.memberName}>{fullName}</Text>
                          <Text style={styles.memberSub}>
                            {member.designation || member.role || 'Member'} •{' '}
                            {member.email}
                          </Text>
                        </View>
                        <View style={styles.memberStatusTag}>
                          <Text style={styles.memberStatusTagText}>
                            {member.status || 'Active'}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            {/* Detail Actions Footer */}
            {selectedDepartment && (
              <View style={styles.detailFooterRow}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleOpenEdit(selectedDepartment)}
                  style={styles.detailEditBtn}>
                  <AppIcon name="edit" size={15} color={COLORS.textPrimary} />
                  <Text style={styles.detailEditBtnText}>Edit Department</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleToggleStatus(selectedDepartment)}
                  style={[
                    styles.detailStatusBtn,
                    selectedDepartment.status === 'ACTIVE'
                      ? styles.detailStatusBtnWarn
                      : styles.detailStatusBtnSuccess,
                  ]}>
                  <Text
                    style={[
                      styles.detailStatusBtnText,
                      selectedDepartment.status === 'ACTIVE'
                        ? styles.detailStatusTextWarn
                        : styles.detailStatusTextSuccess,
                    ]}>
                    {selectedDepartment.status === 'ACTIVE'
                      ? 'Deactivate'
                      : 'Activate'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 14,
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleTextWrap: {
    flex: 1,
  },
  pageTitle: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textDark,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    gap: 10,
    borderWidth: 1,
  },
  bannerCardSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  bannerCardError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  bannerText: {
    flex: 1,
    fontSize: TYPOGRAPHY.sizes.xs + 1,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  bannerTextSuccess: {
    color: COLORS.successText,
  },
  bannerTextError: {
    color: COLORS.dangerText,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    ...SHADOWS.sm,
  },
  metricCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricCardLabel: {
    fontSize: 9.5,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textMuted,
    letterSpacing: 0.3,
  },
  metricCardValue: {
    fontSize: 20,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textDark,
    marginTop: 6,
  },
  filtersCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    gap: 10,
    ...SHADOWS.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
    paddingVertical: 0,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  filterPillActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primaryBorder,
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.medium,
    color: COLORS.textSecondary,
  },
  filterPillTextActive: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  emptySubtitle: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    maxWidth: 280,
  },
  emptyCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginTop: 16,
  },
  emptyCreateBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  departmentsList: {
    gap: 10,
  },
  deptCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  deptCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  deptTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  deptIconBadge: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deptHeaderTexts: {
    flex: 1,
  },
  deptName: {
    fontSize: TYPOGRAPHY.sizes.sm + 1,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  metaBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  statusBadgeActive: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  statusBadgeInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  statusBadgeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusBadgeDotActive: {
    backgroundColor: COLORS.success,
  },
  statusBadgeDotInactive: {
    backgroundColor: COLORS.textMuted,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  statusBadgeTextActive: {
    color: COLORS.successText,
  },
  statusBadgeTextInactive: {
    color: COLORS.textSecondary,
  },
  membersBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  membersBadgeText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  deptDescription: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  deptCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  cardActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  cardActionBtnText: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textPrimary,
  },
  cardActionBtnWarn: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  cardActionTextWarn: {
    color: COLORS.warningText,
  },
  cardActionBtnSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  cardActionTextSuccess: {
    color: COLORS.successText,
  },
  cardActionBtnDanger: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
    paddingHorizontal: 8,
    marginLeft: 'auto',
  },
  paginationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  paginationText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  paginationBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageIndicator: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.backdrop,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  modalHeaderTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalHeaderIconBadge: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderTitle: {
    fontSize: TYPOGRAPHY.sizes.sm + 1,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  modalHeaderSubtitle: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: RADIUS.sm,
  },
  modalErrorBannerText: {
    fontSize: 11,
    color: COLORS.dangerText,
    flex: 1,
  },
  modalFormContent: {
    padding: 16,
    gap: 12,
  },
  modalFieldGroup: {
    gap: 4,
  },
  modalFieldLabel: {
    fontSize: 10.5,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },
  asterisk: {
    color: COLORS.danger,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.textDark,
    backgroundColor: COLORS.surface,
  },
  modalInputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
  },
  modalMultilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  modalFieldErrorText: {
    fontSize: 10,
    color: COLORS.danger,
    marginTop: 1,
  },
  modalRowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  statusToggleRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    height: 38,
  },
  statusToggleBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.inputBg,
  },
  statusToggleBtnActive: {
    backgroundColor: COLORS.successBg,
  },
  statusToggleBtnInactive: {
    backgroundColor: '#F1F5F9',
  },
  statusToggleBtnText: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.medium,
    color: COLORS.textSecondary,
  },
  statusToggleBtnTextActive: {
    color: COLORS.successText,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  statusToggleBtnTextInactive: {
    color: COLORS.textDark,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    backgroundColor: COLORS.inputBg,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modalCancelText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  modalSubmitBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  modalSubmitText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  detailModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  detailDrawerContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
    ...SHADOWS.lg,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  detailTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  detailIconBadge: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitleName: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  detailTitleSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  detailScrollArea: {
    flexGrow: 0,
  },
  detailScrollContent: {
    padding: 16,
    gap: 14,
  },
  detailMetaCard: {
    backgroundColor: COLORS.inputBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 12,
    gap: 8,
  },
  detailMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  detailMetaBlock: {
    gap: 4,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  detailMetaLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: TYPOGRAPHY.weights.medium,
  },
  detailMetaValue: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textDark,
  },
  detailMetaDescText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 17,
  },
  membersSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  membersSectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  membersSectionTitle: {
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  membersCountPill: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  membersCountPillText: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textSecondary,
  },
  detailLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    justifyContent: 'center',
  },
  detailLoadingText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  emptyMembersBox: {
    paddingVertical: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
  },
  emptyMembersText: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  emptyMembersSubText: {
    fontSize: 10.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  membersList: {
    gap: 8,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 10,
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 11,
    fontWeight: TYPOGRAPHY.weights.heavy,
    color: COLORS.primary,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
    color: COLORS.textDark,
  },
  memberSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  memberStatusTag: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  memberStatusTagText: {
    fontSize: 9.5,
    color: COLORS.successText,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  detailFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  detailEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  detailEditBtnText: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.semibold,
    color: COLORS.textDark,
  },
  detailStatusBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  detailStatusBtnText: {
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  detailStatusBtnWarn: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warningBorder,
  },
  detailStatusTextWarn: {
    color: COLORS.warningText,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
  detailStatusBtnSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  detailStatusTextSuccess: {
    color: COLORS.successText,
    fontSize: 12,
    fontWeight: TYPOGRAPHY.weights.bold,
  },
});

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
  serviceCategoriesService,
  ServiceCategoryItem,
  ServiceCategoryMeta,
  ServiceCategoryStatus,
  CreateServiceCategoryPayload,
} from '../../api/serviceCategories.service';

interface FormState {
  name: string;
  shortDescription: string;
  description: string;
  sortOrder: number;
  status: ServiceCategoryStatus;
}

const emptyFormState: FormState = {
  name: '',
  shortDescription: '',
  description: '',
  sortOrder: 0,
  status: 'ACTIVE',
};

export default function ServiceCategoriesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Listing state
  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [meta, setMeta] = useState<ServiceCategoryMeta>({
    total: 0,
    totalCategories: 0,
    activeCategories: 0,
    totalLinkedServices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Form Modal (Create / Edit)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ServiceCategoryItem | null>(null);
  const [formData, setFormData] = useState<FormState>(emptyFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detail Modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryItem | null>(null);

  // Banner message
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  // Debounce search query by 350ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch categories
  const loadData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const res = await serviceCategoriesService.getServiceCategories({
          page,
          limit,
          search: debouncedSearch.trim() || undefined,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
        });

        setCategories(res.items);
        setTotal(res.total);
        setMeta(res.meta);
      } catch (err: any) {
        console.error('Failed to load service categories:', err);
        setBannerMessage({
          text: err?.message || 'Failed to load service categories from server.',
          type: 'error',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, debouncedSearch, statusFilter]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Android hardware back handler
  useEffect(() => {
    const onBackPress = () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (isFormModalOpen) {
        setIsFormModalOpen(false);
        return true;
      }
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [drawerOpen, isFormModalOpen, isDetailModalOpen]);

  // Auto-dismiss banner after 4 seconds
  useEffect(() => {
    if (bannerMessage) {
      const timer = setTimeout(() => setBannerMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [bannerMessage]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData(emptyFormState);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (cat: ServiceCategoryItem) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name || '',
      shortDescription: cat.shortDescription || '',
      description: cat.description || '',
      sortOrder: cat.sortOrder ?? 0,
      status: cat.status || 'ACTIVE',
    });
    setFormErrors({});
    if (isDetailModalOpen) setIsDetailModalOpen(false);
    setIsFormModalOpen(true);
  };

  // Open Details Modal
  const handleOpenDetail = (cat: ServiceCategoryItem) => {
    setSelectedCategory(cat);
    setIsDetailModalOpen(true);
  };

  // Form Validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Category name is required';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Create / Edit
  const handleSubmitForm = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingCategory) {
        await serviceCategoriesService.updateServiceCategory(editingCategory._id, {
          name: formData.name,
          shortDescription: formData.shortDescription,
          description: formData.description,
          sortOrder: formData.sortOrder,
          status: formData.status,
        });
        setBannerMessage({ text: 'Category updated successfully!', type: 'success' });
      } else {
        await serviceCategoriesService.createServiceCategory({
          name: formData.name,
          shortDescription: formData.shortDescription,
          description: formData.description,
          sortOrder: formData.sortOrder,
          status: formData.status,
        });
        setBannerMessage({ text: 'Category created successfully!', type: 'success' });
      }

      setIsFormModalOpen(false);
      loadData();
    } catch (err: any) {
      setBannerMessage({
        text: err?.message || 'Failed to save category. Please try again.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Category Status
  const handleToggleStatus = (cat: ServiceCategoryItem) => {
    const nextStatus: ServiceCategoryStatus = cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionWord = nextStatus === 'ACTIVE' ? 'activate' : 'deactivate';

    Alert.alert(
      `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} Category`,
      `Are you sure you want to ${actionWord} the "${cat.name}" category?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate',
          style: nextStatus === 'INACTIVE' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await serviceCategoriesService.updateCategoryStatus(cat._id, nextStatus);
              setBannerMessage({
                text: `Category ${actionWord}d successfully.`,
                type: 'success',
              });
              if (selectedCategory && selectedCategory._id === cat._id) {
                setSelectedCategory({ ...selectedCategory, status: nextStatus });
              }
              loadData();
            } catch (err: any) {
              setBannerMessage({
                text: err?.message || `Failed to ${actionWord} category.`,
                type: 'error',
              });
            }
          },
        },
      ]
    );
  };

  // Delete Category
  const handleDeleteCategory = (cat: ServiceCategoryItem) => {
    const servicesCount = cat.servicesCount || 0;

    // Safety constraint: Prevent deletion if category has linked services
    if (servicesCount > 0) {
      Alert.alert(
        'Cannot Delete Category',
        `This category has ${servicesCount} linked service(s). Please reassign or delete the linked services before deleting this category.`,
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Service Category',
      `Are you sure you want to permanently delete "${cat.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await serviceCategoriesService.deleteServiceCategory(cat._id);
              setBannerMessage({
                text: 'Category deleted successfully.',
                type: 'success',
              });
              if (selectedCategory && selectedCategory._id === cat._id) {
                setIsDetailModalOpen(false);
              }
              loadData();
            } catch (err: any) {
              setBannerMessage({
                text: err?.message || 'Failed to delete category.',
                type: 'error',
              });
            }
          },
        },
      ]
    );
  };

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <AgencyHeader
        title="Service Categories"
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
        showSearchBar={false}
      />

      {/* Agency Navigation Drawer */}
      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="ServiceCategories"
      />

      {/* Main Content Area */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }>
        {/* Banner Notification */}
        {bannerMessage && (
          <View
            style={[
              styles.banner,
              bannerMessage.type === 'success' ? styles.bannerSuccess : styles.bannerError,
            ]}>
            <AppIcon
              name={bannerMessage.type === 'success' ? 'check' : 'alert'}
              size={16}
              color={bannerMessage.type === 'success' ? COLORS.successText : COLORS.dangerText}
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

        {/* Top Header Row with Title, Badge & Add Button */}
        <View style={styles.topHeaderRow}>
          <View style={styles.titleWithBadge}>
            <Text style={styles.pageTitle}>Service Categories</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{meta.totalCategories || total} Categories</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addCategoryBtn}
            onPress={handleOpenCreate}
            activeOpacity={0.85}>
            <AppIcon name="plus" size={14} color={COLORS.white} />
            <Text style={styles.addCategoryBtnText}>Add Category</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.pageSubtitle}>
          Manage service categories used across the Service Master and quotation line items.
        </Text>

        {/* Quick Metrics Bar (Server-side computed) */}
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <View style={[styles.metricIconWrap, { backgroundColor: COLORS.primaryTint }]}>
              <AppIcon name="layers" size={18} color={COLORS.primary} />
            </View>
            <View style={styles.metricTextWrap}>
              <Text style={styles.metricLabel}>Total Categories</Text>
              <Text style={styles.metricValue}>{meta.totalCategories ?? total}</Text>
            </View>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIconWrap, { backgroundColor: COLORS.successBg }]}>
              <AppIcon name="check-circle" size={18} color={COLORS.success} />
            </View>
            <View style={styles.metricTextWrap}>
              <Text style={styles.metricLabel}>Active Categories</Text>
              <Text style={[styles.metricValue, { color: COLORS.successText }]}>
                {meta.activeCategories ?? 0}
              </Text>
            </View>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIconWrap, { backgroundColor: '#EEF2FF' }]}>
              <AppIcon name="briefcase" size={18} color="#4F46E5" />
            </View>
            <View style={styles.metricTextWrap}>
              <Text style={styles.metricLabel}>Linked Services</Text>
              <Text style={styles.metricValue}>{meta.totalLinkedServices ?? 0}</Text>
            </View>
          </View>
        </View>

        {/* Filter & Search Bar */}
        <View style={styles.filterSection}>
          <View style={styles.searchContainer}>
            <AppIcon name="search" size={16} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by category name or description..."
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <AppIcon name="close" size={14} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Status Tabs (All / Active / Inactive) */}
          <View style={styles.statusTabsRow}>
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.statusTab, statusFilter === s && styles.statusTabActive]}
                onPress={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}>
                <Text
                  style={[
                    styles.statusTabText,
                    statusFilter === s && styles.statusTabTextActive,
                  ]}>
                  {s === 'ALL' ? 'All' : s === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Categories List Section */}
        {loading && !refreshing ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loaderText}>Loading service categories...</Text>
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrap}>
              <AppIcon name="layers" size={32} color={COLORS.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Service Categories Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || statusFilter !== 'ALL'
                ? 'No categories match your search filters. Try clearing the search query or status.'
                : 'Start organizing your services by adding your first service category.'}
            </Text>
            {!searchQuery && statusFilter === 'ALL' && (
              <TouchableOpacity
                style={styles.emptyAddBtn}
                onPress={handleOpenCreate}
                activeOpacity={0.85}>
                <AppIcon name="plus" size={14} color={COLORS.white} />
                <Text style={styles.emptyAddBtnText}>Add Category</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.categoriesList}>
            {categories.map((cat) => {
              const isActive = cat.status === 'ACTIVE';
              const servicesCount = cat.servicesCount || 0;
              const hasServices = servicesCount > 0;

              return (
                <View key={cat._id} style={styles.categoryCard}>
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <Text style={styles.categoryName}>{cat.name}</Text>
                      {cat.shortDescription ? (
                        <Text style={styles.categoryShortDesc} numberOfLines={2}>
                          {cat.shortDescription}
                        </Text>
                      ) : null}
                    </View>

                    {/* Status Pill */}
                    <View
                      style={[
                        styles.statusPill,
                        isActive ? styles.statusPillActive : styles.statusPillInactive,
                      ]}>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: isActive ? COLORS.success : COLORS.textMuted },
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusPillText,
                          isActive ? styles.statusPillTextActive : styles.statusPillTextInactive,
                        ]}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Text>
                    </View>
                  </View>

                  {/* Metadata Tags Row */}
                  <View style={styles.metaTagsRow}>
                    {/* Linked Services Badge */}
                    <View
                      style={[
                        styles.metaBadge,
                        hasServices ? styles.metaBadgePrimary : styles.metaBadgeMuted,
                      ]}>
                      <AppIcon
                        name="briefcase"
                        size={12}
                        color={hasServices ? COLORS.primary : COLORS.textMuted}
                      />
                      <Text
                        style={[
                          styles.metaBadgeText,
                          hasServices ? styles.metaBadgeTextPrimary : styles.metaBadgeTextMuted,
                        ]}>
                        {servicesCount} {servicesCount === 1 ? 'service' : 'services'}
                      </Text>
                    </View>

                    {/* Sort Order */}
                    <View style={styles.metaBadgeOrder}>
                      <Text style={styles.metaBadgeOrderText}>
                        Order: {cat.sortOrder ?? 0}
                      </Text>
                    </View>

                    {/* Created Date */}
                    {cat.createdAt ? (
                      <View style={styles.metaBadgeDate}>
                        <AppIcon name="clock" size={11} color={COLORS.textMuted} />
                        <Text style={styles.metaBadgeDateText}>
                          {new Date(cat.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Description if present */}
                  {cat.description ? (
                    <Text style={styles.cardDescription} numberOfLines={2}>
                      {cat.description}
                    </Text>
                  ) : null}

                  {/* Card Actions Bottom Row */}
                  <View style={styles.cardActionsRow}>
                    {/* View Details */}
                    <TouchableOpacity
                      style={styles.actionBtnSecondary}
                      onPress={() => handleOpenDetail(cat)}
                      activeOpacity={0.7}>
                      <AppIcon name="eye" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.actionBtnSecondaryText}>Details</Text>
                    </TouchableOpacity>

                    {/* Edit */}
                    <TouchableOpacity
                      style={styles.actionBtnSecondary}
                      onPress={() => handleOpenEdit(cat)}
                      activeOpacity={0.7}>
                      <AppIcon name="edit" size={13} color={COLORS.primary} />
                      <Text style={[styles.actionBtnSecondaryText, { color: COLORS.primary }]}>
                        Edit
                      </Text>
                    </TouchableOpacity>

                    {/* Status Toggle */}
                    <TouchableOpacity
                      style={[
                        styles.actionBtnSecondary,
                        isActive ? styles.actionBtnToggleOff : styles.actionBtnToggleOn,
                      ]}
                      onPress={() => handleToggleStatus(cat)}
                      activeOpacity={0.7}>
                      <AppIcon
                        name={isActive ? 'close' : 'check'}
                        size={12}
                        color={isActive ? COLORS.warningText : COLORS.successText}
                      />
                      <Text
                        style={[
                          styles.actionBtnSecondaryText,
                          { color: isActive ? COLORS.warningText : COLORS.successText },
                        ]}>
                        {isActive ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>

                    {/* Delete */}
                    <TouchableOpacity
                      style={[
                        styles.actionBtnDelete,
                        hasServices && styles.actionBtnDeleteDisabled,
                      ]}
                      onPress={() => handleDeleteCategory(cat)}
                      activeOpacity={0.7}>
                      <AppIcon
                        name="trash"
                        size={13}
                        color={hasServices ? COLORS.textMuted : COLORS.danger}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Pagination Bar */}
        {total > 0 && (
          <View style={styles.paginationSection}>
            <Text style={styles.paginationSummary}>
              Showing {startIndex} to {endIndex} of {total} categories
            </Text>
            <View style={styles.paginationControls}>
              <TouchableOpacity
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}>
                <Text style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}>
                  Previous
                </Text>
              </TouchableOpacity>

              <View style={styles.pageIndicator}>
                <Text style={styles.pageIndicatorText}>
                  {page} / {totalPages}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                disabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <Text
                  style={[styles.pageBtnText, page >= totalPages && styles.pageBtnTextDisabled]}>
                  Next
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ─── CREATE / EDIT MODAL ───────────────────────────────────────── */}
      <Modal
        visible={isFormModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFormModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsFormModalOpen(false)}>
            <View style={styles.modalBackdropTouch} />
          </TouchableWithoutFeedback>

          <View style={[styles.modalCard, { paddingBottom: Math.max(20, insets.bottom + 10) }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconWrap}>
                  <AppIcon name="layers" size={16} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>
                    {editingCategory ? 'Edit Service Category' : 'Add New Category'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {editingCategory
                      ? `Update parameters for "${editingCategory.name}"`
                      : 'Define a category used across the Service Master.'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsFormModalOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <AppIcon name="close" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Modal Form Scroll */}
            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              keyboardShouldPersistTaps="handled">
              {/* Category Name Input */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  Category Name <Text style={styles.requiredStar}>*</Text>
                </Text>
                <TextInput
                  style={[styles.formInput, formErrors.name && styles.formInputError]}
                  placeholder="e.g. Paid Advertising, SEO, Web Development"
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.name}
                  onChangeText={(text) => {
                    setFormData((prev) => ({ ...prev, name: text }));
                    if (formErrors.name) {
                      setFormErrors((prev) => ({ ...prev, name: '' }));
                    }
                  }}
                />
                {formErrors.name ? (
                  <Text style={styles.errorText}>{formErrors.name}</Text>
                ) : null}
              </View>

              {/* Status Radio / Selector */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Status</Text>
                <View style={styles.statusSelectRow}>
                  <TouchableOpacity
                    style={[
                      styles.statusOption,
                      formData.status === 'ACTIVE' && styles.statusOptionActive,
                    ]}
                    onPress={() => setFormData((prev) => ({ ...prev, status: 'ACTIVE' }))}>
                    <View
                      style={[
                        styles.radioCircle,
                        formData.status === 'ACTIVE' && styles.radioCircleSelected,
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusOptionText,
                        formData.status === 'ACTIVE' && styles.statusOptionTextSelected,
                      ]}>
                      Active (Available)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.statusOption,
                      formData.status === 'INACTIVE' && styles.statusOptionActive,
                    ]}
                    onPress={() => setFormData((prev) => ({ ...prev, status: 'INACTIVE' }))}>
                    <View
                      style={[
                        styles.radioCircle,
                        formData.status === 'INACTIVE' && styles.radioCircleSelected,
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusOptionText,
                        formData.status === 'INACTIVE' && styles.statusOptionTextSelected,
                      ]}>
                      Inactive (Hidden)
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.fieldHelperText}>
                  Inactive categories remain linked to existing services but cannot be selected for new items.
                </Text>
              </View>

              {/* Short Description */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Short Description</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Brief summary of services in this category..."
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.shortDescription}
                  onChangeText={(text) =>
                    setFormData((prev) => ({ ...prev, shortDescription: text }))
                  }
                />
              </View>

              {/* Description / Notes (Multiline) */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Description / Scope Notes</Text>
                <TextInput
                  style={[styles.formInput, styles.formInputMultiline]}
                  placeholder="Detailed category guidelines, inclusions or scope rules..."
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.description}
                  multiline={true}
                  numberOfLines={3}
                  textAlignVertical="top"
                  onChangeText={(text) =>
                    setFormData((prev) => ({ ...prev, description: text }))
                  }
                />
              </View>

              {/* Sort Order */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Sort Order</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="0"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="numeric"
                  value={String(formData.sortOrder)}
                  onChangeText={(text) => {
                    const parsed = parseInt(text, 10);
                    setFormData((prev) => ({
                      ...prev,
                      sortOrder: isNaN(parsed) ? 0 : parsed,
                    }));
                  }}
                />
                <Text style={styles.fieldHelperText}>
                  Lower numeric values display first in service catalogs and proposal builders.
                </Text>
              </View>
            </ScrollView>

            {/* Modal Footer Buttons */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsFormModalOpen(false)}
                disabled={isSubmitting}>
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalSubmitBtn, isSubmitting && styles.modalSubmitBtnDisabled]}
                onPress={handleSubmitForm}
                disabled={isSubmitting}
                activeOpacity={0.85}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>
                    {editingCategory ? 'Save Changes' : 'Create Category'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── DETAILS MODAL / BOTTOM SHEET ─────────────────────────────── */}
      <Modal
        visible={isDetailModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsDetailModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsDetailModalOpen(false)}>
            <View style={styles.modalBackdropTouch} />
          </TouchableWithoutFeedback>

          <View style={[styles.modalCard, { paddingBottom: Math.max(20, insets.bottom + 10) }]}>
            {selectedCategory && (
              <>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.modalIconWrap}>
                      <AppIcon name="layers" size={16} color={COLORS.primary} />
                    </View>
                    <View>
                      <Text style={styles.modalTitle}>{selectedCategory.name}</Text>
                      <Text style={styles.modalSubtitle}>Category Overview & Details</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setIsDetailModalOpen(false)}>
                    <AppIcon name="close" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* Details Body */}
                <ScrollView
                  style={styles.modalBody}
                  contentContainerStyle={styles.modalBodyContent}>
                  {/* Status & Linked Services Summary */}
                  <View style={styles.detailSummaryRow}>
                    <View style={styles.detailSummaryCard}>
                      <Text style={styles.detailSummaryLabel}>Status</Text>
                      <View
                        style={[
                          styles.statusPill,
                          selectedCategory.status === 'ACTIVE'
                            ? styles.statusPillActive
                            : styles.statusPillInactive,
                          { alignSelf: 'flex-start', marginTop: 4 },
                        ]}>
                        <View
                          style={[
                            styles.statusDot,
                            {
                              backgroundColor:
                                selectedCategory.status === 'ACTIVE'
                                  ? COLORS.success
                                  : COLORS.textMuted,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusPillText,
                            selectedCategory.status === 'ACTIVE'
                              ? styles.statusPillTextActive
                              : styles.statusPillTextInactive,
                          ]}>
                          {selectedCategory.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailSummaryCard}>
                      <Text style={styles.detailSummaryLabel}>Linked Services</Text>
                      <Text style={styles.detailSummaryValue}>
                        {selectedCategory.servicesCount || 0}
                      </Text>
                    </View>

                    <View style={styles.detailSummaryCard}>
                      <Text style={styles.detailSummaryLabel}>Sort Order</Text>
                      <Text style={styles.detailSummaryValue}>
                        {selectedCategory.sortOrder ?? 0}
                      </Text>
                    </View>
                  </View>

                  {/* Short Description */}
                  {selectedCategory.shortDescription ? (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailBlockLabel}>Short Description</Text>
                      <Text style={styles.detailBlockText}>
                        {selectedCategory.shortDescription}
                      </Text>
                    </View>
                  ) : null}

                  {/* Full Scope Description */}
                  {selectedCategory.description ? (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailBlockLabel}>Description / Guidelines</Text>
                      <Text style={styles.detailBlockText}>{selectedCategory.description}</Text>
                    </View>
                  ) : null}

                  {/* Dates */}
                  <View style={styles.detailBlock}>
                    <Text style={styles.detailBlockLabel}>Created Date</Text>
                    <Text style={styles.detailBlockMuted}>
                      {selectedCategory.createdAt
                        ? new Date(selectedCategory.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                          })
                        : '—'}
                    </Text>
                  </View>
                </ScrollView>

                {/* Details Footer Actions */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.detailActionBtn}
                    onPress={() => handleOpenEdit(selectedCategory)}>
                    <AppIcon name="edit" size={14} color={COLORS.primary} />
                    <Text style={styles.detailActionBtnText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.detailActionBtn,
                      selectedCategory.status === 'ACTIVE'
                        ? styles.detailActionBtnWarn
                        : styles.detailActionBtnSuccess,
                    ]}
                    onPress={() => handleToggleStatus(selectedCategory)}>
                    <AppIcon
                      name={selectedCategory.status === 'ACTIVE' ? 'close' : 'check'}
                      size={14}
                      color={
                        selectedCategory.status === 'ACTIVE'
                          ? COLORS.warningText
                          : COLORS.successText
                      }
                    />
                    <Text
                      style={[
                        styles.detailActionBtnText,
                        {
                          color:
                            selectedCategory.status === 'ACTIVE'
                              ? COLORS.warningText
                              : COLORS.successText,
                        },
                      ]}>
                      {selectedCategory.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.detailCloseBtn}
                    onPress={() => setIsDetailModalOpen(false)}>
                    <Text style={styles.detailCloseBtnText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 16,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  bannerError: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  bannerTextSuccess: {
    color: COLORS.successText,
  },
  bannerTextError: {
    color: COLORS.dangerText,
  },

  // Top Header Row
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textDark,
    letterSpacing: -0.3,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  addCategoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  addCategoryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  pageSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 18,
  },

  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.sm,
  },
  metricIconWrap: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricTextWrap: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 1,
  },

  // Filter Section
  filterSection: {
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 16,
    gap: 10,
    ...SHADOWS.sm,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textDark,
    paddingVertical: 0,
  },
  statusTabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  statusTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: '#F1F5F9',
  },
  statusTabActive: {
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  statusTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statusTabTextActive: {
    color: COLORS.primaryDark,
  },

  // Loader & Empty
  loaderContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    backgroundColor: COLORS.surface,
    padding: 32,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginTop: 8,
  },
  emptyAddBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },

  // Categories List
  categoriesList: {
    gap: 12,
  },
  categoryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  categoryShortDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },

  // Status Pill
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  statusPillInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusPillTextActive: {
    color: COLORS.successText,
  },
  statusPillTextInactive: {
    color: COLORS.textSecondary,
  },

  // Meta Tags Row
  metaTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  metaBadgePrimary: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primaryBorder,
  },
  metaBadgeMuted: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  metaBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaBadgeTextPrimary: {
    color: COLORS.primaryDark,
  },
  metaBadgeTextMuted: {
    color: COLORS.textSecondary,
  },
  metaBadgeOrder: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metaBadgeOrderText: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  metaBadgeDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  metaBadgeDateText: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  cardDescription: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },

  // Card Actions Row
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    backgroundColor: '#F8FAFC',
  },
  actionBtnSecondaryText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  actionBtnToggleOn: {
    borderColor: COLORS.successBorder,
    backgroundColor: COLORS.successBg,
  },
  actionBtnToggleOff: {
    borderColor: COLORS.warningBorder,
    backgroundColor: COLORS.warningBg,
  },
  actionBtnDelete: {
    padding: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    backgroundColor: '#F8FAFC',
    marginLeft: 'auto',
  },
  actionBtnDeleteDisabled: {
    opacity: 0.4,
  },

  // Pagination
  paginationSection: {
    marginTop: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    gap: 10,
    alignItems: 'center',
  },
  paginationSummary: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.surface,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  pageBtnTextDisabled: {
    color: COLORS.textMuted,
  },
  pageIndicator: {
    paddingHorizontal: 10,
  },
  pageIndicatorText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textDark,
  },

  // ── Modals Common ──
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalBackdropTouch: {
    ...StyleSheet.absoluteFill,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    ...SHADOWS.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  modalSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 6,
  },
  modalBody: {
    maxHeight: 400,
  },
  modalBodyContent: {
    padding: 16,
    gap: 14,
  },
  formGroup: {
    gap: 5,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  requiredStar: {
    color: COLORS.danger,
  },
  formInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.textDark,
  },
  formInputMultiline: {
    minHeight: 70,
  },
  formInputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    fontSize: 10,
    color: COLORS.danger,
    marginTop: 2,
  },
  fieldHelperText: {
    fontSize: 10,
    color: COLORS.textMuted,
    lineHeight: 14,
  },
  statusSelectRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    backgroundColor: '#F8FAFC',
  },
  statusOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryTint,
  },
  radioCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
  },
  radioCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  statusOptionText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statusOptionTextSelected: {
    color: COLORS.primaryDark,
  },

  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalSubmitBtn: {
    flex: 1.5,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  modalSubmitBtnDisabled: {
    opacity: 0.6,
  },
  modalSubmitBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },

  // Details Modal Body
  detailSummaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  detailSummaryCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  detailSummaryLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  detailSummaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textDark,
    marginTop: 4,
  },
  detailBlock: {
    gap: 4,
  },
  detailBlockLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  detailBlockText: {
    fontSize: 13,
    color: COLORS.textDark,
    lineHeight: 18,
  },
  detailBlockMuted: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  detailActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primaryTint,
  },
  detailActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  detailActionBtnSuccess: {
    borderColor: COLORS.successBorder,
    backgroundColor: COLORS.successBg,
  },
  detailActionBtnWarn: {
    borderColor: COLORS.warningBorder,
    backgroundColor: COLORS.warningBg,
  },
  detailCloseBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  detailCloseBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  StyleSheet,
  Switch,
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
  servicesMasterService,
  ServiceMasterItem,
  ServiceMasterStatus,
  ServiceDeliverable,
  CreateServiceMasterPayload,
} from '../../api/servicesMaster.service';
import {
  serviceCategoriesService,
  ServiceCategoryItem,
} from '../../api/serviceCategories.service';

// ─── Constants ───────────────────────────────────────────────────────────────
const PRICING_TYPES = ['Fixed Price', 'Per Hour', 'Per Unit', 'Custom'] as const;
const BILLING_CYCLES = ['One Time', 'Monthly', 'Quarterly', 'Half Yearly', 'Yearly'] as const;

// ─── Form State ───────────────────────────────────────────────────────────────
interface FormState {
  name: string;
  categoryId: string;
  category: string;
  shortDescription: string;
  detailedDescription: string;
  defaultPrice: string; // string for TextInput
  pricingType: string;
  billingCycle: string;
  minimumQuantity: string;
  maximumQuantity: string;
  taxApplicable: boolean;
  taxRate: string;
  status: ServiceMasterStatus;
  internalNotes: string;
  deliverables: ServiceDeliverable[];
}

const emptyFormState: FormState = {
  name: '',
  categoryId: '',
  category: '',
  shortDescription: '',
  detailedDescription: '',
  defaultPrice: '',
  pricingType: 'Fixed Price',
  billingCycle: 'Monthly',
  minimumQuantity: '',
  maximumQuantity: '',
  taxApplicable: true,
  taxRate: '18',
  status: 'Active',
  internalNotes: '',
  deliverables: [],
};

// ─── Helper: Format INR ───────────────────────────────────────────────────────
function formatINR(value: number): string {
  if (!value && value !== 0) return '0';
  return value.toLocaleString('en-IN');
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ServiceMasterScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // ── Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);

  // ── Listing state
  const [services, setServices] = useState<ServiceMasterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // ── Category list (for filter and form)
  const [categories, setCategories] = useState<ServiceCategoryItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // ── Create / Edit Modal
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceMasterItem | null>(null);
  const [formData, setFormData] = useState<FormState>(emptyFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Category Picker Modal (within Form)
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);

  // ── Pricing type picker
  const [isPricingTypePickerOpen, setIsPricingTypePickerOpen] = useState(false);

  // ── Billing Cycle picker
  const [isBillingCyclePickerOpen, setIsBillingCyclePickerOpen] = useState(false);

  // ── Category filter picker
  const [isCatFilterPickerOpen, setIsCatFilterPickerOpen] = useState(false);

  // ── Detail Modal
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceMasterItem | null>(null);

  // ── Banner
  const [bannerMessage, setBannerMessage] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  // ─── Debounce search ──────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // ─── Load categories (all, for filter + form selectors) ──────────────────
  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const res = await serviceCategoriesService.getServiceCategories({ status: 'ACTIVE' });
      setCategories(res.items);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // ─── Fetch services ───────────────────────────────────────────────────────
  const loadData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const res = await servicesMasterService.getServices({
          page,
          limit,
          search: debouncedSearch.trim() || undefined,
          category: categoryFilter || undefined,
          status: statusFilter || undefined,
        });

        setServices(res.items);
        setTotal(res.total);
      } catch (err: any) {
        console.error('Failed to load services:', err);
        setBannerMessage({
          text: err?.message || 'Failed to load services from server.',
          type: 'error',
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, debouncedSearch, categoryFilter, statusFilter]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ─── Android Back Handler ─────────────────────────────────────────────────
  useEffect(() => {
    const onBackPress = () => {
      if (isCategoryPickerOpen) { setIsCategoryPickerOpen(false); return true; }
      if (isPricingTypePickerOpen) { setIsPricingTypePickerOpen(false); return true; }
      if (isBillingCyclePickerOpen) { setIsBillingCyclePickerOpen(false); return true; }
      if (isCatFilterPickerOpen) { setIsCatFilterPickerOpen(false); return true; }
      if (isDetailModalOpen) { setIsDetailModalOpen(false); return true; }
      if (isFormModalOpen) { setIsFormModalOpen(false); return true; }
      if (drawerOpen) { setDrawerOpen(false); return true; }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [
    isCategoryPickerOpen, isPricingTypePickerOpen, isBillingCyclePickerOpen,
    isCatFilterPickerOpen, isDetailModalOpen, isFormModalOpen, drawerOpen,
  ]);

  // ─── Auto-dismiss banner ──────────────────────────────────────────────────
  useEffect(() => {
    if (bannerMessage) {
      const t = setTimeout(() => setBannerMessage(null), 4000);
      return () => clearTimeout(t);
    }
  }, [bannerMessage]);

  // ─── Open Create Modal ────────────────────────────────────────────────────
  const handleOpenCreate = () => {
    setEditingService(null);
    setFormData(emptyFormState);
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  // ─── Open Edit Modal ──────────────────────────────────────────────────────
  const handleOpenEdit = (svc: ServiceMasterItem) => {
    setEditingService(svc);

    // Resolve categoryId from populated object or string
    const catId =
      typeof svc.categoryId === 'object' && (svc.categoryId as any)?._id
        ? (svc.categoryId as any)._id
        : typeof svc.categoryId === 'string'
        ? svc.categoryId
        : '';

    setFormData({
      name: svc.name || '',
      categoryId: catId,
      category: svc.category || '',
      shortDescription: svc.shortDescription || '',
      detailedDescription: svc.detailedDescription || '',
      defaultPrice: svc.defaultPrice !== undefined ? String(svc.defaultPrice) : '',
      pricingType: svc.pricingType || 'Fixed Price',
      billingCycle: svc.billingCycle || 'Monthly',
      minimumQuantity: svc.minimumQuantity !== undefined ? String(svc.minimumQuantity) : '',
      maximumQuantity: svc.maximumQuantity !== undefined ? String(svc.maximumQuantity) : '',
      taxApplicable: svc.taxApplicable !== false,
      taxRate: svc.taxRate !== undefined ? String(svc.taxRate) : '18',
      status: svc.status || 'Active',
      internalNotes: svc.internalNotes || '',
      deliverables: svc.deliverables ? [...svc.deliverables] : [],
    });

    setFormErrors({});
    if (isDetailModalOpen) setIsDetailModalOpen(false);
    setIsFormModalOpen(true);
  };

  // ─── Open Details Modal ───────────────────────────────────────────────────
  const handleOpenDetail = (svc: ServiceMasterItem) => {
    setSelectedService(svc);
    setIsDetailModalOpen(true);
  };

  // ─── Form Validation ──────────────────────────────────────────────────────
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Service name is required';
    if (!formData.categoryId) errors.categoryId = 'Category is required';
    if (!formData.shortDescription.trim()) errors.shortDescription = 'Short description is required';
    const price = Number(formData.defaultPrice);
    if (formData.defaultPrice === '' || isNaN(price) || price < 0) {
      errors.defaultPrice = 'Valid price is required (0 or greater)';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ─── Submit Create / Edit ─────────────────────────────────────────────────
  const handleSubmitForm = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);

    // Build category name from selection
    const selectedCat = categories.find((c) => c._id === formData.categoryId);
    const categoryName = selectedCat ? selectedCat.name : formData.category;

    // Normalize deliverables
    const cleanDeliverables: ServiceDeliverable[] = formData.deliverables
      .filter((d) => d.name?.trim())
      .map((d) => ({
        name: d.name.trim(),
        description: d.description || '',
        quantity: d.quantity !== undefined && !isNaN(Number(d.quantity)) ? Number(d.quantity) : 1,
        unit: d.unit || '',
        included: d.included !== false,
      }));

    const payload: CreateServiceMasterPayload = {
      name: formData.name.trim(),
      categoryId: formData.categoryId,
      category: categoryName,
      shortDescription: formData.shortDescription.trim(),
      detailedDescription: formData.detailedDescription.trim() || undefined,
      defaultPrice: Number(formData.defaultPrice) || 0,
      pricingType: formData.pricingType,
      billingCycle: formData.billingCycle,
      status: formData.status,
      taxApplicable: formData.taxApplicable,
      taxRate: formData.taxApplicable ? (Number(formData.taxRate) || 0) : 0,
      minimumQuantity:
        formData.minimumQuantity !== '' && !isNaN(Number(formData.minimumQuantity))
          ? Number(formData.minimumQuantity)
          : undefined,
      maximumQuantity:
        formData.maximumQuantity !== '' && !isNaN(Number(formData.maximumQuantity))
          ? Number(formData.maximumQuantity)
          : undefined,
      deliverables: cleanDeliverables,
      internalNotes: formData.internalNotes.trim() || undefined,
    };

    try {
      if (editingService) {
        await servicesMasterService.updateService(editingService._id, payload);
        setBannerMessage({ text: 'Service updated successfully!', type: 'success' });
      } else {
        await servicesMasterService.createService(payload);
        setBannerMessage({ text: 'Service created successfully!', type: 'success' });
      }
      setIsFormModalOpen(false);
      loadData();
    } catch (err: any) {
      setBannerMessage({
        text: err?.message || 'Failed to save service. Please try again.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Toggle Status ────────────────────────────────────────────────────────
  const handleToggleStatus = (svc: ServiceMasterItem) => {
    const nextStatus: ServiceMasterStatus = svc.status === 'Active' ? 'Inactive' : 'Active';
    const word = nextStatus === 'Active' ? 'activate' : 'deactivate';
    Alert.alert(
      `${nextStatus === 'Active' ? 'Activate' : 'Deactivate'} Service`,
      `Are you sure you want to ${word} "${svc.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextStatus === 'Active' ? 'Activate' : 'Deactivate',
          style: nextStatus === 'Inactive' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await servicesMasterService.updateServiceStatus(svc._id, nextStatus);
              setBannerMessage({ text: `Service ${word}d successfully.`, type: 'success' });
              if (selectedService?._id === svc._id) {
                setSelectedService({ ...selectedService, status: nextStatus });
              }
              loadData();
            } catch (err: any) {
              setBannerMessage({
                text: err?.message || `Failed to ${word} service.`,
                type: 'error',
              });
            }
          },
        },
      ]
    );
  };

  // ─── Delete Service ───────────────────────────────────────────────────────
  const handleDeleteService = (svc: ServiceMasterItem) => {
    Alert.alert(
      'Delete Service',
      `Are you sure you want to permanently delete "${svc.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await servicesMasterService.deleteService(svc._id);
              setBannerMessage({ text: 'Service deleted successfully.', type: 'success' });
              if (selectedService?._id === svc._id) setIsDetailModalOpen(false);
              loadData();
            } catch (err: any) {
              setBannerMessage({
                text: err?.message || 'Failed to delete service.',
                type: 'error',
              });
            }
          },
        },
      ]
    );
  };

  // ─── Deliverable helpers ──────────────────────────────────────────────────
  const addDeliverable = () => {
    setFormData((prev) => ({
      ...prev,
      deliverables: [
        ...prev.deliverables,
        { name: '', description: '', quantity: 1, unit: '', included: true },
      ],
    }));
  };

  const updateDeliverable = (idx: number, field: keyof ServiceDeliverable, value: any) => {
    setFormData((prev) => {
      const updated = [...prev.deliverables];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, deliverables: updated };
    });
  };

  const removeDeliverable = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      deliverables: prev.deliverables.filter((_, i) => i !== idx),
    }));
  };

  // ─── Pagination ───────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  // ─── Render Service Card ──────────────────────────────────────────────────
  const renderServiceCard = ({ item: svc }: { item: ServiceMasterItem }) => {
    const isActive = svc.status === 'Active';
    return (
      <View style={styles.serviceCard}>
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.serviceName} numberOfLines={1}>{svc.name}</Text>
            <Text style={styles.serviceShortDesc} numberOfLines={2}>{svc.shortDescription}</Text>
          </View>
          <View style={[styles.statusPill, isActive ? styles.statusPillActive : styles.statusPillInactive]}>
            <View style={[styles.statusDot, { backgroundColor: isActive ? COLORS.success : COLORS.textMuted }]} />
            <Text style={[styles.statusPillText, isActive ? styles.statusPillTextActive : styles.statusPillTextInactive]}>
              {svc.status}
            </Text>
          </View>
        </View>

        {/* Meta Tags Row */}
        <View style={styles.metaTagsRow}>
          {/* Category badge */}
          {svc.category ? (
            <View style={styles.metaBadgePrimary}>
              <AppIcon name="layers" size={11} color={COLORS.primary} />
              <Text style={styles.metaBadgeTextPrimary} numberOfLines={1}>{svc.category}</Text>
            </View>
          ) : null}

          {/* Price badge */}
          <View style={styles.metaBadgePrice}>
            <Text style={styles.metaBadgePriceText}>₹{formatINR(svc.defaultPrice)}</Text>
          </View>

          {/* Billing cycle */}
          <View style={styles.metaBadgeMuted}>
            <Text style={styles.metaBadgeMutedText}>{svc.billingCycle}</Text>
          </View>

          {/* Pricing type */}
          <View style={styles.metaBadgeMuted}>
            <Text style={styles.metaBadgeMutedText}>{svc.pricingType}</Text>
          </View>
        </View>

        {/* Tax row */}
        {svc.taxApplicable && svc.taxRate ? (
          <Text style={styles.taxRow}>Tax: {svc.taxRate}% applicable</Text>
        ) : null}

        {/* Card Actions */}
        <View style={styles.cardActionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => handleOpenDetail(svc)} activeOpacity={0.7}>
            <AppIcon name="eye" size={13} color={COLORS.textSecondary} />
            <Text style={styles.actionBtnText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, { borderColor: COLORS.primaryBorder }]} onPress={() => handleOpenEdit(svc)} activeOpacity={0.7}>
            <AppIcon name="edit" size={13} color={COLORS.primary} />
            <Text style={[styles.actionBtnText, { color: COLORS.primary }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, isActive ? styles.actionBtnWarn : styles.actionBtnSuccess]}
            onPress={() => handleToggleStatus(svc)}
            activeOpacity={0.7}>
            <AppIcon name={isActive ? 'close' : 'check'} size={12} color={isActive ? COLORS.warningText : COLORS.successText} />
            <Text style={[styles.actionBtnText, { color: isActive ? COLORS.warningText : COLORS.successText }]}>
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteService(svc)} activeOpacity={0.7}>
            <AppIcon name="trash" size={13} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ─── Picker Modal helper ──────────────────────────────────────────────────
  const renderPickerModal = (
    visible: boolean,
    onClose: () => void,
    title: string,
    options: { label: string; value: string }[],
    selectedValue: string,
    onSelect: (val: string) => void
  ) => (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.pickerBackdrop} />
      </TouchableWithoutFeedback>
      <View style={[styles.pickerSheet, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <AppIcon name="close" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView>
          {options.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.pickerOption, selectedValue === opt.value && styles.pickerOptionSelected]}
              onPress={() => { onSelect(opt.value); onClose(); }}>
              <Text style={[styles.pickerOptionText, selectedValue === opt.value && styles.pickerOptionTextSelected]}>
                {opt.label}
              </Text>
              {selectedValue === opt.value && (
                <AppIcon name="check" size={14} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <AgencyHeader
        title="Services Master"
        subtitle="Operations Hub"
        onToggleDrawer={() => setDrawerOpen(true)}
        onBack={() => navigation.navigate('Dashboard')}
        showSearchBar={false}
      />

      <AgencyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeRoute="ServiceMaster"
      />

      {/* ── Main list ──────────────────────────────────────────────────── */}
      <View style={styles.flex}>
        {/* Search & Filter Bar */}
        <View style={styles.filterBar}>
          <View style={styles.searchRow}>
            <View style={styles.searchContainer}>
              <AppIcon name="search" size={15} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search services..."
                placeholderTextColor={COLORS.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <AppIcon name="close" size={13} color={COLORS.textMuted} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={handleOpenCreate} activeOpacity={0.85}>
              <AppIcon name="plus" size={14} color={COLORS.white} />
              <Text style={styles.addBtnText}>Create</Text>
            </TouchableOpacity>
          </View>

          {/* Filter pills */}
          <View style={styles.filterPillsRow}>
            {/* Category filter */}
            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => setIsCatFilterPickerOpen(true)}>
              <AppIcon name="layers" size={12} color={categoryFilter ? COLORS.primary : COLORS.textSecondary} />
              <Text style={[styles.filterPillText, categoryFilter && { color: COLORS.primary }]} numberOfLines={1}>
                {categoryFilter || 'All Categories'}
              </Text>
              <AppIcon name="chevron-down" size={11} color={COLORS.textMuted} />
            </TouchableOpacity>

            {/* Status filter pills */}
            {(['', 'Active', 'Inactive'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.statusTab, statusFilter === s && styles.statusTabActive]}
                onPress={() => { setStatusFilter(s); setPage(1); }}>
                <Text style={[styles.statusTabText, statusFilter === s && styles.statusTabTextActive]}>
                  {s === '' ? 'All' : s}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Clear filters if any active */}
            {(categoryFilter || statusFilter) && (
              <TouchableOpacity
                style={styles.clearFilterBtn}
                onPress={() => { setCategoryFilter(''); setStatusFilter(''); setPage(1); }}>
                <Text style={styles.clearFilterText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Banner */}
        {bannerMessage && (
          <View style={[styles.banner, bannerMessage.type === 'success' ? styles.bannerSuccess : styles.bannerError]}>
            <AppIcon name={bannerMessage.type === 'success' ? 'check' : 'alert'} size={15}
              color={bannerMessage.type === 'success' ? COLORS.successText : COLORS.dangerText} />
            <Text style={[styles.bannerText, bannerMessage.type === 'success' ? styles.bannerTextSuccess : styles.bannerTextError]}>
              {bannerMessage.text}
            </Text>
          </View>
        )}

        {/* Services FlatList */}
        {loading && !refreshing ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loaderText}>Loading services...</Text>
          </View>
        ) : (
          <FlatList
            data={services}
            keyExtractor={(item) => item._id}
            renderItem={renderServiceCard}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData(true)}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconWrap}>
                  <AppIcon name="briefcase" size={32} color={COLORS.textMuted} />
                </View>
                <Text style={styles.emptyTitle}>No Services Found</Text>
                <Text style={styles.emptySubtitle}>
                  {searchQuery || categoryFilter || statusFilter
                    ? 'No services match your filters. Try clearing the search or filters.'
                    : 'Create your first reusable service for quotations.'}
                </Text>
                {!searchQuery && !categoryFilter && !statusFilter && (
                  <TouchableOpacity style={styles.emptyAddBtn} onPress={handleOpenCreate} activeOpacity={0.85}>
                    <AppIcon name="plus" size={13} color={COLORS.white} />
                    <Text style={styles.emptyAddBtnText}>Create Service</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
            ListFooterComponent={() =>
              total > 0 ? (
                <View style={styles.paginationSection}>
                  <Text style={styles.paginationSummary}>
                    Showing {startIndex} to {endIndex} of {total} services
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
                      <Text style={styles.pageIndicatorText}>{page} / {totalPages}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                      disabled={page >= totalPages}
                      onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                      <Text style={[styles.pageBtnText, page >= totalPages && styles.pageBtnTextDisabled]}>
                        Next
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null
            }
          />
        )}
      </View>

      {/* ── CREATE / EDIT MODAL ─────────────────────────────────────────── */}
      <Modal
        visible={isFormModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsFormModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsFormModalOpen(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={[styles.formModalCard, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconWrap}>
                  <AppIcon name="briefcase" size={16} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle} numberOfLines={1}>
                    {editingService ? 'Edit Service' : 'Create Service'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    {editingService
                      ? `Update "${editingService.name}"`
                      : 'Add a reusable service to the catalog'}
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

            {/* Form Body */}
            <ScrollView
              style={styles.formBody}
              contentContainerStyle={styles.formBodyContent}
              keyboardShouldPersistTaps="handled">

              {/* ── SECTION 1: Basic Information ─────────────────────── */}
              <Text style={styles.sectionHeader}>BASIC INFORMATION</Text>

              {/* Service Name */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Service Name <Text style={styles.requiredStar}>*</Text></Text>
                <TextInput
                  style={[styles.formInput, formErrors.name && styles.formInputError]}
                  placeholder="e.g. SEO, Social Media Management"
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.name}
                  onChangeText={(t) => {
                    setFormData((prev) => ({ ...prev, name: t }));
                    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: '' }));
                  }}
                />
                {formErrors.name ? <Text style={styles.errorText}>{formErrors.name}</Text> : null}
              </View>

              {/* Category Picker */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Category <Text style={styles.requiredStar}>*</Text></Text>
                <TouchableOpacity
                  style={[styles.pickerTrigger, formErrors.categoryId && styles.formInputError]}
                  onPress={() => setIsCategoryPickerOpen(true)}>
                  <Text style={[styles.pickerTriggerText, !formData.categoryId && { color: COLORS.textMuted }]}>
                    {loadingCategories
                      ? 'Loading categories...'
                      : formData.category || 'Select a service category'}
                  </Text>
                  <AppIcon name="chevron-down" size={14} color={COLORS.textMuted} />
                </TouchableOpacity>
                {formErrors.categoryId ? <Text style={styles.errorText}>{formErrors.categoryId}</Text> : null}
              </View>

              {/* Short Description */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Short Description <Text style={styles.requiredStar}>*</Text></Text>
                <TextInput
                  style={[styles.formInput, formErrors.shortDescription && styles.formInputError]}
                  placeholder="Brief description for quotation"
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.shortDescription}
                  onChangeText={(t) => {
                    setFormData((prev) => ({ ...prev, shortDescription: t }));
                    if (formErrors.shortDescription) setFormErrors((prev) => ({ ...prev, shortDescription: '' }));
                  }}
                />
                {formErrors.shortDescription ? <Text style={styles.errorText}>{formErrors.shortDescription}</Text> : null}
              </View>

              {/* Detailed Description */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Detailed Description</Text>
                <TextInput
                  style={[styles.formInput, styles.formInputMultiline]}
                  placeholder="Internal details or scope of work"
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.detailedDescription}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  onChangeText={(t) => setFormData((prev) => ({ ...prev, detailedDescription: t }))}
                />
              </View>

              {/* ── SECTION 2: Pricing ───────────────────────────────── */}
              <Text style={styles.sectionHeader}>PRICING</Text>
              <Text style={styles.sectionHint}>Default price used in quotations. Can be overridden per quote without changing the service master.</Text>

              {/* Default Price */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Default Price (₹) <Text style={styles.requiredStar}>*</Text></Text>
                <View style={[styles.priceInputRow, formErrors.defaultPrice && { borderColor: COLORS.danger }]}>
                  <Text style={styles.currencySymbol}>₹</Text>
                  <TextInput
                    style={styles.priceInput}
                    placeholder="20,000"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    value={formData.defaultPrice}
                    onChangeText={(t) => {
                      const digits = t.replace(/[^0-9]/g, '');
                      setFormData((prev) => ({ ...prev, defaultPrice: digits }));
                      if (formErrors.defaultPrice) setFormErrors((prev) => ({ ...prev, defaultPrice: '' }));
                    }}
                  />
                </View>
                {formErrors.defaultPrice ? <Text style={styles.errorText}>{formErrors.defaultPrice}</Text> : null}
              </View>

              {/* Pricing Type */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Pricing Type <Text style={styles.requiredStar}>*</Text></Text>
                <TouchableOpacity
                  style={styles.pickerTrigger}
                  onPress={() => setIsPricingTypePickerOpen(true)}>
                  <Text style={styles.pickerTriggerText}>{formData.pricingType}</Text>
                  <AppIcon name="chevron-down" size={14} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Billing Cycle */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Billing Cycle <Text style={styles.requiredStar}>*</Text></Text>
                <TouchableOpacity
                  style={styles.pickerTrigger}
                  onPress={() => setIsBillingCyclePickerOpen(true)}>
                  <Text style={styles.pickerTriggerText}>{formData.billingCycle}</Text>
                  <AppIcon name="chevron-down" size={14} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Min / Max Quantity */}
              <View style={styles.inlineRow}>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>Min Quantity</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="1"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    value={formData.minimumQuantity}
                    onChangeText={(t) => setFormData((prev) => ({ ...prev, minimumQuantity: t.replace(/[^0-9]/g, '') }))}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>Max Quantity</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="100"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    value={formData.maximumQuantity}
                    onChangeText={(t) => setFormData((prev) => ({ ...prev, maximumQuantity: t.replace(/[^0-9]/g, '') }))}
                  />
                </View>
              </View>

              {/* Tax */}
              <View style={styles.formGroup}>
                <View style={styles.switchRow}>
                  <View>
                    <Text style={styles.formLabel}>Tax Applicable</Text>
                    <Text style={styles.fieldHelperText}>Enable GST / tax on this service</Text>
                  </View>
                  <Switch
                    value={formData.taxApplicable}
                    onValueChange={(val) => setFormData((prev) => ({ ...prev, taxApplicable: val }))}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primaryBorder }}
                    thumbColor={formData.taxApplicable ? COLORS.primary : '#94A3B8'}
                  />
                </View>
                {formData.taxApplicable && (
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Tax Rate (%)</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="18"
                      placeholderTextColor={COLORS.textMuted}
                      keyboardType="numeric"
                      value={formData.taxRate}
                      onChangeText={(t) => setFormData((prev) => ({ ...prev, taxRate: t.replace(/[^0-9.]/g, '') }))}
                    />
                  </View>
                )}
              </View>

              {/* ── SECTION 3: Deliverables ──────────────────────────── */}
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeader}>DELIVERABLES / SCOPE</Text>
                <TouchableOpacity onPress={addDeliverable} style={styles.addDeliverableBtn}>
                  <AppIcon name="plus" size={13} color={COLORS.primary} />
                  <Text style={styles.addDeliverableBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {formData.deliverables.length === 0 ? (
                <Text style={styles.noDeliverables}>
                  No deliverables added. Tap "Add" to specify the scope of work.
                </Text>
              ) : (
                formData.deliverables.map((del, idx) => (
                  <View key={idx} style={styles.deliverableCard}>
                    <View style={styles.deliverableCardHeader}>
                      <Text style={styles.deliverableLabel}>Deliverable #{idx + 1}</Text>
                      <TouchableOpacity onPress={() => removeDeliverable(idx)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <AppIcon name="trash" size={13} color={COLORS.danger} />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Deliverable name *"
                      placeholderTextColor={COLORS.textMuted}
                      value={del.name}
                      onChangeText={(t) => updateDeliverable(idx, 'name', t)}
                    />
                    <TextInput
                      style={[styles.formInput, { marginTop: 6 }]}
                      placeholder="Description (optional)"
                      placeholderTextColor={COLORS.textMuted}
                      value={del.description || ''}
                      onChangeText={(t) => updateDeliverable(idx, 'description', t)}
                    />
                    <View style={[styles.inlineRow, { marginTop: 6 }]}>
                      <TextInput
                        style={[styles.formInput, { flex: 1 }]}
                        placeholder="Qty"
                        keyboardType="numeric"
                        placeholderTextColor={COLORS.textMuted}
                        value={del.quantity !== undefined ? String(del.quantity) : ''}
                        onChangeText={(t) => updateDeliverable(idx, 'quantity', Number(t) || 1)}
                      />
                      <TextInput
                        style={[styles.formInput, { flex: 1 }]}
                        placeholder="Unit (e.g. Posts)"
                        placeholderTextColor={COLORS.textMuted}
                        value={del.unit || ''}
                        onChangeText={(t) => updateDeliverable(idx, 'unit', t)}
                      />
                    </View>
                    <View style={styles.includedRow}>
                      <Text style={styles.fieldHelperText}>Included in package</Text>
                      <Switch
                        value={del.included !== false}
                        onValueChange={(val) => updateDeliverable(idx, 'included', val)}
                        trackColor={{ false: '#E2E8F0', true: COLORS.primaryBorder }}
                        thumbColor={del.included !== false ? COLORS.primary : '#94A3B8'}
                        style={{ transform: [{ scale: 0.8 }] }}
                      />
                    </View>
                  </View>
                ))
              )}

              {/* ── SECTION 4: Additional Information ───────────────── */}
              <Text style={[styles.sectionHeader, { marginTop: 20 }]}>ADDITIONAL INFORMATION</Text>

              {/* Internal Notes */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Internal Notes</Text>
                <TextInput
                  style={[styles.formInput, styles.formInputMultiline]}
                  placeholder="Notes for internal team..."
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.internalNotes}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  onChangeText={(t) => setFormData((prev) => ({ ...prev, internalNotes: t }))}
                />
              </View>

              {/* Status */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Service Status</Text>
                <View style={styles.statusSelectRow}>
                  {(['Active', 'Inactive'] as ServiceMasterStatus[]).map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.statusOption, formData.status === s && styles.statusOptionActive]}
                      onPress={() => setFormData((prev) => ({ ...prev, status: s }))}>
                      <View style={[styles.radioCircle, formData.status === s && styles.radioCircleSelected]} />
                      <Text style={[styles.statusOptionText, formData.status === s && styles.statusOptionTextSelected]}>
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Footer Actions */}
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
                    {editingService ? 'Save Changes' : 'Create Service'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── DETAIL MODAL ──────────────────────────────────────────────── */}
      <Modal
        visible={isDetailModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDetailModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsDetailModalOpen(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={[styles.detailModalCard, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
            {selectedService && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.modalIconWrap}>
                      <AppIcon name="briefcase" size={16} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle} numberOfLines={1}>{selectedService.name}</Text>
                      <Text style={styles.modalSubtitle}>Service Overview</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setIsDetailModalOpen(false)}>
                    <AppIcon name="close" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.formBody} contentContainerStyle={[styles.formBodyContent, { gap: 12 }]}>
                  {/* Summary row */}
                  <View style={styles.detailSummaryRow}>
                    <View style={styles.detailSummaryCard}>
                      <Text style={styles.detailSummaryLabel}>Status</Text>
                      <View style={[styles.statusPill,
                        selectedService.status === 'Active' ? styles.statusPillActive : styles.statusPillInactive,
                        { alignSelf: 'flex-start', marginTop: 4 }]}>
                        <View style={[styles.statusDot, { backgroundColor: selectedService.status === 'Active' ? COLORS.success : COLORS.textMuted }]} />
                        <Text style={[styles.statusPillText, selectedService.status === 'Active' ? styles.statusPillTextActive : styles.statusPillTextInactive]}>
                          {selectedService.status}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.detailSummaryCard}>
                      <Text style={styles.detailSummaryLabel}>Default Price</Text>
                      <Text style={styles.detailPriceValue}>₹{formatINR(selectedService.defaultPrice)}</Text>
                      <Text style={styles.detailSummaryMuted}>{selectedService.pricingType} · {selectedService.billingCycle}</Text>
                    </View>
                  </View>

                  {/* Category & short description */}
                  <View style={styles.detailBlock}>
                    <Text style={styles.detailBlockLabel}>Category</Text>
                    <Text style={styles.detailBlockText}>{selectedService.category || '—'}</Text>
                  </View>

                  <View style={styles.detailBlock}>
                    <Text style={styles.detailBlockLabel}>Short Description</Text>
                    <Text style={styles.detailBlockText}>{selectedService.shortDescription}</Text>
                  </View>

                  {selectedService.detailedDescription ? (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailBlockLabel}>Detailed Description</Text>
                      <Text style={styles.detailBlockText}>{selectedService.detailedDescription}</Text>
                    </View>
                  ) : null}

                  {/* Pricing */}
                  <View style={styles.detailBlock}>
                    <Text style={styles.detailBlockLabel}>Pricing Details</Text>
                    <View style={styles.detailPricingGrid}>
                      <View style={styles.detailPricingItem}>
                        <Text style={styles.detailPricingKey}>Min Qty</Text>
                        <Text style={styles.detailPricingVal}>{selectedService.minimumQuantity ?? 1}</Text>
                      </View>
                      <View style={styles.detailPricingItem}>
                        <Text style={styles.detailPricingKey}>Max Qty</Text>
                        <Text style={styles.detailPricingVal}>{selectedService.maximumQuantity ?? 'Unlimited'}</Text>
                      </View>
                      <View style={styles.detailPricingItem}>
                        <Text style={styles.detailPricingKey}>Tax</Text>
                        <Text style={styles.detailPricingVal}>{selectedService.taxApplicable ? 'Yes' : 'No'}</Text>
                      </View>
                      <View style={styles.detailPricingItem}>
                        <Text style={styles.detailPricingKey}>Tax Rate</Text>
                        <Text style={styles.detailPricingVal}>{selectedService.taxRate ? `${selectedService.taxRate}%` : '—'}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Deliverables */}
                  {selectedService.deliverables && selectedService.deliverables.length > 0 && (
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailBlockLabel}>Deliverables / Scope</Text>
                      {selectedService.deliverables.map((del, idx) => (
                        <View key={idx} style={styles.deliverableDetailRow}>
                          <AppIcon
                            name={del.included !== false ? 'check-circle' : 'close'}
                            size={15}
                            color={del.included !== false ? COLORS.success : COLORS.textMuted}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.deliverableDetailName}>
                              {del.name}
                              {del.quantity ? <Text style={styles.deliverableDetailQty}> · {del.quantity} {del.unit}</Text> : null}
                            </Text>
                            {del.description ? (
                              <Text style={styles.deliverableDetailDesc}>{del.description}</Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Internal Notes */}
                  {selectedService.internalNotes ? (
                    <View style={[styles.detailBlock, styles.internalNotesBlock]}>
                      <Text style={styles.detailBlockLabel}>Internal Notes</Text>
                      <Text style={styles.detailBlockText}>{selectedService.internalNotes}</Text>
                    </View>
                  ) : null}
                </ScrollView>

                {/* Detail footer */}
                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.detailActionBtn}
                    onPress={() => handleOpenEdit(selectedService)}>
                    <AppIcon name="edit" size={14} color={COLORS.primary} />
                    <Text style={styles.detailActionBtnText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.detailActionBtn,
                      selectedService.status === 'Active' ? styles.detailActionBtnWarn : styles.detailActionBtnSuccess,
                    ]}
                    onPress={() => handleToggleStatus(selectedService)}>
                    <AppIcon
                      name={selectedService.status === 'Active' ? 'close' : 'check'}
                      size={14}
                      color={selectedService.status === 'Active' ? COLORS.warningText : COLORS.successText}
                    />
                    <Text style={[styles.detailActionBtnText, {
                      color: selectedService.status === 'Active' ? COLORS.warningText : COLORS.successText,
                    }]}>
                      {selectedService.status === 'Active' ? 'Deactivate' : 'Activate'}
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

      {/* ── PICKER MODALS ──────────────────────────────────────────────── */}
      {/* Category Picker */}
      {renderPickerModal(
        isCategoryPickerOpen,
        () => setIsCategoryPickerOpen(false),
        'Select Category',
        categories.map((c) => ({
          label: c.name + (c.status === 'INACTIVE' ? ' — [Inactive]' : ''),
          value: c._id,
        })),
        formData.categoryId,
        (val) => {
          const cat = categories.find((c) => c._id === val);
          setFormData((prev) => ({
            ...prev,
            categoryId: val,
            category: cat ? cat.name : '',
          }));
          if (formErrors.categoryId) setFormErrors((prev) => ({ ...prev, categoryId: '' }));
        }
      )}

      {/* Pricing Type Picker */}
      {renderPickerModal(
        isPricingTypePickerOpen,
        () => setIsPricingTypePickerOpen(false),
        'Select Pricing Type',
        PRICING_TYPES.map((t) => ({ label: t, value: t })),
        formData.pricingType,
        (val) => setFormData((prev) => ({ ...prev, pricingType: val }))
      )}

      {/* Billing Cycle Picker */}
      {renderPickerModal(
        isBillingCyclePickerOpen,
        () => setIsBillingCyclePickerOpen(false),
        'Select Billing Cycle',
        BILLING_CYCLES.map((b) => ({ label: b, value: b })),
        formData.billingCycle,
        (val) => setFormData((prev) => ({ ...prev, billingCycle: val }))
      )}

      {/* Category Filter Picker */}
      {renderPickerModal(
        isCatFilterPickerOpen,
        () => setIsCatFilterPickerOpen(false),
        'Filter by Category',
        [{ label: 'All Categories', value: '' }, ...categories.map((c) => ({ label: c.name, value: c.name }))],
        categoryFilter,
        (val) => { setCategoryFilter(val); setPage(1); }
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },

  // Filter Bar
  filterBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    gap: 8,
  },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchContainer: {
    flex: 1,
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
  searchInput: { flex: 1, fontSize: 12, color: COLORS.textDark, paddingVertical: 0 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    ...SHADOWS.sm,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.white },

  filterPillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: '#F8FAFC',
    maxWidth: 150,
  },
  filterPillText: { fontSize: 11, fontWeight: '500', color: COLORS.textSecondary, flex: 1 },
  statusTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: '#F1F5F9',
  },
  statusTabActive: {
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  statusTabText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  statusTabTextActive: { color: COLORS.primaryDark },
  clearFilterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
  },
  clearFilterText: { fontSize: 11, fontWeight: '600', color: COLORS.dangerText },

  // Banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  bannerSuccess: { backgroundColor: COLORS.successBg, borderColor: COLORS.successBorder },
  bannerError: { backgroundColor: COLORS.dangerBg, borderColor: COLORS.dangerBorder },
  bannerText: { flex: 1, fontSize: 12, fontWeight: '500' },
  bannerTextSuccess: { color: COLORS.successText },
  bannerTextError: { color: COLORS.dangerText },

  // List
  loaderContainer: { paddingVertical: 48, alignItems: 'center', gap: 12 },
  loaderText: { fontSize: 12, color: COLORS.textSecondary },
  listContent: { padding: 14, gap: 12, paddingBottom: 32 },

  // Service Card
  serviceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardHeaderLeft: { flex: 1 },
  serviceName: { fontSize: 15, fontWeight: '700', color: COLORS.textDark },
  serviceShortDesc: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusPillActive: { backgroundColor: COLORS.successBg, borderColor: COLORS.successBorder },
  statusPillInactive: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  statusPillTextActive: { color: COLORS.successText },
  statusPillTextInactive: { color: COLORS.textSecondary },

  metaTagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  metaBadgePrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primaryBorder,
    maxWidth: 120,
  },
  metaBadgeTextPrimary: { fontSize: 10, fontWeight: '600', color: COLORS.primaryDark, flex: 1 },
  metaBadgePrice: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  metaBadgePriceText: { fontSize: 11, fontWeight: '700', color: COLORS.successText },
  metaBadgeMuted: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metaBadgeMutedText: { fontSize: 10, fontWeight: '500', color: COLORS.textSecondary },
  taxRow: { fontSize: 10, color: COLORS.textMuted },

  // Card Actions
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    backgroundColor: '#F8FAFC',
  },
  actionBtnText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  actionBtnWarn: { borderColor: COLORS.warningBorder, backgroundColor: COLORS.warningBg },
  actionBtnSuccess: { borderColor: COLORS.successBorder, backgroundColor: COLORS.successBg },
  deleteBtn: {
    padding: 7,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
    marginLeft: 'auto',
  },

  // Empty
  emptyContainer: {
    backgroundColor: COLORS.surface,
    padding: 32,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    alignItems: 'center',
    gap: 8,
    margin: 14,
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
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textDark },
  emptySubtitle: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18, maxWidth: 280 },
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
  emptyAddBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.white },

  // Pagination
  paginationSection: {
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    marginTop: 8,
  },
  paginationSummary: { fontSize: 11, color: COLORS.textSecondary },
  paginationControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.surface,
  },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText: { fontSize: 11, fontWeight: '600', color: COLORS.textDark },
  pageBtnTextDisabled: { color: COLORS.textMuted },
  pageIndicator: { paddingHorizontal: 10 },
  pageIndicatorText: { fontSize: 11, fontWeight: '700', color: COLORS.textDark },

  // Modal commons
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  formModalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    ...SHADOWS.md,
  },
  detailModalCard: {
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
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  modalIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textDark },
  modalSubtitle: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  modalCloseBtn: { padding: 6, borderRadius: 6 },
  formBody: { maxHeight: 500 },
  formBodyContent: { padding: 16, gap: 14 },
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
  modalCancelBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  modalSubmitBtn: {
    flex: 1.5,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  modalSubmitBtnDisabled: { opacity: 0.6 },
  modalSubmitBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.white },

  // Form
  sectionHeader: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary, letterSpacing: 0.6, marginTop: 6 },
  sectionHint: { fontSize: 10, color: COLORS.textMuted, marginTop: -10, lineHeight: 15 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  formGroup: { gap: 5 },
  formLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textDark },
  requiredStar: { color: COLORS.danger },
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
  formInputMultiline: { minHeight: 70 },
  formInputError: { borderColor: COLORS.danger },
  errorText: { fontSize: 10, color: COLORS.danger, marginTop: 2 },
  fieldHelperText: { fontSize: 10, color: COLORS.textMuted, lineHeight: 14 },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  pickerTriggerText: { fontSize: 13, color: COLORS.textDark, flex: 1 },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    borderRadius: RADIUS.md,
    paddingLeft: 12,
  },
  currencySymbol: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary, marginRight: 4 },
  priceInput: {
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.textDark,
  },
  inlineRow: { flexDirection: 'row', gap: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  includedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  statusSelectRow: { flexDirection: 'row', gap: 10 },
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
  statusOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryTint },
  radioCircle: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: COLORS.textMuted },
  radioCircleSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  statusOptionText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  statusOptionTextSelected: { color: COLORS.primaryDark },

  // Deliverables
  addDeliverableBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6 },
  addDeliverableBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  noDeliverables: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', paddingVertical: 12, fontStyle: 'italic' },
  deliverableCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.subtleBorder,
    padding: 10,
    gap: 6,
  },
  deliverableCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  deliverableLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },

  // Detail modal
  detailSummaryRow: { flexDirection: 'row', gap: 10 },
  detailSummaryCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  detailSummaryLabel: { fontSize: 10, fontWeight: '500', color: COLORS.textSecondary },
  detailSummaryMuted: { fontSize: 10, color: COLORS.textMuted, marginTop: 2 },
  detailPriceValue: { fontSize: 18, fontWeight: '800', color: COLORS.textDark, marginTop: 4 },
  detailBlock: { gap: 4 },
  detailBlockLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  detailBlockText: { fontSize: 13, color: COLORS.textDark, lineHeight: 18 },
  detailPricingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  detailPricingItem: { minWidth: '45%' },
  detailPricingKey: { fontSize: 10, fontWeight: '500', color: COLORS.textMuted },
  detailPricingVal: { fontSize: 13, fontWeight: '600', color: COLORS.textDark, marginTop: 2 },
  deliverableDetailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  deliverableDetailName: { fontSize: 13, fontWeight: '600', color: COLORS.textDark },
  deliverableDetailQty: { fontSize: 11, fontWeight: '500', color: COLORS.primary },
  deliverableDetailDesc: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  internalNotesBlock: {
    backgroundColor: COLORS.warningBg,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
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
  detailActionBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  detailActionBtnSuccess: { borderColor: COLORS.successBorder, backgroundColor: COLORS.successBg },
  detailActionBtnWarn: { borderColor: COLORS.warningBorder, backgroundColor: COLORS.warningBg },
  detailCloseBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  detailCloseBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },

  // Picker Sheet
  pickerBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,23,42,0.5)' },
  pickerSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
    ...SHADOWS.md,
  },
  pickerHeader: {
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
  pickerTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textDark },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerOptionSelected: { backgroundColor: COLORS.primaryTint },
  pickerOptionText: { fontSize: 13, color: COLORS.textDark },
  pickerOptionTextSelected: { fontWeight: '700', color: COLORS.primaryDark },
});

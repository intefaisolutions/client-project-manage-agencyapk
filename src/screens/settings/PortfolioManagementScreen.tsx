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
  PortfolioItem,
  portfolioService,
  PortfolioStatus,
} from '../../api/portfolio.service';
import { serviceCategoriesService } from '../../api/serviceCategories.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

const STATUS_TABS = ['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'] as const;

export default function PortfolioManagementScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);
  const [catId, setCatId] = useState('');
  const [website, setWebsite] = useState('');
  const [pdf, setPdf] = useState('');
  const [status, setStatus] = useState<PortfolioStatus>('PUBLISHED');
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

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [portRes, catRes] = await Promise.all([
          portfolioService.getPortfolios({
            search: debouncedSearch.trim() || undefined,
            status: statusFilter !== 'ALL' ? statusFilter : undefined,
            limit: 50,
          }),
          serviceCategoriesService.getServiceCategories({ limit: 100 }).catch(() => ({ items: [] })),
        ]);
        setItems(portRes.items || []);
        setCategories((catRes as any).items || []);
      } catch (err: any) {
        setError(err?.message || 'Failed to load portfolio items.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, statusFilter],
  );

  useEffect(() => {
    if (isFocused) loadData();
  }, [isFocused, loadData]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setCatId(categories[0]?._id || '');
    setWebsite('');
    setPdf('');
    setStatus('PUBLISHED');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (item: PortfolioItem) => {
    setEditingItem(item);
    const cid =
      typeof item.serviceCategoryId === 'object'
        ? item.serviceCategoryId?._id
        : item.serviceCategoryId || '';
    setCatId(cid);
    setWebsite(item.website || '');
    setPdf(item.pdf || '');
    setStatus(item.status || 'PUBLISHED');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSave = async () => {
    if (!catId) {
      setFormError('Please select a Service Category.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        serviceCategoryId: catId,
        website: website.trim() || undefined,
        pdf: pdf.trim() || undefined,
        status,
      };
      if (editingItem?._id) {
        await portfolioService.updatePortfolio(editingItem._id, payload);
        setBanner({ text: 'Portfolio item updated.', type: 'success' });
      } else {
        await portfolioService.createPortfolio(payload);
        setBanner({ text: 'Portfolio item created.', type: 'success' });
      }
      setIsFormOpen(false);
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save portfolio item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (item: PortfolioItem) => {
    Alert.alert('Delete Portfolio', 'Delete this portfolio entry?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await portfolioService.deletePortfolio(item._id);
            setBanner({ text: 'Portfolio deleted.', type: 'success' });
            await loadData();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to delete portfolio.', type: 'error' });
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
          <Text style={styles.topTitle}>Portfolio Management</Text>
          <Text style={styles.topSub}>Showcase decks & live case studies</Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCreate}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterSection}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search portfolio..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}>
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setStatusFilter(tab)}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab}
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

      <FlatList
        data={loading || error ? [] : items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={['#4F46E5']}
          />
        }
        renderItem={({ item }) => {
          const catName =
            item.serviceCategory?.name ||
            (typeof item.serviceCategoryId === 'object'
              ? item.serviceCategoryId?.name
              : 'Service Category');
          return (
            <View style={[styles.card, SHADOWS.sm]}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{catName}</Text>
                  {item.website ? (
                    <Text style={styles.linkText} numberOfLines={1}>
                      Web: {item.website}
                    </Text>
                  ) : null}
                  {item.pdf ? (
                    <Text style={styles.linkText} numberOfLines={1}>
                      PDF: {item.pdf}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.cardDivider} />
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleOpenEdit(item)}>
                  <AppIcon name="edit" size={14} color="#4F46E5" />
                  <Text style={[styles.actionText, { color: '#4F46E5' }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleDelete(item)}>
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
              <TouchableOpacity style={styles.retryBtn} onPress={() => loadData()}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.centerBox}>
              <Text style={styles.stateTitle}>No portfolio items found</Text>
            </View>
          )
        }
      />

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
                {editingItem ? 'Edit Portfolio' : 'Add Portfolio'}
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
                <Text style={styles.label}>SERVICE CATEGORY *</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}>
                  {categories.map((c) => {
                    const active = catId === c._id;
                    return (
                      <TouchableOpacity
                        key={c._id}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setCatId(c._id)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>WEBSITE / SHOWCASE URL</Text>
                <TextInput
                  value={website}
                  onChangeText={setWebsite}
                  autoCapitalize="none"
                  placeholder="https://agency.com/portfolio"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DECK PDF URL</Text>
                <TextInput
                  value={pdf}
                  onChangeText={setPdf}
                  autoCapitalize="none"
                  placeholder="https://cdn.agency.com/deck.pdf"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>STATUS</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['PUBLISHED', 'DRAFT', 'ARCHIVED'] as const).map((st) => {
                    const active = status === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setStatus(st)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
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
                onPress={handleSave}>
                {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>Save Portfolio</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="PortfolioManagement"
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
    paddingHorizontal: 14,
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
  tabPill: {
    paddingHorizontal: 14,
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
  linkText: { fontSize: 12, color: '#4F46E5', marginTop: 3 },
  statusBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: 10, fontWeight: '700', color: '#4F46E5' },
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
  chip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#4F46E5' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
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

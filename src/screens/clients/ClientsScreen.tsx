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
  ClientData,
  clientsService,
  CreateClientInput,
} from '../../api/clients.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

const CLIENT_STATUSES = [
  'ALL',
  'ACTIVE',
  'ONBOARDING',
  'RENEWAL_DUE',
  'ON_HOLD',
  'COMPLETED',
  'LOST',
] as const;

const FORM_STATUSES = [
  'ACTIVE',
  'ONBOARDING',
  'RENEWAL_DUE',
  'ON_HOLD',
  'COMPLETED',
  'LOST',
] as const;

function getStatusColors(status?: string) {
  switch ((status || 'ACTIVE').toUpperCase()) {
    case 'ACTIVE':
      return { bg: '#ECFDF5', border: '#A7F3D0', text: '#047857' };
    case 'ONBOARDING':
      return { bg: '#EEF2FF', border: '#C7D2FE', text: '#4338CA' };
    case 'RENEWAL_DUE':
      return { bg: '#FFFBEB', border: '#FDE68A', text: '#B45309' };
    case 'ON_HOLD':
      return { bg: '#F1F5F9', border: '#CBD5E1', text: '#475569' };
    case 'LOST':
      return { bg: '#FEF2F2', border: '#FECACA', text: '#B91C1C' };
    default:
      return { bg: '#F0FDF4', border: '#BBF7D0', text: '#15803D' };
  }
}

export default function ClientsScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [clients, setClients] = useState<ClientData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 12;

  const [teamUsers, setTeamUsers] = useState<any[]>([]);

  // Detail Modal
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [assigningManager, setAssigningManager] = useState(false);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientData | null>(null);
  const [formName, setFormName] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formStatus, setFormStatus] = useState('ACTIVE');
  const [formContact, setFormContact] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formManagerId, setFormManagerId] = useState('');
  const [formBrandLinks, setFormBrandLinks] = useState('');
  const [formDriveLink, setFormDriveLink] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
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
      if (isDetailOpen) {
        setIsDetailOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isFormOpen, submitting, isDetailOpen, isDrawerOpen]);

  const loadClients = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await clientsService.getClients({
          page,
          limit,
          search: debouncedSearch.trim() || undefined,
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
        });
        setClients(res.items || []);
        setTotal(res.total || 0);
      } catch (err: any) {
        setError(err?.message || 'Failed to load clients.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, debouncedSearch, statusFilter],
  );

  useEffect(() => {
    if (isFocused) {
      loadClients();
    }
  }, [isFocused, loadClients]);

  const ensureTeamUsers = async () => {
    if (teamUsers.length === 0) {
      const list = await clientsService.fetchTeamUsers();
      setTeamUsers(list.filter((u) => u.role !== 'CLIENT'));
    }
  };

  const handleOpenCreate = async () => {
    setEditingClient(null);
    setFormName('');
    setFormIndustry('');
    setFormLocation('');
    setFormStatus('ACTIVE');
    setFormContact('');
    setFormEmail('');
    setFormPhone('');
    setFormManagerId('');
    setFormBrandLinks('');
    setFormDriveLink('');
    setFormNotes('');
    setFormError(null);
    setIsFormOpen(true);
    await ensureTeamUsers();
  };

  const handleOpenEdit = async (client: ClientData) => {
    setIsDetailOpen(false);
    setEditingClient(client);
    setFormName(client.name || '');
    setFormIndustry(client.industry || '');
    setFormLocation(client.location || '');
    setFormStatus(client.status || 'ACTIVE');
    setFormContact(client.primaryContact || '');
    setFormEmail(client.email || '');
    setFormPhone(client.phone || '');
    const mgrId =
      typeof client.accountManagerId === 'object'
        ? client.accountManagerId?._id
        : client.accountManagerId || client.accountManager?._id || '';
    setFormManagerId(mgrId);
    setFormBrandLinks(client.brandAssetLinks || '');
    setFormDriveLink(client.driveFolderLink || '');
    setFormNotes(client.notes || '');
    setFormError(null);
    setIsFormOpen(true);
    await ensureTeamUsers();
  };

  const handleSaveClient = async () => {
    if (!formName.trim()) {
      setFormError('Client Name is required.');
      return;
    }

    const payload: CreateClientInput = {
      name: formName.trim(),
      industry: formIndustry.trim() || undefined,
      location: formLocation.trim() || undefined,
      status: formStatus,
      primaryContact: formContact.trim() || undefined,
      email: formEmail.trim() || undefined,
      phone: formPhone.trim() || undefined,
      accountManagerId: formManagerId || undefined,
      brandAssetLinks: formBrandLinks.trim() || undefined,
      driveFolderLink: formDriveLink.trim() || undefined,
      notes: formNotes.trim() || undefined,
    };

    setSubmitting(true);
    setFormError(null);
    try {
      const id = editingClient?._id || editingClient?.id;
      if (id) {
        await clientsService.updateClient(id, payload);
        setBanner({ text: `Client "${payload.name}" updated.`, type: 'success' });
      } else {
        await clientsService.createClient(payload);
        setBanner({ text: `Client "${payload.name}" added.`, type: 'success' });
      }
      setIsFormOpen(false);
      await loadClients();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save client.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetails = async (client: ClientData) => {
    setSelectedClient(client);
    setIsDetailOpen(true);
    const id = client._id || client.id;
    if (!id) return;
    setDetailLoading(true);
    try {
      const [full] = await Promise.all([
        clientsService.getClientById(id),
        ensureTeamUsers(),
      ]);
      setSelectedClient(full);
    } catch {
      // keep summary
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAssignManager = async (managerId: string) => {
    const id = selectedClient?._id || selectedClient?.id;
    if (!id) return;
    setAssigningManager(true);
    try {
      const updated = await clientsService.assignClientTeam(id, managerId);
      setSelectedClient(updated);
      setBanner({ text: 'Account Manager updated.', type: 'success' });
      await loadClients();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to assign manager.');
    } finally {
      setAssigningManager(false);
    }
  };

  const handleDeleteClient = (client: ClientData) => {
    const id = client._id || client.id;
    if (!id) return;
    Alert.alert(
      'Delete Client',
      `Are you sure you want to delete "${client.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await clientsService.deleteClient(id);
              setBanner({ text: `Client "${client.name}" deleted.`, type: 'success' });
              if ((selectedClient?._id || selectedClient?.id) === id) {
                setIsDetailOpen(false);
              }
              await loadClients();
            } catch (err: any) {
              setBanner({ text: err?.message || 'Failed to delete client.', type: 'error' });
            }
          },
        },
      ],
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const renderClientCard = ({ item }: { item: ClientData }) => {
    const sc = getStatusColors(item.status);
    const initials = (item.name || 'CL').slice(0, 2).toUpperCase();
    const subParts = [item.industry, item.location].filter(Boolean).join(' • ');
    const managerName =
      item.accountManager?.name ||
      (typeof item.accountManagerId === 'object' && item.accountManagerId?.firstName
        ? `${item.accountManagerId.firstName} ${item.accountManagerId.lastName || ''}`.trim()
        : '');

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.sm]}
        activeOpacity={0.82}
        onPress={() => handleViewDetails(item)}>
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.cardSub} numberOfLines={1}>
              {subParts || 'Client Account'}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: sc.bg, borderColor: sc.border },
            ]}>
            <Text style={[styles.statusText, { color: sc.text }]}>
              {(item.status || 'ACTIVE').replace('_', ' ')}
            </Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          {item.primaryContact ? (
            <Text style={styles.metaText} numberOfLines={1}>
              Contact: {item.primaryContact}
            </Text>
          ) : null}
          {managerName ? (
            <Text style={styles.metaText} numberOfLines={1}>
              Manager: {managerName}
            </Text>
          ) : null}
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleViewDetails(item)}>
            <AppIcon name="eye" size={14} color="#475569" />
            <Text style={styles.actionText}>Details</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenEdit(item)}>
            <AppIcon name="edit" size={14} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4F46E5' }]}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleDeleteClient(item)}>
            <AppIcon name="trash" size={14} color="#DC2626" />
            <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}>
          <AppIcon name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Clients
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            Retainer portfolio & account health
          </Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCreate}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search & Status Filters */}
      <View style={styles.filterSection}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search client, industry or city..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          {searchInput.length > 0 && (
            <TouchableOpacity onPress={() => setSearchInput('')}>
              <AppIcon name="close" size={14} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusScroll}>
          {CLIENT_STATUSES.map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                style={[styles.statusPill, active && styles.statusPillActive]}
                onPress={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}>
                <Text
                  style={[
                    styles.statusPillText,
                    active && styles.statusPillTextActive,
                  ]}>
                  {st === 'ALL' ? 'All' : st.replace('_', ' ')}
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
          <AppIcon
            name={banner.type === 'success' ? 'check' : 'alert'}
            size={16}
            color={banner.type === 'success' ? '#047857' : '#B91C1C'}
          />
          <Text
            style={[
              styles.bannerText,
              { color: banner.type === 'success' ? '#065F46' : '#991B1B' },
            ]}>
            {banner.text}
          </Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={loading || error ? [] : clients}
        keyExtractor={(item, idx) => item._id || item.id || String(idx)}
        renderItem={renderClientCard}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadClients(true)}
            colors={['#4F46E5']}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.stateTitle}>Loading clients...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <AppIcon name="alert" size={28} color="#EF4444" />
              <Text style={styles.stateTitle}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => loadClients()}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.centerBox}>
              <AppIcon name="users" size={30} color="#94A3B8" />
              <Text style={styles.stateTitle}>No clients found</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={handleOpenCreate}>
                <AppIcon name="plus" size={15} color="#FFFFFF" />
                <Text style={styles.emptyBtnText}>Add Client</Text>
              </TouchableOpacity>
            </View>
          )
        }
        ListFooterComponent={
          !loading && !error && total > limit ? (
            <View style={styles.paginationBar}>
              <TouchableOpacity
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}>
                <Text style={styles.pageBtnText}>Previous</Text>
              </TouchableOpacity>
              <Text style={styles.pageInfo}>
                Page {page} of {totalPages}
              </Text>
              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  page >= totalPages && styles.pageBtnDisabled,
                ]}
                disabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <Text style={styles.pageBtnText}>Next</Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      {/* ─── Client Details Modal ────────────────────────────────────────── */}
      <Modal
        visible={isDetailOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setIsDetailOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle} numberOfLines={1}>
                  {selectedClient?.name || 'Client Details'}
                </Text>
                <Text style={styles.sheetSub}>
                  {[selectedClient?.industry, selectedClient?.location]
                    .filter(Boolean)
                    .join(' • ') || 'Client Profile'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsDetailOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody}>
              {detailLoading ? (
                <ActivityIndicator
                  size="small"
                  color="#4F46E5"
                  style={{ marginVertical: 20 }}
                />
              ) : (
                <>
                  <View style={styles.detailCard}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Status</Text>
                      <Text style={styles.detailVal}>
                        {selectedClient?.status || 'ACTIVE'}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Primary Contact</Text>
                      <Text style={styles.detailVal}>
                        {selectedClient?.primaryContact || '—'}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Email</Text>
                      <Text style={styles.detailVal}>
                        {selectedClient?.email || '—'}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Phone</Text>
                      <Text style={styles.detailVal}>
                        {selectedClient?.phone || '—'}
                      </Text>
                    </View>
                    {selectedClient?.driveFolderLink ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Drive Link</Text>
                        <Text style={[styles.detailVal, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>
                          {selectedClient.driveFolderLink}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {selectedClient?.notes ? (
                    <View style={styles.notesBox}>
                      <Text style={styles.label}>NOTES</Text>
                      <Text style={styles.notesText}>{selectedClient.notes}</Text>
                    </View>
                  ) : null}

                  {teamUsers.length > 0 && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={styles.label}>ASSIGN ACCOUNT MANAGER</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ gap: 8 }}>
                        {teamUsers.map((u) => {
                          const uid = u._id || u.id;
                          const currentMgr =
                            typeof selectedClient?.accountManagerId === 'object'
                              ? selectedClient?.accountManagerId?._id
                              : selectedClient?.accountManagerId ||
                                selectedClient?.accountManager?._id;
                          const active = currentMgr === uid;
                          const fullName =
                            `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                            u.email;
                          return (
                            <TouchableOpacity
                              key={uid}
                              disabled={assigningManager}
                              style={[
                                styles.chip,
                                active && styles.chipSelected,
                              ]}
                              onPress={() => handleAssignManager(uid)}>
                              <Text
                                style={[
                                  styles.chipText,
                                  active && styles.chipTextSelected,
                                ]}>
                                {fullName}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}
                </>
              )}
            </ScrollView>

            {selectedClient && (
              <View style={styles.sheetFooter}>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={() => handleOpenEdit(selectedClient)}>
                  <AppIcon name="edit" size={16} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Edit Client</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ─── Create / Edit Client Modal ──────────────────────────────────── */}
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
                {editingClient ? 'Edit Client' : 'Add New Client'}
              </Text>
              <TouchableOpacity
                style={styles.closeBtn}
                disabled={submitting}
                onPress={() => setIsFormOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.sheetBody}
              keyboardShouldPersistTaps="handled">
              {formError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{formError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CLIENT / BRAND NAME *</Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="e.g. Acme Skincare Pvt Ltd"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>INDUSTRY</Text>
                  <TextInput
                    value={formIndustry}
                    onChangeText={setFormIndustry}
                    placeholder="e.g. D2C Beauty"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>LOCATION</Text>
                  <TextInput
                    value={formLocation}
                    onChangeText={setFormLocation}
                    placeholder="Mumbai, IN"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>STATUS</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}>
                  {FORM_STATUSES.map((st) => {
                    const active = formStatus === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[styles.chip, active && styles.chipSelected]}
                        onPress={() => setFormStatus(st)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextSelected,
                          ]}>
                          {st.replace('_', ' ')}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PRIMARY CONTACT PERSON</Text>
                <TextInput
                  value={formContact}
                  onChangeText={setFormContact}
                  placeholder="Contact person name"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>EMAIL</Text>
                  <TextInput
                    value={formEmail}
                    onChangeText={setFormEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="client@brand.com"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>PHONE</Text>
                  <TextInput
                    value={formPhone}
                    onChangeText={setFormPhone}
                    keyboardType="phone-pad"
                    placeholder="9876543210"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>

              {teamUsers.length > 0 && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>ACCOUNT MANAGER</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}>
                    {teamUsers.map((u) => {
                      const uid = u._id || u.id;
                      const active = formManagerId === uid;
                      const fullName =
                        `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                        u.email;
                      return (
                        <TouchableOpacity
                          key={uid}
                          style={[styles.chip, active && styles.chipSelected]}
                          onPress={() => setFormManagerId(active ? '' : uid)}>
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextSelected,
                            ]}>
                            {fullName}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DRIVE FOLDER LINK</Text>
                <TextInput
                  value={formDriveLink}
                  onChangeText={setFormDriveLink}
                  autoCapitalize="none"
                  placeholder="https://drive.google.com/..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>BRAND ASSET LINKS</Text>
                <TextInput
                  value={formBrandLinks}
                  onChangeText={setFormBrandLinks}
                  autoCapitalize="none"
                  placeholder="Figma / Brand kit URL"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>NOTES</Text>
                <TextInput
                  value={formNotes}
                  onChangeText={setFormNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  placeholder="Key account scope & preferences..."
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, { minHeight: 80 }]}
                />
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
                onPress={handleSaveClient}>
                {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>
                  {editingClient ? 'Save Changes' : 'Create Client'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="Clients"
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
    paddingTop: 10,
    paddingBottom: 12,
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
  statusScroll: { gap: 8 },
  statusPill: {
    paddingHorizontal: 14,
    minHeight: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillActive: { backgroundColor: '#4F46E5' },
  statusPillText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  statusPillTextActive: { color: '#FFFFFF', fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  listContent: { paddingHorizontal: 16, paddingTop: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800', color: '#4F46E5' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusText: { fontSize: 10, fontWeight: '700' },
  metaGrid: { marginTop: 10, gap: 3 },
  metaText: { fontSize: 12, color: '#475569' },
  cardDivider: { height: 1, backgroundColor: '#F1F5F9', marginTop: 10, marginBottom: 4 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  actionText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 54,
    paddingHorizontal: 24,
  },
  stateTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 10 },
  retryBtn: {
    marginTop: 14,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 20,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: { color: '#4F46E5', fontSize: 13, fontWeight: '700' },
  emptyBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 18,
    minHeight: 44,
    borderRadius: 12,
  },
  emptyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  pageBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: { opacity: 0.45 },
  pageBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  pageInfo: { fontSize: 13, fontWeight: '600', color: '#64748B' },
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
    gap: 10,
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  sheetSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  detailCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  detailVal: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  notesBox: { marginTop: 14 },
  notesText: { fontSize: 13, color: '#334155', lineHeight: 19 },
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
  twoCol: { flexDirection: 'row', gap: 10, marginBottom: 14 },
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
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextSelected: { color: '#FFFFFF', fontWeight: '700' },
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

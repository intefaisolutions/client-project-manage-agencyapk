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
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  ChatGroup,
  ChatGroupType,
  ChatVisibilityPolicy,
  communicationService,
  GroupRole,
  ParticipantType,
  PrivacyField,
  SanitizedParticipant,
  VisibilityLevel,
} from '../../api/communication.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

type FilterTab = 'ALL' | 'INTERNAL' | 'CLIENT';

interface PolicyState {
  field: PrivacyField;
  visibility: VisibilityLevel;
  allowedUserIds: string[];
}

const PRIVACY_FIELDS: Array<{
  field: PrivacyField;
  label: string;
  description: string;
}> = [
  {
    field: 'phone',
    label: 'Phone Numbers',
    description: 'Controls visibility of personal phone numbers.',
  },
  {
    field: 'email',
    label: 'Email Addresses',
    description: 'Controls visibility of personal email addresses.',
  },
  {
    field: 'designation',
    label: 'Designation & Title',
    description: 'Controls display of professional role / designation.',
  },
  {
    field: 'department',
    label: 'Department',
    description: 'Controls display of agency department or unit.',
  },
  {
    field: 'clientContactInfo',
    label: 'Client Contact Information',
    description: 'Controls visibility of client phone and email contacts.',
  },
  {
    field: 'clientBusinessDetails',
    label: 'Client Business Details',
    description: 'Controls visibility of client industry and location.',
  },
];

const DEFAULT_POLICY_MAP: Record<PrivacyField, PolicyState> = {
  phone: { field: 'phone', visibility: 'HIDDEN', allowedUserIds: [] },
  email: { field: 'email', visibility: 'HIDDEN', allowedUserIds: [] },
  designation: { field: 'designation', visibility: 'ALL', allowedUserIds: [] },
  department: { field: 'department', visibility: 'ALL', allowedUserIds: [] },
  clientContactInfo: { field: 'clientContactInfo', visibility: 'ALL', allowedUserIds: [] },
  clientBusinessDetails: {
    field: 'clientBusinessDetails',
    visibility: 'ALL',
    allowedUserIds: [],
  },
};

export default function GroupManagementScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<FilterTab>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [usersList, setUsersList] = useState<any[]>([]);
  const [clientsList, setClientsList] = useState<any[]>([]);

  // Create Group Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<ChatGroupType>('INTERNAL');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedCreateMemberIds, setSelectedCreateMemberIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Member Assignment Modal
  const [selectedGroup, setSelectedGroup] = useState<ChatGroup | null>(null);
  const [groupMembers, setGroupMembers] = useState<SanitizedParticipant[]>([]);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [selectedAddIds, setSelectedAddIds] = useState<string[]>([]);
  const [assignRole, setAssignRole] = useState<GroupRole>('MEMBER');
  const [memberSearch, setMemberSearch] = useState('');
  const [savingMembers, setSavingMembers] = useState(false);

  // Privacy & Visibility Modal
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [policyMap, setPolicyMap] = useState<Record<PrivacyField, PolicyState>>(
    DEFAULT_POLICY_MAP,
  );
  const [savingPrivacy, setSavingPrivacy] = useState(false);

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
      if (isPrivacyOpen) {
        if (!savingPrivacy) setIsPrivacyOpen(false);
        return true;
      }
      if (isMembersOpen) {
        if (!savingMembers) setIsMembersOpen(false);
        return true;
      }
      if (isCreateOpen) {
        if (!creating) setIsCreateOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [
    isPrivacyOpen,
    savingPrivacy,
    isMembersOpen,
    savingMembers,
    isCreateOpen,
    creating,
    isDrawerOpen,
  ]);

  const loadGroups = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const list = await communicationService.listGroups(
          typeFilter,
          debouncedSearch,
        );
        setGroups(list);
      } catch (err: any) {
        setError(err?.message || 'Failed to load chat channels.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [typeFilter, debouncedSearch],
  );

  useEffect(() => {
    if (isFocused) {
      loadGroups();
    }
  }, [isFocused, loadGroups]);

  const ensureAuxLists = async () => {
    if (usersList.length === 0 || clientsList.length === 0) {
      const [u, c] = await Promise.all([
        communicationService.fetchUsers(),
        communicationService.fetchClients(),
      ]);
      setUsersList(u);
      setClientsList(c);
    }
  };

  const handleOpenCreate = async () => {
    setNewName('');
    setNewDesc('');
    setNewType('INTERNAL');
    setSelectedClientId('');
    setSelectedCreateMemberIds([]);
    setCreateError(null);
    setIsCreateOpen(true);
    await ensureAuxLists();
  };

  const handleCreateGroup = async () => {
    if (!newName.trim()) {
      setCreateError('Channel name is required.');
      return;
    }
    if (newType === 'CLIENT' && !selectedClientId && clientsList.length > 0) {
      setCreateError('Please select a client for a Client Channel.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      await communicationService.createGroup({
        name: newName.trim(),
        description: newDesc.trim() || undefined,
        type: newType,
        clientId: newType === 'CLIENT' && selectedClientId ? selectedClientId : undefined,
        members: selectedCreateMemberIds.map((userId) => ({
          userId,
          participantType: 'TEAM_MEMBER',
          groupRole: 'MEMBER',
        })),
      });
      setIsCreateOpen(false);
      setBanner({ text: `Channel "${newName.trim()}" created.`, type: 'success' });
      await loadGroups();
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create channel.');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenMembers = async (group: ChatGroup) => {
    setSelectedGroup(group);
    setSelectedAddIds([]);
    setAssignRole('MEMBER');
    setMemberSearch('');
    setIsMembersOpen(true);
    try {
      const [details] = await Promise.all([
        communicationService.getGroupDetails(group._id),
        ensureAuxLists(),
      ]);
      setGroupMembers(details.members || []);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load members.', type: 'error' });
    }
  };

  const handleAddMembers = async () => {
    if (!selectedGroup || selectedAddIds.length === 0) return;
    setSavingMembers(true);
    try {
      await communicationService.addMembers(
        selectedGroup._id,
        selectedAddIds.map((userId) => {
          const u = usersList.find((user) => (user._id || user.id) === userId);
          const pType: ParticipantType =
            selectedGroup.type === 'CLIENT' && u?.role === 'CLIENT'
              ? 'CLIENT_CONTACT'
              : 'TEAM_MEMBER';
          return {
            userId,
            participantType: pType,
            groupRole: assignRole,
          };
        }),
      );
      const details = await communicationService.getGroupDetails(selectedGroup._id);
      setGroupMembers(details.members || []);
      setSelectedAddIds([]);
      setBanner({ text: 'Members assigned successfully.', type: 'success' });
      await loadGroups();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to assign members.');
    } finally {
      setSavingMembers(false);
    }
  };

  const handleRemoveMember = (member: SanitizedParticipant) => {
    if (!selectedGroup) return;
    const uid = member._id || member.id;
    Alert.alert('Remove Member', `Remove ${member.name} from "${selectedGroup.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await communicationService.removeMember(selectedGroup._id, uid);
            setGroupMembers((prev) =>
              prev.filter((m) => (m._id || m.id) !== uid),
            );
            setBanner({ text: `${member.name} removed.`, type: 'success' });
            await loadGroups();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to remove member.');
          }
        },
      },
    ]);
  };

  const handleOpenPrivacy = async (group: ChatGroup) => {
    setSelectedGroup(group);
    setPolicyMap({ ...DEFAULT_POLICY_MAP });
    setIsPrivacyOpen(true);
    try {
      const details = await communicationService.getGroupDetails(group._id);
      setGroupMembers(details.members || []);
      const policies: ChatVisibilityPolicy[] = details.policies || [];
      if (policies.length > 0) {
        setPolicyMap((prev) => {
          const next = { ...prev };
          for (const p of policies) {
            if (!p.subjectUserId && next[p.field]) {
              next[p.field] = {
                field: p.field,
                visibility: p.visibility,
                allowedUserIds: (p.allowedUserIds || []).map((id: any) =>
                  typeof id === 'object' ? id._id : id,
                ),
              };
            }
          }
          return next;
        });
      }
    } catch (err: any) {
      setBanner({
        text: err?.message || 'Failed to load privacy settings.',
        type: 'error',
      });
    }
  };

  const handleSavePrivacy = async () => {
    if (!selectedGroup) return;
    setSavingPrivacy(true);
    try {
      const payload = Object.values(policyMap).map((p) => ({
        field: p.field,
        visibility: p.visibility,
        allowedUserIds: p.visibility === 'SELECTED' ? p.allowedUserIds : [],
      }));
      await communicationService.updateVisibility(selectedGroup._id, payload);
      setIsPrivacyOpen(false);
      setBanner({ text: 'Privacy & visibility policies saved.', type: 'success' });
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update privacy policies.');
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleArchiveGroup = (group: ChatGroup) => {
    Alert.alert('Archive Channel', `Are you sure you want to archive "${group.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          try {
            await communicationService.archiveGroup(group._id);
            setBanner({ text: `"${group.name}" archived.`, type: 'success' });
            await loadGroups();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to archive group.', type: 'error' });
          }
        },
      },
    ]);
  };

  const existingMemberIds = new Set(groupMembers.map((m) => m._id || m.id));
  const availableUsersToAdd = usersList.filter((u) => {
    if (existingMemberIds.has(u._id || u.id)) return false;
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    const email = (u.email || '').toLowerCase();
    return fullName.includes(q) || email.includes(q);
  });

  const renderGroupCard = ({ item }: { item: ChatGroup }) => {
    const isClient = item.type === 'CLIENT';
    const isArchived = item.status === 'ARCHIVED';
    const creatorName = item.createdBy
      ? `${item.createdBy.firstName || ''} ${item.createdBy.lastName || ''}`.trim()
      : 'Admin';

    return (
      <View style={[styles.card, SHADOWS.sm]}>
        <View style={styles.cardTop}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isClient ? '#ECFDF5' : '#EEF2FF' },
            ]}>
            <AppIcon
              name={isClient ? 'building' : 'users'}
              size={18}
              color={isClient ? '#059669' : '#4F46E5'}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.cardSub} numberOfLines={1}>
              {isClient ? 'Client Channel' : 'Internal Team'}
              {item.clientId?.name ? ` • ${item.clientId.name}` : ''}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              isArchived ? styles.statusArchived : styles.statusActive,
            ]}>
            <Text
              style={[
                styles.statusText,
                { color: isArchived ? '#64748B' : '#047857' },
              ]}>
              {item.status || 'ACTIVE'}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            {item.memberCount ?? 0} participant(s)
          </Text>
          <Text style={styles.metaText}>Created by {creatorName}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigation.navigate('ChatRoom', {
                groupId: item._id,
                groupName: item.name,
                groupType: item.type,
              })
            }>
            <AppIcon name="message" size={14} color="#0284C7" />
            <Text style={[styles.actionText, { color: '#0284C7' }]}>Chat</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenMembers(item)}>
            <AppIcon name="users" size={14} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4F46E5' }]}>Members</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenPrivacy(item)}>
            <AppIcon name="shield" size={14} color="#7C3AED" />
            <Text style={[styles.actionText, { color: '#7C3AED' }]}>Privacy</Text>
          </TouchableOpacity>

          {!isArchived && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleArchiveGroup(item)}>
              <AppIcon name="trash" size={14} color="#DC2626" />
              <Text style={[styles.actionText, { color: '#DC2626' }]}>
                Archive
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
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
            Group Management
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            Channels, member assignment & privacy
          </Text>
        </View>

        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCreate}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Create</Text>
        </TouchableOpacity>
      </View>

      {/* Type Tabs */}
      <View style={styles.tabsRow}>
        {(['ALL', 'INTERNAL', 'CLIENT'] as const).map((tab) => {
          const active = typeFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => setTypeFilter(tab)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab === 'ALL'
                  ? 'All Channels'
                  : tab === 'INTERNAL'
                    ? 'Internal Only'
                    : 'Client Channels'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search channels..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          {searchInput.length > 0 && (
            <TouchableOpacity onPress={() => setSearchInput('')}>
              <AppIcon name="close" size={14} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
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
        data={loading || error ? [] : groups}
        keyExtractor={(item) => item._id}
        renderItem={renderGroupCard}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadGroups(true)}
            colors={['#4F46E5']}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.stateTitle}>Loading channels...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <AppIcon name="alert" size={28} color="#EF4444" />
              <Text style={styles.stateTitle}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => loadGroups()}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.centerBox}>
              <AppIcon name="folder" size={30} color="#94A3B8" />
              <Text style={styles.stateTitle}>No chat channels found</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={handleOpenCreate}>
                <AppIcon name="plus" size={15} color="#FFFFFF" />
                <Text style={styles.emptyBtnText}>Create Channel</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      {/* ─── Create Channel Modal ────────────────────────────────────────── */}
      <Modal
        visible={isCreateOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!creating) setIsCreateOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!creating) setIsCreateOpen(false);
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
              <Text style={styles.sheetTitle}>Create Chat Channel</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                disabled={creating}
                onPress={() => setIsCreateOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {createError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{createError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CHANNEL TYPE</Text>
                <View style={styles.typeRow}>
                  {(['INTERNAL', 'CLIENT'] as const).map((t) => {
                    const active = newType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.typeOpt, active && styles.typeOptActive]}
                        onPress={() => setNewType(t)}>
                        <Text
                          style={[
                            styles.typeOptText,
                            active && styles.typeOptTextActive,
                          ]}>
                          {t === 'INTERNAL' ? 'Internal Team' : 'Client Channel'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CHANNEL NAME *</Text>
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="e.g. Brand Strategy Hub"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DESCRIPTION</Text>
                <TextInput
                  value={newDesc}
                  onChangeText={setNewDesc}
                  placeholder="Channel purpose..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              {newType === 'CLIENT' && clientsList.length > 0 && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>CLIENT *</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}>
                    {clientsList.map((c) => {
                      const cid = c._id || c.id;
                      const selected = selectedClientId === cid;
                      return (
                        <TouchableOpacity
                          key={cid}
                          style={[styles.chip, selected && styles.chipSelected]}
                          onPress={() => setSelectedClientId(cid)}>
                          <Text
                            style={[
                              styles.chipText,
                              selected && styles.chipTextSelected,
                            ]}>
                            {c.name || c.companyName || 'Client'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {usersList.length > 0 && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>
                    INITIAL MEMBERS ({selectedCreateMemberIds.length})
                  </Text>
                  {usersList.slice(0, 15).map((u) => {
                    const uid = u._id || u.id;
                    const picked = selectedCreateMemberIds.includes(uid);
                    const fullName =
                      `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
                    return (
                      <TouchableOpacity
                        key={uid}
                        style={[styles.pickRow, picked && styles.pickRowActive]}
                        onPress={() =>
                          setSelectedCreateMemberIds((prev) =>
                            prev.includes(uid)
                              ? prev.filter((x) => x !== uid)
                              : [...prev, uid],
                          )
                        }>
                        <Text style={styles.pickName}>{fullName}</Text>
                        <AppIcon
                          name={picked ? 'check' : 'plus'}
                          size={15}
                          color={picked ? '#4F46E5' : '#94A3B8'}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={creating}
                onPress={() => setIsCreateOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, creating && { opacity: 0.65 }]}
                disabled={creating}
                onPress={handleCreateGroup}>
                {creating && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>Create Channel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── Member Assignment Modal ─────────────────────────────────────── */}
      <Modal
        visible={isMembersOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingMembers) setIsMembersOpen(false);
        }}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!savingMembers) setIsMembersOpen(false);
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
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Member Assignment</Text>
                <Text style={styles.sheetSub} numberOfLines={1}>
                  {selectedGroup?.name}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsMembersOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody}>
              <Text style={styles.label}>
                CURRENT MEMBERS ({groupMembers.length})
              </Text>
              {groupMembers.map((m) => (
                <View key={m._id || m.id} style={styles.memberRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{m.name}</Text>
                    <Text style={styles.memberMeta}>
                      {m.groupRole || 'MEMBER'} •{' '}
                      {m.participantType === 'CLIENT_CONTACT' ? 'Client' : 'Team'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => handleRemoveMember(m)}>
                    <AppIcon name="trash" size={15} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              ))}

              <Text style={[styles.label, { marginTop: 16 }]}>
                ASSIGN GROUP ROLE
              </Text>
              <View style={[styles.levelRow, { marginBottom: 12 }]}>
                {(['MEMBER', 'ADMIN', 'OBSERVER'] as const).map((r) => {
                  const active = assignRole === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[styles.levelPill, active && styles.levelPillActive]}
                      onPress={() => setAssignRole(r)}>
                      <Text
                        style={[
                          styles.levelText,
                          active && styles.levelTextActive,
                        ]}>
                        {r}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>
                ASSIGN NEW MEMBERS ({selectedAddIds.length} selected)
              </Text>
              <TextInput
                value={memberSearch}
                onChangeText={setMemberSearch}
                placeholder="Search by name or email..."
                placeholderTextColor="#94A3B8"
                style={[styles.input, { marginBottom: 10 }]}
              />
              {availableUsersToAdd.length === 0 ? (
                <Text style={styles.emptyNote}>
                  No eligible users found to assign.
                </Text>
              ) : (
                availableUsersToAdd.map((u) => {
                  const uid = u._id || u.id;
                  const picked = selectedAddIds.includes(uid);
                  const fullName =
                    `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
                  return (
                    <TouchableOpacity
                      key={uid}
                      style={[styles.pickRow, picked && styles.pickRowActive]}
                      onPress={() =>
                        setSelectedAddIds((prev) =>
                          prev.includes(uid)
                            ? prev.filter((x) => x !== uid)
                            : [...prev, uid],
                        )
                      }>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pickName}>{fullName}</Text>
                        <Text style={styles.memberMeta}>
                          {u.role || 'TEAM'} • {u.email}
                        </Text>
                      </View>
                      <AppIcon
                        name={picked ? 'check' : 'plus'}
                        size={15}
                        color={picked ? '#4F46E5' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsMembersOpen(false)}>
                <Text style={styles.cancelBtnText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (selectedAddIds.length === 0 || savingMembers) && {
                    opacity: 0.55,
                  },
                ]}
                disabled={selectedAddIds.length === 0 || savingMembers}
                onPress={handleAddMembers}>
                {savingMembers && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}
                <Text style={styles.submitBtnText}>
                  Assign ({selectedAddIds.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── Privacy & Visibility Modal ──────────────────────────────────── */}
      <Modal
        visible={isPrivacyOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingPrivacy) setIsPrivacyOpen(false);
        }}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!savingPrivacy) setIsPrivacyOpen(false);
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
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Privacy & Visibility</Text>
                <Text style={styles.sheetSub} numberOfLines={1}>
                  {selectedGroup?.name}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsPrivacyOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody}>
              {PRIVACY_FIELDS.map((cfg) => {
                const state = policyMap[cfg.field];
                return (
                  <View key={cfg.field} style={styles.privacyCard}>
                    <Text style={styles.privacyLabel}>{cfg.label}</Text>
                    <Text style={styles.privacyDesc}>{cfg.description}</Text>

                    <View style={styles.levelRow}>
                      {(['HIDDEN', 'SELECTED', 'ALL'] as const).map((lvl) => {
                        const active = state.visibility === lvl;
                        return (
                          <TouchableOpacity
                            key={lvl}
                            style={[
                              styles.levelPill,
                              active && styles.levelPillActive,
                            ]}
                            onPress={() =>
                              setPolicyMap((prev) => ({
                                ...prev,
                                [cfg.field]: {
                                  ...prev[cfg.field],
                                  visibility: lvl,
                                },
                              }))
                            }>
                            <Text
                              style={[
                                styles.levelText,
                                active && styles.levelTextActive,
                              ]}>
                              {lvl}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {state.visibility === 'SELECTED' &&
                      groupMembers.length > 0 && (
                        <View style={styles.allowedWrap}>
                          <Text style={styles.allowedTitle}>
                            Allowed Members:
                          </Text>
                          <View style={styles.allowedChips}>
                            {groupMembers.map((m) => {
                              const mid = m._id || m.id;
                              const allowed = state.allowedUserIds.includes(mid);
                              return (
                                <TouchableOpacity
                                  key={mid}
                                  style={[
                                    styles.allowedChip,
                                    allowed && styles.allowedChipActive,
                                  ]}
                                  onPress={() => {
                                    setPolicyMap((prev) => {
                                      const cur = prev[cfg.field].allowedUserIds;
                                      const next = cur.includes(mid)
                                        ? cur.filter((x) => x !== mid)
                                        : [...cur, mid];
                                      return {
                                        ...prev,
                                        [cfg.field]: {
                                          ...prev[cfg.field],
                                          allowedUserIds: next,
                                        },
                                      };
                                    });
                                  }}>
                                  <Text
                                    style={[
                                      styles.allowedChipText,
                                      allowed && styles.allowedChipTextActive,
                                    ]}>
                                    {m.name}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                      )}
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={savingPrivacy}
                onPress={() => setIsPrivacyOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, savingPrivacy && { opacity: 0.65 }]}
                disabled={savingPrivacy}
                onPress={handleSavePrivacy}>
                {savingPrivacy && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}
                <Text style={styles.submitBtnText}>Save Policies</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="GroupManagement"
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
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  tabPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: '#0F172A' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A', paddingVertical: 8 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  listContent: { paddingHorizontal: 16, paddingTop: 10 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 14 },
  statusActive: { backgroundColor: '#ECFDF5' },
  statusArchived: { backgroundColor: '#F1F5F9' },
  statusText: { fontSize: 10, fontWeight: '700' },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  metaText: { fontSize: 12, color: '#64748B' },
  cardDivider: { height: 1, backgroundColor: '#F1F5F9', marginTop: 10, marginBottom: 4 },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 6,
  },
  actionText: { fontSize: 12, fontWeight: '700' },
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
  typeRow: { flexDirection: 'row', gap: 8 },
  typeOpt: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeOptActive: { backgroundColor: '#4F46E5' },
  typeOptText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  typeOptTextActive: { color: '#FFFFFF', fontWeight: '700' },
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
  chipText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  chipTextSelected: { color: '#FFFFFF' },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginBottom: 6,
  },
  pickRowActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  pickName: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  memberName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  memberMeta: { fontSize: 11, color: '#64748B', marginTop: 1 },
  removeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyNote: { fontSize: 12, color: '#64748B', marginBottom: 12 },
  privacyCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  privacyLabel: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  privacyDesc: { fontSize: 12, color: '#64748B', marginTop: 2, marginBottom: 10 },
  levelRow: { flexDirection: 'row', gap: 6 },
  levelPill: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPillActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  levelText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  levelTextActive: { color: '#FFFFFF' },
  allowedWrap: { marginTop: 10 },
  allowedTitle: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 6 },
  allowedChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  allowedChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  allowedChipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  allowedChipText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  allowedChipTextActive: { color: '#4F46E5', fontWeight: '700' },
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

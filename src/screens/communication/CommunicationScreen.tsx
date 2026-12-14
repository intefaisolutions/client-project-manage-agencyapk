import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { RouteProp, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  ChatGroup,
  ChatGroupType,
  communicationService,
} from '../../api/communication.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { COLORS, SHADOWS } from '../../constants/theme';

type FilterTab = 'ALL' | 'INTERNAL' | 'CLIENT';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'ALL', label: 'All Chats' },
  { id: 'INTERNAL', label: 'Internal Team' },
  { id: 'CLIENT', label: 'Client Chats' },
];

function formatTime(dateInput?: string): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

export default function CommunicationScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Communication'>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [filterType, setFilterType] = useState<FilterTab>(
    route.params?.filter || 'ALL',
  );
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create Group Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupType, setNewGroupType] = useState<ChatGroupType>('INTERNAL');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [clientsList, setClientsList] = useState<any[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.filter) {
      setFilterType(route.params.filter);
    }
  }, [route.params?.filter]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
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
  }, [isCreateOpen, creating, isDrawerOpen]);

  const loadGroups = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const list = await communicationService.listGroups(
          filterType,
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
    [filterType, debouncedSearch],
  );

  useEffect(() => {
    if (isFocused) {
      loadGroups();
    }
  }, [isFocused, loadGroups]);

  const handleOpenCreate = async () => {
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupType(filterType === 'CLIENT' ? 'CLIENT' : 'INTERNAL');
    setSelectedClientId('');
    setSelectedMemberIds([]);
    setCreateError(null);
    setIsCreateOpen(true);

    if (usersList.length === 0 || clientsList.length === 0) {
      const [u, c] = await Promise.all([
        communicationService.fetchUsers(),
        communicationService.fetchClients(),
      ]);
      setUsersList(u);
      setClientsList(c);
    }
  };

  const toggleMember = (uid: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      setCreateError('Group name is required.');
      return;
    }
    if (newGroupType === 'CLIENT' && !selectedClientId && clientsList.length > 0) {
      setCreateError('Please select a client for a Client Chat group.');
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const created = await communicationService.createGroup({
        name: newGroupName.trim(),
        description: newGroupDesc.trim() || undefined,
        type: newGroupType,
        clientId: newGroupType === 'CLIENT' && selectedClientId ? selectedClientId : undefined,
        members: selectedMemberIds.map((userId) => ({
          userId,
          participantType: 'TEAM_MEMBER',
          groupRole: 'MEMBER',
        })),
      });
      setIsCreateOpen(false);
      await loadGroups();
      if (created?._id) {
        navigation.navigate('ChatRoom', {
          groupId: created._id,
          groupName: created.name,
          groupType: created.type,
        });
      }
    } catch (err: any) {
      setCreateError(err?.message || 'Failed to create group.');
    } finally {
      setCreating(false);
    }
  };

  const renderGroupCard = ({ item }: { item: ChatGroup }) => {
    const isClient = item.type === 'CLIENT';
    const initials = (item.name || 'CH').slice(0, 2).toUpperCase();
    const unread = item.unreadCount || 0;
    const lastText = item.lastMessage?.text
      ? item.lastMessage.text
      : item.lastMessage?.attachmentsCount
        ? 'Attachment shared'
        : 'No messages yet';

    return (
      <TouchableOpacity
        style={[styles.chatCard, SHADOWS.sm]}
        activeOpacity={0.8}
        onPress={() =>
          navigation.navigate('ChatRoom', {
            groupId: item._id,
            groupName: item.name,
            groupType: item.type,
          })
        }>
        <View
          style={[
            styles.avatar,
            { backgroundColor: isClient ? '#ECFDF5' : '#EEF2FF' },
          ]}>
          <Text
            style={[
              styles.avatarText,
              { color: isClient ? '#059669' : '#4F46E5' },
            ]}>
            {initials}
          </Text>
        </View>

        <View style={styles.chatBody}>
          <View style={styles.chatTopRow}>
            <Text style={styles.chatName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.chatTime}>
              {formatTime(item.lastMessage?.createdAt || item.updatedAt)}
            </Text>
          </View>

          <View style={styles.chatMetaRow}>
            <View
              style={[
                styles.typeBadge,
                {
                  backgroundColor: isClient ? '#D1FAE5' : '#E0E7FF',
                },
              ]}>
              <Text
                style={[
                  styles.typeBadgeText,
                  { color: isClient ? '#047857' : '#4338CA' },
                ]}>
                {isClient ? 'Client' : 'Internal'}
              </Text>
            </View>
            {item.clientId?.name ? (
              <Text style={styles.clientNameText} numberOfLines={1}>
                • {item.clientId.name}
              </Text>
            ) : null}
          </View>

          <View style={styles.chatBottomRow}>
            <Text style={styles.lastMsgText} numberOfLines={1}>
              {item.lastMessage?.sender?.firstName
                ? `${item.lastMessage.sender.firstName}: `
                : ''}
              {lastText}
            </Text>
            {unread > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}>
          <AppIcon name="menu" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Communication
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            Team & client messaging channels
          </Text>
        </View>

        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCreate}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsRow}>
        {FILTER_TABS.map((tab) => {
          const active = filterType === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => setFilterType(tab.id)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search chat channels..."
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

      {/* Chat List */}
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
              <Text style={styles.stateTitle}>Loading conversations...</Text>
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
              <AppIcon name="message" size={32} color="#94A3B8" />
              <Text style={styles.stateTitle}>No channels found</Text>
              <Text style={styles.stateSub}>
                Start a new internal team or client conversation.
              </Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={handleOpenCreate}>
                <AppIcon name="plus" size={15} color="#FFFFFF" />
                <Text style={styles.emptyBtnText}>Create Channel</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      {/* Create Group Modal */}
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

            <ScrollView
              style={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {createError && (
                <View style={styles.errorBox}>
                  <AppIcon name="alert" size={16} color="#DC2626" />
                  <Text style={styles.errorText}>{createError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CHANNEL TYPE</Text>
                <View style={styles.typeRow}>
                  {(['INTERNAL', 'CLIENT'] as const).map((t) => {
                    const active = newGroupType === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.typeOpt, active && styles.typeOptActive]}
                        onPress={() => setNewGroupType(t)}>
                        <Text
                          style={[
                            styles.typeOptText,
                            active && styles.typeOptTextActive,
                          ]}>
                          {t === 'INTERNAL' ? 'Internal Team' : 'Client Chat'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CHANNEL NAME *</Text>
                <TextInput
                  value={newGroupName}
                  onChangeText={setNewGroupName}
                  placeholder="e.g. Q4 Campaign Execution"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DESCRIPTION</Text>
                <TextInput
                  value={newGroupDesc}
                  onChangeText={setNewGroupDesc}
                  placeholder="Purpose of this channel..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              {newGroupType === 'CLIENT' && clientsList.length > 0 && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>LINK CLIENT *</Text>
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
                    ADD TEAM MEMBERS ({selectedMemberIds.length} selected)
                  </Text>
                  <View style={styles.membersList}>
                    {usersList.slice(0, 20).map((u) => {
                      const uid = u._id || u.id;
                      const picked = selectedMemberIds.includes(uid);
                      const fullName =
                        `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                        u.email;
                      return (
                        <TouchableOpacity
                          key={uid}
                          style={[
                            styles.memberPickRow,
                            picked && styles.memberPickRowActive,
                          ]}
                          onPress={() => toggleMember(uid)}>
                          <Text style={styles.memberPickName} numberOfLines={1}>
                            {fullName}
                          </Text>
                          <AppIcon
                            name={picked ? 'check' : 'plus'}
                            size={15}
                            color={picked ? '#4F46E5' : '#94A3B8'}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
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

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="Communication"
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
  tabPillActive: { backgroundColor: '#4F46E5' },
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
  listContent: { paddingHorizontal: 16, paddingTop: 10 },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 13,
    marginBottom: 10,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800' },
  chatBody: { flex: 1 },
  chatTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chatName: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0F172A' },
  chatTime: { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  chatMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  typeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  typeBadgeText: { fontSize: 10, fontWeight: '700' },
  clientNameText: { flex: 1, fontSize: 11, color: '#64748B' },
  chatBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    gap: 8,
  },
  lastMsgText: { flex: 1, fontSize: 13, color: '#64748B' },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    textAlign: 'center',
  },
  stateSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },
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
  membersList: { gap: 6 },
  memberPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  memberPickRowActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  memberPickName: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0F172A' },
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

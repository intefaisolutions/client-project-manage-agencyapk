import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { RouteProp, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  ChatGroup,
  ChatMessage,
  communicationService,
  SanitizedParticipant,
} from '../../api/communication.service';
import { getSession } from '../../storage/session';
import { AppIcon } from '../../components/common/AppIcon';

function formatMsgTime(dateInput?: string): string {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatRoomScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChatRoom'>>();
  const isFocused = useIsFocused();

  const { groupId, groupName, groupType } = route.params;

  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [group, setGroup] = useState<ChatGroup | null>(null);
  const [members, setMembers] = useState<SanitizedParticipant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [inputText, setInputText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);

  // Group Details / Add Members Modals
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [selectedAddIds, setSelectedAddIds] = useState<string[]>([]);
  const [addingMembers, setAddingMembers] = useState(false);

  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    getSession().then((s) => {
      const uid = s?.user?._id || (s?.user as any)?.id || '';
      setCurrentUserId(uid);
    });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isAddOpen) {
        setIsAddOpen(false);
        return true;
      }
      if (isDetailsOpen) {
        setIsDetailsOpen(false);
        return true;
      }
      navigation.goBack();
      return true;
    });
    return () => sub.remove();
  }, [isAddOpen, isDetailsOpen, navigation]);

  const loadRoom = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [details, msgsRes] = await Promise.all([
          communicationService.getGroupDetails(groupId),
          communicationService.listMessages(groupId, 1, 80),
        ]);
        if (details?.group) setGroup(details.group);
        if (Array.isArray(details?.members)) setMembers(details.members);

        const unique = (msgsRes.items || []).filter(
          (m, idx, arr) => arr.findIndex((x) => x._id === m._id) === idx,
        );
        setMessages(unique);

        await communicationService.markAsRead(groupId).catch(() => null);
      } catch (err: any) {
        if (!silent) {
          Alert.alert('Error', err?.message || 'Failed to load conversation.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [groupId],
  );

  useEffect(() => {
    if (isFocused) {
      loadRoom(false);
    }
  }, [isFocused, loadRoom]);

  // Poll every 4 seconds while focused for live incoming messages
  useEffect(() => {
    if (!isFocused) return;
    const interval = setInterval(() => {
      loadRoom(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [isFocused, loadRoom]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || sending) return;

    setSending(true);
    try {
      await communicationService.sendMessage(groupId, {
        text,
        messageType: 'TEXT',
        replyToMessageId: replyTo?._id,
        isInternalNote: effectiveType === 'CLIENT' ? isInternalNote : false,
      });
      setInputText('');
      setReplyTo(null);
      await loadRoom(true);
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } catch (err: any) {
      Alert.alert('Send Failed', err?.message || 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleMessageLongPress = (msg: ChatMessage) => {
    if (msg.messageType === 'SYSTEM') return;
    const isMine =
      msg.senderId === currentUserId || msg.sender?._id === currentUserId;

    const buttons: any[] = [
      { text: 'Reply', onPress: () => setReplyTo(msg) },
      {
        text: msg.isPinned ? 'Unpin Message' : 'Pin Message',
        onPress: async () => {
          try {
            await communicationService.updateMessage(groupId, msg._id, {
              isPinned: !msg.isPinned,
            });
            await loadRoom(true);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to update message.');
          }
        },
      },
    ];

    if (isMine || group?.myRole === 'ADMIN') {
      buttons.push({
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await communicationService.deleteMessage(groupId, msg._id);
            await loadRoom(true);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to delete message.');
          }
        },
      });
    }

    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Message Actions', msg.text.slice(0, 60), buttons);
  };

  const handleOpenAddMembers = async () => {
    setSelectedAddIds([]);
    setIsAddOpen(true);
    if (allUsers.length === 0) {
      const users = await communicationService.fetchUsers();
      setAllUsers(users);
    }
  };

  const handleConfirmAddMembers = async () => {
    if (selectedAddIds.length === 0) return;
    setAddingMembers(true);
    try {
      await communicationService.addMembers(
        groupId,
        selectedAddIds.map((userId) => ({
          userId,
          participantType: 'TEAM_MEMBER',
          groupRole: 'MEMBER',
        })),
      );
      setIsAddOpen(false);
      await loadRoom(true);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add members.');
    } finally {
      setAddingMembers(false);
    }
  };

  const handleRemoveMember = (member: SanitizedParticipant) => {
    const uid = member._id || member.id;
    Alert.alert('Remove Member', `Remove ${member.name} from this channel?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await communicationService.removeMember(groupId, uid);
            await loadRoom(true);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to remove member.');
          }
        },
      },
    ]);
  };

  const handleArchiveGroup = () => {
    Alert.alert('Archive Channel', `Archive "${group?.name || groupName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Archive',
        style: 'destructive',
        onPress: async () => {
          try {
            await communicationService.archiveGroup(groupId);
            setIsDetailsOpen(false);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to archive group.');
          }
        },
      },
    ]);
  };

  const effectiveName = group?.name || groupName || 'Conversation';
  const effectiveType = group?.type || groupType || 'INTERNAL';

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    if (item.messageType === 'SYSTEM') {
      return (
        <View style={styles.systemMsgWrap}>
          <Text style={styles.systemMsgText}>{item.text}</Text>
        </View>
      );
    }

    const isMine =
      item.senderId === currentUserId || item.sender?._id === currentUserId;
    const senderName =
      item.sender?.name ||
      `${item.sender?.firstName || ''} ${item.sender?.lastName || ''}`.trim() ||
      'Member';

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onLongPress={() => handleMessageLongPress(item)}
        style={[
          styles.msgRow,
          isMine ? styles.msgRowMine : styles.msgRowOther,
        ]}>
        <View
          style={[
            styles.bubble,
            isMine ? styles.bubbleMine : styles.bubbleOther,
            item.isInternalNote && styles.bubbleInternalNote,
          ]}>
          {!isMine && (
            <Text style={styles.senderName} numberOfLines={1}>
              {senderName}
            </Text>
          )}

          {item.isInternalNote && (
            <View style={styles.internalBadge}>
              <Text style={styles.internalBadgeText}>Internal Note</Text>
            </View>
          )}

          {item.isPinned && (
            <Text style={styles.pinnedTag}>Pinned</Text>
          )}

          {item.replyToMessageId?.text ? (
            <View style={styles.replyPreview}>
              <Text style={styles.replyPreviewText} numberOfLines={1}>
                {item.replyToMessageId.text}
              </Text>
            </View>
          ) : null}

          <Text
            style={[
              styles.msgText,
              isMine && !item.isInternalNote ? styles.msgTextMine : styles.msgTextOther,
            ]}>
            {item.text}
          </Text>

          <Text
            style={[
              styles.msgTime,
              isMine && !item.isInternalNote ? styles.msgTimeMine : styles.msgTimeOther,
            ]}>
            {formatMsgTime(item.createdAt)}
            {item.editedAt ? ' (edited)' : ''}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const existingMemberIds = new Set(members.map((m) => m._id || m.id));
  const availableUsers = allUsers.filter(
    (u) => !existingMemberIds.has(u._id || u.id),
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}>
          <AppIcon name="back" size={20} color="#0F172A" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.titleWrap}
          onPress={() => setIsDetailsOpen(true)}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {effectiveName}
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            {effectiveType === 'CLIENT' ? 'Client Channel' : 'Internal Team'} •{' '}
            {members.length} members
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setIsDetailsOpen(true)}>
          <AppIcon name="users" size={19} color="#4F46E5" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item._id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            ListEmptyComponent={
              <View style={styles.centerBox}>
                <AppIcon name="message" size={30} color="#94A3B8" />
                <Text style={styles.loadingText}>
                  No messages yet. Say hello!
                </Text>
              </View>
            }
          />
        )}

        {/* Reply Banner */}
        {replyTo && (
          <View style={styles.replyBanner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.replyBannerTitle}>Replying to message</Text>
              <Text style={styles.replyBannerText} numberOfLines={1}>
                {replyTo.text}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyTo(null)}>
              <AppIcon name="close" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>
        )}

        {/* Internal Note Toggle for Client Channels */}
        {effectiveType === 'CLIENT' && (
          <View style={styles.internalNoteBar}>
            <Text style={styles.internalNoteLabel}>
              Internal Note (hidden from client)
            </Text>
            <Switch
              value={isInternalNote}
              onValueChange={setIsInternalNote}
              trackColor={{ false: '#CBD5E1', true: '#FCD34D' }}
              thumbColor={isInternalNote ? '#D97706' : '#F8FAFC'}
            />
          </View>
        )}

        {/* Input Composer */}
        <View
          style={[
            styles.composer,
            { paddingBottom: Math.max(insets.bottom, 10) },
          ]}>
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder={
              isInternalNote
                ? 'Write internal team note...'
                : 'Type a message...'
            }
            placeholderTextColor="#94A3B8"
            style={styles.composerInput}
            multiline
          />
          <TouchableOpacity
            style={[
              styles.sendBtn,
              (!inputText.trim() || sending) && { opacity: 0.5 },
            ]}
            disabled={!inputText.trim() || sending}
            onPress={handleSend}>
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <AppIcon name="chevron-right" size={20} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Group Details Modal */}
      <Modal
        visible={isDetailsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailsOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setIsDetailsOpen(false)}>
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
                <Text style={styles.sheetTitle}>{effectiveName}</Text>
                <Text style={styles.sheetSub}>
                  {group?.description || `${members.length} participant(s)`}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setIsDetailsOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody}>
              <View style={styles.membersHeader}>
                <Text style={styles.membersTitle}>
                  Participants ({members.length})
                </Text>
                <TouchableOpacity
                  style={styles.addMemberBtn}
                  onPress={handleOpenAddMembers}>
                  <AppIcon name="plus" size={14} color="#4F46E5" />
                  <Text style={styles.addMemberText}>Add</Text>
                </TouchableOpacity>
              </View>

              {members.map((m) => (
                <View key={m._id || m.id} style={styles.memberRow}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>
                      {(m.name || 'M').slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{m.name}</Text>
                    <Text style={styles.memberRole}>
                      {m.groupRole || 'MEMBER'} •{' '}
                      {m.participantType === 'CLIENT_CONTACT'
                        ? 'Client'
                        : 'Team'}
                    </Text>
                  </View>
                  {(m._id || m.id) !== currentUserId && (
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => handleRemoveMember(m)}>
                      <AppIcon name="trash" size={15} color="#DC2626" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.archiveBtn}
                onPress={handleArchiveGroup}>
                <Text style={styles.archiveBtnText}>Archive Channel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Members Modal */}
      <Modal
        visible={isAddOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setIsAddOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Add Members</Text>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => setIsAddOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {availableUsers.length === 0 ? (
                <Text style={styles.loadingText}>
                  All available team members are already in this channel.
                </Text>
              ) : (
                availableUsers.map((u) => {
                  const uid = u._id || u.id;
                  const picked = selectedAddIds.includes(uid);
                  const fullName =
                    `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
                    u.email;
                  return (
                    <TouchableOpacity
                      key={uid}
                      style={[
                        styles.pickRow,
                        picked && styles.pickRowActive,
                      ]}
                      onPress={() =>
                        setSelectedAddIds((prev) =>
                          prev.includes(uid)
                            ? prev.filter((x) => x !== uid)
                            : [...prev, uid],
                        )
                      }>
                      <Text style={styles.pickName}>{fullName}</Text>
                      <AppIcon
                        name={picked ? 'check' : 'plus'}
                        size={16}
                        color={picked ? '#4F46E5' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={[
                  styles.confirmAddBtn,
                  (selectedAddIds.length === 0 || addingMembers) && {
                    opacity: 0.55,
                  },
                ]}
                disabled={selectedAddIds.length === 0 || addingMembers}
                onPress={handleConfirmAddMembers}>
                {addingMembers && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}
                <Text style={styles.confirmAddText}>
                  Add ({selectedAddIds.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: { flex: 1 },
  topTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  topSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: { fontSize: 13, color: '#64748B', marginTop: 8, textAlign: 'center' },
  messagesList: { padding: 14, gap: 8, flexGrow: 1 },
  systemMsgWrap: { alignItems: 'center', marginVertical: 6 },
  systemMsgText: {
    fontSize: 11,
    color: '#64748B',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  msgRow: { flexDirection: 'row', marginBottom: 4 },
  msgRowMine: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bubbleMine: { backgroundColor: '#4F46E5', borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  bubbleInternalNote: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  senderName: { fontSize: 11, fontWeight: '700', color: '#4F46E5', marginBottom: 2 },
  internalBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  internalBadgeText: { fontSize: 10, fontWeight: '700', color: '#B45309' },
  pinnedTag: { fontSize: 10, fontWeight: '700', color: '#F59E0B', marginBottom: 2 },
  replyPreview: {
    borderLeftWidth: 2,
    borderLeftColor: '#94A3B8',
    paddingLeft: 8,
    marginBottom: 4,
  },
  replyPreviewText: { fontSize: 11, color: '#64748B' },
  msgText: { fontSize: 14, lineHeight: 20 },
  msgTextMine: { color: '#FFFFFF' },
  msgTextOther: { color: '#0F172A' },
  msgTime: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  msgTimeMine: { color: 'rgba(255,255,255,0.75)' },
  msgTimeOther: { color: '#94A3B8' },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  replyBannerTitle: { fontSize: 11, fontWeight: '700', color: '#4F46E5' },
  replyBannerText: { fontSize: 12, color: '#64748B' },
  internalNoteBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  internalNoteLabel: { fontSize: 12, fontWeight: '600', color: '#92400E' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  composerInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 110,
    minHeight: 44,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  membersTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  addMemberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 10,
  },
  addMemberText: { fontSize: 12, fontWeight: '700', color: '#4F46E5' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: { fontSize: 12, fontWeight: '700', color: '#4F46E5' },
  memberName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  memberRole: { fontSize: 11, color: '#64748B', marginTop: 1 },
  removeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  archiveBtn: {
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveBtnText: { fontSize: 14, fontWeight: '700', color: '#DC2626' },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  pickRowActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  pickName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  confirmAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
  },
  confirmAddText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

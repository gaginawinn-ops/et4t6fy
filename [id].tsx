import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Audio } from "expo-av";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useChat, type Message } from "@/context/ChatContext";
import { ChatBubble } from "@/components/ChatBubble";
import { useColors } from "@/hooks/useColors";

function GlassBar({ children, style }: { children: React.ReactNode; style?: object }) {
  if (Platform.OS === "ios") {
    return (
      <View style={[{ overflow: "hidden" }, style]}>
        <BlurView intensity={72} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(255,255,255,0.1)" }}>
          {children}
        </View>
      </View>
    );
  }
  return <View style={[{ backgroundColor: "rgba(10,10,20,0.95)", borderTopColor: "rgba(255,255,255,0.08)", borderTopWidth: StyleSheet.hairlineWidth }, style]}>{children}</View>;
}

export default function GroupScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const { user, ghostMode } = useAuth();
  const { sendGroupMessage, markGroupRead, leaveGroup, startChat, uploadMedia } = useChat();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [dmModal, setDmModal] = useState<Message | null>(null);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    markGroupRead(id);
    const q = query(
      collection(db, "groups", id, "messages"),
      orderBy("timestamp", "asc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const msgs: Message[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Message, "id">),
      }));
      setMessages(msgs);
    });
    return () => unsub();
  }, [id]);

  const handleSend = useCallback(async () => {
    if (!text.trim() || !user || !id) return;
    const content = text.trim();
    setText("");
    const reply = replyTo;
    setReplyTo(null);
    setSending(true);
    try {
      await sendGroupMessage(id, {
        senderId: user.uid,
        senderName: ghostMode ? "Anonymous" : user.username,
        text: content,
        type: reply ? "reply" : "text",
        timestamp: Date.now(),
        isAnonymous: ghostMode,
        replyTo: reply
          ? { id: reply.id, text: reply.text, senderName: reply.senderName }
          : null,
      });
    } finally {
      setSending(false);
    }
  }, [text, user, id, sendGroupMessage, ghostMode, replyTo]);

  const handlePickMedia = async () => {
    setShowAttach(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert("Permission needed"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      quality: 0.8,
      videoMaxDuration: 60,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const isVideo = asset.type === "video";
    setSending(true);
    try {
      const ext = isVideo ? "mp4" : "jpg";
      const url = await uploadMedia(asset.uri, `groups/${id}/${Date.now()}.${ext}`);
      await sendGroupMessage(id!, {
        senderId: user!.uid, senderName: ghostMode ? "Anonymous" : user!.username,
        text: "", type: isVideo ? "video" : "image", mediaUrl: url, timestamp: Date.now(),
        isAnonymous: ghostMode, replyTo: null,
      });
    } catch (e) { Alert.alert("Upload failed", String(e)); }
    finally { setSending(false); }
  };

  const handleOpenCamera = () => {
    setShowAttach(false);
    router.push({ pathname: "/camera", params: { chatId: id, chatType: "groups" } });
  };

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) { Alert.alert("Microphone permission needed"); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      setRecording(rec);
      setIsRecording(true);
    } catch { Alert.alert("Could not start recording"); }
  };

  const stopRecording = async () => {
    if (!recording) return;
    setIsRecording(false);
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setRecording(null);
    if (!uri) return;
    setSending(true);
    try {
      const url = await uploadMedia(uri, `groups/${id}/${Date.now()}.m4a`);
      await sendGroupMessage(id!, {
        senderId: user!.uid, senderName: ghostMode ? "Anonymous" : user!.username,
        text: "", type: "audio", mediaUrl: url, timestamp: Date.now(),
        isAnonymous: ghostMode, replyTo: null,
      });
    } catch (e) { Alert.alert("Upload failed", String(e)); }
    finally { setSending(false); }
  };

  const handleLeave = () => {
    Alert.alert("Leave Group", "Are you sure you want to leave this group?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "LEAVE", style: "destructive",
        onPress: async () => { await leaveGroup(id!); router.back(); },
      },
    ]);
  };

  const handleDM = async (msg: Message) => {
    setDmModal(null);
    if (!msg.senderId || msg.senderId === user?.uid) return;
    try {
      const chatId = await startChat(msg.senderId);
      router.push({ pathname: "/chat/[id]", params: { id: chatId, name: msg.isAnonymous ? "Anonymous" : msg.senderName } });
    } catch { Alert.alert("Error", "Could not open chat"); }
  };

  const groupName = name ?? "Group";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 20 : insets.top }]}>
        {Platform.OS === "ios" && <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: Platform.OS === "ios" ? "transparent" : "rgba(10,10,20,0.97)", borderBottomColor: "rgba(255,255,255,0.07)", borderBottomWidth: StyleSheet.hairlineWidth }]} />
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={28} color={colors.foreground} />
        </TouchableOpacity>
        <View style={[styles.headerAvatarWrap, { backgroundColor: ghostMode ? "rgba(168,85,247,0.2)" : "rgba(34,197,94,0.12)", borderColor: ghostMode ? "rgba(168,85,247,0.4)" : "rgba(34,197,94,0.3)" }]}>
          <Feather name={ghostMode ? "eye-off" : "users"} size={16} color={ghostMode ? colors.primary : colors.accent} />
        </View>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: colors.foreground }]}>{groupName}</Text>
          <View style={styles.headerStatus}>
            <View style={[styles.onlineDot, { backgroundColor: ghostMode ? colors.primary : colors.accent }]} />
            <Text style={[styles.headerStatusText, { color: ghostMode ? colors.primary : colors.accent }]}>
              {ghostMode ? "Ghost Mode Active" : "Encrypted Channel"}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLeave} style={[styles.leaveBtn, { backgroundColor: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.25)" }]}>
          <Feather name="log-out" size={15} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        {/* ── Messages ── */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ChatBubble
              message={item}
              isMe={item.senderId === user?.uid}
              onReply={setReplyTo}
              onLongPress={() => {
                if (item.senderId !== user?.uid) setDmModal(item);
              }}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={[styles.lockIcon, { backgroundColor: "rgba(168,85,247,0.1)", borderColor: "rgba(168,85,247,0.2)" }]}>
                <Feather name="users" size={24} color={colors.primary} />
              </View>
              <Text style={[styles.emptyText, { color: colors.foreground }]}>Group is encrypted</Text>
              <Text style={[styles.emptySubText, { color: colors.mutedForeground }]}>Be the first to transmit</Text>
            </View>
          }
          contentContainerStyle={{ paddingVertical: 8, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        />

        {/* Ghost Mode Banner */}
        {ghostMode && (
          <View style={[styles.ghostBar, { backgroundColor: "rgba(168,85,247,0.08)", borderTopColor: "rgba(168,85,247,0.15)" }]}>
            <Feather name="eye-off" size={11} color={colors.primary} />
            <Text style={[styles.ghostBarText, { color: colors.primary }]}>Sending as Anonymous</Text>
          </View>
        )}

        {/* Reply Preview */}
        {replyTo && (
          <View style={[styles.replyPreview, { backgroundColor: colors.muted, borderLeftColor: colors.primary }]}>
            <Feather name="corner-up-left" size={14} color={colors.primary} style={{ marginRight: 4 }} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.replyName, { color: colors.primary }]}>{replyTo.senderName}</Text>
              <Text style={[styles.replyText, { color: colors.mutedForeground }]} numberOfLines={1}>
                {replyTo.text || "📎 Media"}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyTo(null)} style={{ padding: 4 }}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        )}

        {/* Attachment Panel */}
        {showAttach && (
          <View style={[styles.attachSheet, { backgroundColor: colors.card, borderTopColor: "rgba(255,255,255,0.06)" }]}>
            <View style={styles.attachGrid}>
              {[
                { icon: "image" as const, label: "Gallery", color: "#a855f7", bg: "rgba(168,85,247,0.15)", action: handlePickMedia },
                { icon: "camera" as const, label: "Camera", color: "#22c55e", bg: "rgba(34,197,94,0.15)", action: handleOpenCamera },
              ].map(({ icon, label, color, bg, action }) => (
                <TouchableOpacity key={label} style={styles.attachItem} onPress={action} activeOpacity={0.8}>
                  <View style={[styles.attachIconWrap, { backgroundColor: bg, borderColor: color + "40" }]}>
                    <Feather name={icon} size={24} color={color} />
                  </View>
                  <Text style={[styles.attachLabel, { color: colors.mutedForeground }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── Input Bar — glass style ── */}
        <GlassBar style={{ paddingBottom: Platform.OS === "web" ? 12 : insets.bottom + 4 }}>
          <View style={styles.inputRow}>
            <TouchableOpacity
              onPress={() => setShowAttach(!showAttach)}
              style={[styles.iconBtn, showAttach && { backgroundColor: "rgba(168,85,247,0.15)" }]}
            >
              <Feather name={showAttach ? "x" : "plus"} size={22} color={showAttach ? colors.primary : colors.mutedForeground} />
            </TouchableOpacity>

            <View style={[styles.inputWrap, { backgroundColor: "rgba(255,255,255,0.07)", borderColor: ghostMode ? "rgba(168,85,247,0.3)" : "rgba(255,255,255,0.1)" }]}>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder={ghostMode ? "Anonymous message…" : "Message"}
                placeholderTextColor={colors.mutedForeground}
                value={text}
                onChangeText={setText}
                multiline
                maxLength={2000}
              />
            </View>

            {!text.trim() && !isRecording && (
              <TouchableOpacity onPress={handleOpenCamera} style={styles.iconBtn}>
                <Feather name="camera" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            )}

            {text.trim() ? (
              <TouchableOpacity
                onPress={handleSend}
                disabled={sending}
                style={[styles.sendBtn, { backgroundColor: ghostMode ? "#7c3aed" : colors.primary }]}
              >
                {sending ? <ActivityIndicator size="small" color="#fff" /> : <Feather name="send" size={18} color="#fff" />}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPressIn={startRecording}
                onPressOut={stopRecording}
                style={[styles.sendBtn, { backgroundColor: isRecording ? "rgba(239,68,68,0.9)" : colors.primary }]}
              >
                {sending ? <ActivityIndicator size="small" color="#fff" /> : <Feather name="mic" size={18} color="#fff" />}
              </TouchableOpacity>
            )}
          </View>
        </GlassBar>
      </KeyboardAvoidingView>

      {/* DM Modal */}
      <Modal visible={!!dmModal} transparent animationType="fade" onRequestClose={() => setDmModal(null)}>
        <TouchableOpacity style={styles.dmOverlay} onPress={() => setDmModal(null)} activeOpacity={1}>
          <View style={[styles.dmCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.dmAvatar, { backgroundColor: "rgba(168,85,247,0.15)", borderColor: "rgba(168,85,247,0.3)" }]}>
              <Feather name="user" size={22} color={colors.primary} />
            </View>
            <Text style={[styles.dmTitle, { color: colors.foreground }]}>
              {dmModal?.isAnonymous ? "Anonymous Operative" : dmModal?.senderName}
            </Text>
            <Text style={[styles.dmSub, { color: colors.mutedForeground }]} numberOfLines={2}>
              "{dmModal?.text?.slice(0, 80)}"
            </Text>
            <TouchableOpacity
              style={[styles.dmBtn, { backgroundColor: colors.primary }]}
              onPress={() => dmModal && handleDM(dmModal)}
            >
              <Feather name="message-circle" size={16} color="#fff" />
              <Text style={styles.dmBtnText}>SEND PRIVATE MESSAGE</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setDmModal(null)} style={styles.dmCancel}>
              <Text style={[styles.dmCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 8, paddingBottom: 10, gap: 8, zIndex: 10,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerAvatarWrap: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontWeight: "700" },
  headerStatus: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
  onlineDot: { width: 6, height: 6, borderRadius: 3 },
  headerStatusText: { fontSize: 10, fontWeight: "600" },
  leaveBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },

  ghostBar: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 5, borderTopWidth: 1 },
  ghostBarText: { fontSize: 11, fontWeight: "600" },

  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  lockIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  emptyText: { fontSize: 14, fontWeight: "600", textAlign: "center" },
  emptySubText: { fontSize: 12, textAlign: "center", lineHeight: 18 },

  replyPreview: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 8, borderLeftWidth: 3 },
  replyName: { fontSize: 11, fontWeight: "700" },
  replyText: { fontSize: 12, marginTop: 1 },

  attachSheet: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16, paddingBottom: 12 },
  attachGrid: { flexDirection: "row", justifyContent: "space-around", paddingHorizontal: 40 },
  attachItem: { alignItems: "center", gap: 8 },
  attachIconWrap: { width: 60, height: 60, borderRadius: 18, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  attachLabel: { fontSize: 11, fontWeight: "600" },

  inputRow: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6, gap: 8 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  inputWrap: { flex: 1, borderRadius: 24, borderWidth: 1, paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 10 : 8, maxHeight: 130 },
  input: { fontSize: 15, lineHeight: 21 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },

  dmOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 24 },
  dmCard: { width: "100%", borderRadius: 24, padding: 24, borderWidth: 1, gap: 12, alignItems: "center" },
  dmAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  dmTitle: { fontSize: 17, fontWeight: "800" },
  dmSub: { fontSize: 13, fontStyle: "italic", textAlign: "center" },
  dmBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 14, width: "100%" },
  dmBtnText: { color: "#fff", fontWeight: "900", fontSize: 13, letterSpacing: 0.5 },
  dmCancel: { alignItems: "center", paddingVertical: 4 },
  dmCancelText: { fontSize: 13 },
});

import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChat } from "@/context/ChatContext";
import { useAuth } from "@/context/AuthContext";
import { ChatListItem } from "@/components/ChatListItem";
import { useColors } from "@/hooks/useColors";

export default function ChatsScreen() {
  const { chats, searchUserById, startChat } = useChat();
  const { user } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [searchModal, setSearchModal] = useState(false);
  const [searchId, setSearchId] = useState("");
  const [searching, setSearching] = useState(false);

  const sortedChats = [...chats].sort((a, b) => b.lastMessageTime - a.lastMessageTime);

  const handleSearch = async () => {
    if (!searchId.trim()) return;
    setSearching(true);
    try {
      const found = await searchUserById(searchId.trim());
      if (!found) {
        Alert.alert("Not Found", "No operative with that User ID.");
        return;
      }
      if (found.uid === user?.uid) {
        Alert.alert("Error", "Cannot start a chat with yourself.");
        return;
      }
      const chatId = await startChat(found.uid);
      setSearchModal(false);
      setSearchId("");
      router.push({ pathname: "/chat/[id]", params: { id: chatId, name: found.username } });
    } catch {
      Alert.alert("Error", "Failed to start chat.");
    } finally {
      setSearching(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.border,
            paddingTop: Platform.OS === "web" ? 67 : insets.top,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>MESSAGES</Text>
        <View style={styles.headerRight}>
          <View style={[styles.headerBadge, { backgroundColor: "rgba(168,85,247,0.12)", borderColor: colors.border }]}>
            <Feather name="lock" size={10} color={colors.primary} />
            <Text style={[styles.headerBadgeText, { color: colors.primary }]}>E2E ENCRYPTED</Text>
          </View>
          <TouchableOpacity
            onPress={() => setSearchModal(true)}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Feather name="user-plus" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={sortedChats}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChatListItem
            name={item.contactName}
            lastMessage={item.lastMessage}
            lastMessageTime={item.lastMessageTime}
            unreadCount={item.unreadCount}
            status={item.contactStatus}
            onPress={() =>
              router.push({ pathname: "/chat/[id]", params: { id: item.id, name: item.contactName } })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="message-circle" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No active vectors</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Tap + to find an operative by User ID
            </Text>
          </View>
        }
        contentContainerStyle={sortedChats.length === 0 ? { flex: 1 } : {}}
        style={{ flex: 1 }}
      />

      <Modal visible={searchModal} transparent animationType="slide" onRequestClose={() => setSearchModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>FIND OPERATIVE</Text>
              <TouchableOpacity onPress={() => setSearchModal(false)}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Enter the operative's User ID (8-character alphanumeric)
            </Text>
            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="hash" size={14} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="e.g. AB3X9KQ7"
                placeholderTextColor={colors.mutedForeground}
                value={searchId}
                onChangeText={setSearchId}
                autoCapitalize="characters"
                maxLength={8}
              />
            </View>
            <TouchableOpacity
              style={[styles.searchBtn, { backgroundColor: colors.primary, opacity: searching ? 0.6 : 1 }]}
              onPress={handleSearch}
              disabled={searching}
            >
              <Text style={styles.searchBtnText}>{searching ? "SCANNING..." : "LOCATE OPERATIVE"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  headerTitle: { fontSize: 24, fontWeight: "900", letterSpacing: -0.5 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  headerBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  headerBadgeText: { fontSize: 9, fontWeight: "700", letterSpacing: 0.8 },
  addBtn: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingBottom: 80 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  emptyText: { fontSize: 13, textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modalCard: { borderRadius: 24, borderWidth: 1, padding: 24, gap: 14, margin: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 16, fontWeight: "900", letterSpacing: 0.5 },
  modalSub: { fontSize: 13, lineHeight: 18 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 48 },
  input: { flex: 1, fontSize: 16, fontWeight: "700", letterSpacing: 1 },
  searchBtn: { height: 50, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  searchBtnText: { color: "#fff", fontWeight: "900", fontSize: 13, letterSpacing: 0.5 },
});

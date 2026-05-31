import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  SectionList,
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
import { GroupListItem } from "@/components/GroupListItem";
import { useColors } from "@/hooks/useColors";

export default function GroupsScreen() {
  const { groups, joinGroup, joinGroupById, createGroup } = useChat();
  const { user } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [createModal, setCreateModal] = useState(false);
  const [joinModal, setJoinModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [groupType, setGroupType] = useState<"private" | "public">("private");
  const [joinId, setJoinId] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const myGroups = groups.filter((g) => g.members.includes(user?.uid ?? ""));
  const filtered = myGroups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = async () => {
    if (!groupName.trim()) { Alert.alert("Error", "Enter a group name"); return; }
    setLoading(true);
    try {
      const docId = await createGroup(groupName.trim(), groupType, groupDesc.trim());
      setCreateModal(false);
      setGroupName(""); setGroupDesc("");
      router.push({ pathname: "/group/[id]", params: { id: docId, name: groupName.trim() } });
    } catch {
      Alert.alert("Error", "Failed to create group");
    } finally { setLoading(false); }
  };

  const handleJoin = async () => {
    if (!joinId.trim()) return;
    setLoading(true);
    try {
      const docId = await joinGroupById(joinId.trim());
      if (!docId) { Alert.alert("Not Found", "No group with that Group ID"); return; }
      setJoinModal(false); setJoinId("");
      router.push({ pathname: "/group/[id]", params: { id: docId } });
    } catch {
      Alert.alert("Error", "Failed to join group");
    } finally { setLoading(false); }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: Platform.OS === "web" ? 67 : insets.top, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>GROUPS</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => setJoinModal(true)} style={[styles.iconBtn, { backgroundColor: colors.secondary }]}>
            <Feather name="hash" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCreateModal(true)} style={[styles.iconBtn, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
        <Feather name="search" size={14} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          placeholder="Search groups..."
          placeholderTextColor={colors.mutedForeground}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <GroupListItem
            group={item}
            isMember={true}
            onPress={() => router.push({ pathname: "/group/[id]", params: { id: item.id, name: item.name } })}
            onJoin={() => joinGroup(item.id)}
            unreadCount={item.unreadCount}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No groups yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Create or join a group using its Group ID
            </Text>
          </View>
        }
        contentContainerStyle={filtered.length === 0 ? { flex: 1 } : {}}
        style={{ flex: 1 }}
      />

      {/* Create Group Modal */}
      <Modal visible={createModal} transparent animationType="slide" onRequestClose={() => setCreateModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>CREATE GROUP</Text>
              <TouchableOpacity onPress={() => setCreateModal(false)}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            <View style={[styles.typeRow, { backgroundColor: colors.muted, borderRadius: 12 }]}>
              {(["private", "public"] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setGroupType(t)}
                  style={[styles.typeBtn, groupType === t && { backgroundColor: t === "private" ? colors.primary : colors.accent }]}
                >
                  <Feather name={t === "private" ? "users" : "globe"} size={14} color={groupType === t ? "#fff" : colors.mutedForeground} />
                  <Text style={[styles.typeText, { color: groupType === t ? "#fff" : colors.mutedForeground }]}>
                    {t === "private" ? "PRIVATE" : "PUBLIC"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Group name..."
                placeholderTextColor={colors.mutedForeground}
                value={groupName}
                onChangeText={setGroupName}
              />
            </View>
            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Description (optional)"
                placeholderTextColor={colors.mutedForeground}
                value={groupDesc}
                onChangeText={setGroupDesc}
              />
            </View>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary, opacity: loading ? 0.6 : 1 }]}
              onPress={handleCreate}
              disabled={loading}
            >
              <Text style={styles.actionBtnText}>{loading ? "CREATING..." : "CREATE GROUP"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Join by ID Modal */}
      <Modal visible={joinModal} transparent animationType="slide" onRequestClose={() => setJoinModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>JOIN BY GROUP ID</Text>
              <TouchableOpacity onPress={() => setJoinModal(false)}>
                <Feather name="x" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <View style={[styles.inputRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Feather name="hash" size={14} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground, letterSpacing: 2, fontSize: 16, fontWeight: "700" }]}
                placeholder="6-char Group ID"
                placeholderTextColor={colors.mutedForeground}
                value={joinId}
                onChangeText={setJoinId}
                autoCapitalize="characters"
                maxLength={6}
              />
            </View>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.accent, opacity: loading ? 0.6 : 1 }]}
              onPress={handleJoin}
              disabled={loading}
            >
              <Text style={styles.actionBtnText}>{loading ? "JOINING..." : "JOIN GROUP"}</Text>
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
  headerActions: { flexDirection: "row", gap: 8, marginBottom: 2 },
  iconBtn: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  searchBar: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 16, marginVertical: 10, paddingHorizontal: 14, height: 40, borderRadius: 12, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 14 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingBottom: 80 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  emptyText: { fontSize: 13, textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  modalCard: { borderRadius: 24, borderWidth: 1, padding: 24, gap: 14, margin: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 16, fontWeight: "900", letterSpacing: 0.5 },
  typeRow: { flexDirection: "row", padding: 4, gap: 4 },
  typeBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 10 },
  typeText: { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 48 },
  input: { flex: 1, fontSize: 14 },
  actionBtn: { height: 50, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  actionBtnText: { color: "#fff", fontWeight: "900", fontSize: 13, letterSpacing: 0.5 },
});

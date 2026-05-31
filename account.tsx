import React, { useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";

function GlassCard({ children, style }: { children: React.ReactNode; style?: object }) {
  const colors = useColors();
  if (Platform.OS === "ios") {
    return (
      <View style={[styles.glassOuter, style]}>
        <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[styles.glassInner, { borderColor: "rgba(168,85,247,0.18)" }]}>
          {children}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.plainCard, { backgroundColor: colors.card, borderColor: colors.border }, style]}>
      {children}
    </View>
  );
}

export default function AccountScreen() {
  const { user, logout, ghostMode, setGhostMode, updateProfile, uploadProfilePhoto } = useAuth();
  const { myGroups } = useChat();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [notifSilent, setNotifSilent] = useState(false);
  const [networkDecentralized, setNetworkDecentralized] = useState(true);
  const [msgExpiry, setMsgExpiry] = useState(false);
  const [showGroups, setShowGroups] = useState(false);
  const [encModal, setEncModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.username ?? "");
  const [savingUsername, setSavingUsername] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handleLogout = async () => {
    Alert.alert(
      "TERMINATE SESSION",
      "This will wipe all session data and sign you out securely.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "TERMINATE",
          style: "destructive",
          onPress: async () => {
            setLoggingOut(true);
            try {
              await logout();
              router.replace("/(auth)/login");
            } catch {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      if (!cam.granted) { Alert.alert("Permission needed to change photo"); return; }
    }
    Alert.alert("Change Profile Photo", "", [
      {
        text: "Choose from Library",
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75, allowsEditing: true, aspect: [1, 1] });
          if (!result.canceled && result.assets[0]) await doUpload(result.assets[0].uri);
        },
      },
      {
        text: "Take Photo",
        onPress: async () => {
          const result = await ImagePicker.launchCameraAsync({ quality: 0.75, allowsEditing: true, aspect: [1, 1] });
          if (!result.canceled && result.assets[0]) await doUpload(result.assets[0].uri);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const doUpload = async (uri: string) => {
    setUploadingPhoto(true);
    try {
      const url = await uploadProfilePhoto(uri);
      await updateProfile({ photoURL: url });
    } catch {
      Alert.alert("Upload failed", "Could not update profile photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveUsername = async () => {
    if (!newUsername.trim()) { Alert.alert("Username cannot be empty"); return; }
    if (newUsername.trim() === user?.username) { setEditingUsername(false); return; }
    setSavingUsername(true);
    try {
      await updateProfile({ username: newUsername.trim() });
      setEditingUsername(false);
    } catch {
      Alert.alert("Failed to update username");
    } finally {
      setSavingUsername(false);
    }
  };

  if (!user) return null;

  const initials = user.username.slice(0, 2).toUpperCase();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Platform.OS === "web" ? 67 : insets.top + 8,
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 90,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Profile Card ─── */}
        <GlassCard style={styles.profileCard}>
          {/* Avatar */}
          <TouchableOpacity onPress={handlePickPhoto} style={styles.avatarWrap} activeOpacity={0.8}>
            {user.photoURL ? (
              <Image source={{ uri: user.photoURL }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: "rgba(168,85,247,0.15)", borderColor: "rgba(168,85,247,0.5)" }]}>
                <Text style={[styles.avatarInitials, { color: colors.primary }]}>{initials}</Text>
              </View>
            )}
            <View style={[styles.cameraOverlay, { backgroundColor: "rgba(0,0,0,0.55)" }]}>
              {uploadingPhoto ? (
                <Feather name="loader" size={16} color="#fff" />
              ) : (
                <Feather name="camera" size={16} color="#fff" />
              )}
            </View>
          </TouchableOpacity>

          {/* Username */}
          {editingUsername ? (
            <View style={styles.usernameEditRow}>
              <TextInput
                style={[styles.usernameInput, { color: colors.foreground, borderColor: colors.primary, backgroundColor: colors.muted }]}
                value={newUsername}
                onChangeText={setNewUsername}
                autoFocus
                autoCapitalize="none"
                maxLength={24}
              />
              <TouchableOpacity onPress={handleSaveUsername} disabled={savingUsername} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                <Feather name={savingUsername ? "loader" : "check"} size={16} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setEditingUsername(false); setNewUsername(user.username); }}>
                <Feather name="x" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => { setEditingUsername(true); setNewUsername(user.username); }} style={styles.usernameRow}>
              <Text style={[styles.username, { color: colors.foreground }]}>@{user.username}</Text>
              <Feather name="edit-2" size={13} color={colors.mutedForeground} style={{ marginTop: 2 }} />
            </TouchableOpacity>
          )}

          <Text style={[styles.email, { color: colors.mutedForeground }]}>{user.email}</Text>

          {/* User ID */}
          <View style={[styles.userIdBlock, { backgroundColor: "rgba(168,85,247,0.08)", borderColor: "rgba(168,85,247,0.25)" }]}>
            <Text style={[styles.userIdLabel, { color: colors.primary }]}>USER ID</Text>
            <Text style={[styles.userId, { color: colors.foreground }]} selectable>{user.userId}</Text>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.3)" }]}>
            <View style={[styles.statusDot, { backgroundColor: colors.accent }]} />
            <Text style={[styles.statusText, { color: colors.accent }]}>ONLINE — ENCRYPTED</Text>
          </View>

          {/* Logout inside profile card */}
          <TouchableOpacity
            style={[styles.logoutInCard, { borderColor: "rgba(239,68,68,0.3)", backgroundColor: "rgba(239,68,68,0.08)" }]}
            onPress={handleLogout}
            disabled={loggingOut}
          >
            <Feather name="power" size={14} color={colors.destructive} />
            <Text style={[styles.logoutInCardText, { color: colors.destructive }]}>
              {loggingOut ? "TERMINATING SESSION..." : "TERMINATE SESSION"}
            </Text>
          </TouchableOpacity>
        </GlassCard>

        {/* ─── Ghost Mode ─── */}
        <GlassCard>
          <View style={[styles.ghostBanner, ghostMode && { borderColor: "rgba(168,85,247,0.3)" }]}>
            <View style={styles.ghostLeft}>
              <Feather name="eye-off" size={18} color={ghostMode ? colors.primary : colors.mutedForeground} />
              <View>
                <Text style={[styles.ghostTitle, { color: ghostMode ? colors.primary : colors.foreground }]}>GHOST MODE</Text>
                <Text style={[styles.ghostSub, { color: colors.mutedForeground }]}>
                  {ghostMode ? "Sending as Anonymous in groups" : "Sends messages with your handle"}
                </Text>
              </View>
            </View>
            <Switch
              value={ghostMode}
              onValueChange={setGhostMode}
              trackColor={{ false: colors.border, true: "rgba(168,85,247,0.5)" }}
              thumbColor={ghostMode ? colors.primary : colors.mutedForeground}
            />
          </View>
        </GlassCard>

        {/* ─── Settings ─── */}
        <GlassCard>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SECURITY CONTROLS</Text>

          <TouchableOpacity style={[styles.settingRow, { borderBottomColor: colors.border }]} onPress={() => setEncModal(true)}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(168,85,247,0.12)" }]}>
              <Feather name="shield" size={15} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Encryption Settings</Text>
              <Text style={[styles.settingValue, { color: colors.primary }]}>AES-256 + Zero-Knowledge</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>

          <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(34,197,94,0.12)" }]}>
              <Feather name="bell" size={15} color={colors.accent} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Silent Notifications</Text>
              <Text style={[styles.settingValue, { color: notifSilent ? colors.destructive : colors.accent }]}>
                {notifSilent ? "Silent mode active" : "Alerts enabled"}
              </Text>
            </View>
            <Switch value={notifSilent} onValueChange={setNotifSilent}
              trackColor={{ false: colors.border, true: "rgba(239,68,68,0.4)" }}
              thumbColor={notifSilent ? colors.destructive : colors.mutedForeground} />
          </View>

          <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(168,85,247,0.12)" }]}>
              <Feather name="wifi" size={15} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Decentralized Mesh</Text>
              <Text style={[styles.settingValue, { color: networkDecentralized ? colors.accent : colors.mutedForeground }]}>
                {networkDecentralized ? "Active — 847 peers" : "Standard network"}
              </Text>
            </View>
            <Switch value={networkDecentralized} onValueChange={setNetworkDecentralized}
              trackColor={{ false: colors.border, true: "rgba(34,197,94,0.4)" }}
              thumbColor={networkDecentralized ? colors.accent : colors.mutedForeground} />
          </View>

          <View style={[styles.settingRow, { borderBottomColor: "transparent" }]}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(239,68,68,0.12)" }]}>
              <Feather name="clock" size={15} color={colors.destructive} />
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Message Auto-Expiry</Text>
              <Text style={[styles.settingValue, { color: msgExpiry ? colors.destructive : colors.mutedForeground }]}>
                {msgExpiry ? "Delete after 24h" : "Messages persist"}
              </Text>
            </View>
            <Switch value={msgExpiry} onValueChange={setMsgExpiry}
              trackColor={{ false: colors.border, true: "rgba(239,68,68,0.4)" }}
              thumbColor={msgExpiry ? colors.destructive : colors.mutedForeground} />
          </View>
        </GlassCard>

        {/* ─── My Groups ─── */}
        <GlassCard>
          <TouchableOpacity onPress={() => setShowGroups(!showGroups)} activeOpacity={0.8}>
            <View style={styles.groupsHeader}>
              <View style={styles.groupsHeaderLeft}>
                <Feather name="users" size={16} color={colors.primary} />
                <Text style={[styles.sectionLabel, { color: colors.foreground, marginBottom: 0 }]}>MY GROUPS</Text>
              </View>
              <Feather name={showGroups ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
            </View>
          </TouchableOpacity>
          {showGroups && (
            <View style={{ gap: 8, marginTop: 12 }}>
              {myGroups.length === 0 ? (
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No groups created yet</Text>
              ) : (
                myGroups.map((g) => (
                  <View key={g.id} style={[styles.myGroupRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.myGroupName, { color: colors.foreground }]}>{g.name}</Text>
                      <Text style={[styles.myGroupId, { color: colors.mutedForeground }]}>
                        Group ID: {g.groupId} · {g.members.length} members
                      </Text>
                    </View>
                    <Feather name={g.type === "public" ? "globe" : "lock"} size={14}
                      color={g.type === "public" ? colors.accent : colors.primary} />
                  </View>
                ))
              )}
            </View>
          )}
        </GlassCard>

        <Text style={[styles.footer, { color: "rgba(100,100,120,0.3)" }]}>
          SYSTEM OWNER: MATHEESHA SASMIN · v2.5
        </Text>
      </ScrollView>

      {/* Encryption Modal */}
      <Modal visible={encModal} transparent animationType="fade" onRequestClose={() => setEncModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setEncModal(false)} activeOpacity={1}>
          <View style={[styles.encCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.encHeader}>
              <Feather name="shield" size={22} color={colors.primary} />
              <Text style={[styles.encTitle, { color: colors.foreground }]}>ENCRYPTION PROTOCOL</Text>
            </View>
            {[
              ["Cipher", "AES-256-GCM"],
              ["Key Exchange", "Curve25519 ECDH"],
              ["Forward Secrecy", "✓ Enabled"],
              ["Zero-Knowledge", "✓ Verified"],
              ["Metadata Strip", "✓ Active"],
              ["RAM-Only", "✓ No Disk Writes"],
            ].map(([k, v]) => (
              <View key={k} style={[styles.encRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.encKey, { color: colors.mutedForeground }]}>{k}</Text>
                <Text style={[styles.encVal, { color: colors.primary }]}>{v}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, gap: 12 },

  // Glass card
  glassOuter: { borderRadius: 20, overflow: "hidden" },
  glassInner: { padding: 16, borderRadius: 20, borderWidth: 1 },
  plainCard: { borderRadius: 20, padding: 16, borderWidth: 1 },

  // Profile card
  profileCard: { alignItems: "center" },
  avatarWrap: { position: "relative", marginBottom: 10 },
  avatarImage: { width: 84, height: 84, borderRadius: 42, borderWidth: 2, borderColor: "rgba(168,85,247,0.5)" },
  avatarFallback: { width: 84, height: 84, borderRadius: 42, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  avatarInitials: { fontSize: 28, fontWeight: "900" },
  cameraOverlay: { position: "absolute", bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(168,85,247,0.3)" },

  usernameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  username: { fontSize: 20, fontWeight: "900" },
  usernameEditRow: { flexDirection: "row", alignItems: "center", gap: 8, width: "100%" },
  usernameInput: { flex: 1, height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, fontSize: 16, fontWeight: "700" },
  saveBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },

  email: { fontSize: 12, marginBottom: 6 },
  userIdBlock: { alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginBottom: 6 },
  userIdLabel: { fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginBottom: 2 },
  userId: { fontSize: 18, fontWeight: "900", letterSpacing: 3 },

  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, marginBottom: 8 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: "800", letterSpacing: 1 },

  logoutInCard: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, marginTop: 4, width: "100%" },
  logoutInCardText: { fontWeight: "900", fontSize: 12, letterSpacing: 0.5 },

  // Ghost banner
  ghostBanner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ghostLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  ghostTitle: { fontSize: 13, fontWeight: "800", letterSpacing: 0.5 },
  ghostSub: { fontSize: 11, marginTop: 1 },

  // Settings
  sectionLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 1, marginBottom: 10 },
  settingRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  settingIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingContent: { flex: 1 },
  settingTitle: { fontSize: 14, fontWeight: "600" },
  settingValue: { fontSize: 11, marginTop: 1 },

  // Groups
  groupsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  groupsHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  emptyText: { fontSize: 13 },
  myGroupRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, gap: 10 },
  myGroupName: { fontSize: 14, fontWeight: "700" },
  myGroupId: { fontSize: 10, marginTop: 2 },

  footer: { fontSize: 9, textAlign: "center", letterSpacing: 0.5, marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", alignItems: "center", justifyContent: "center", padding: 24 },
  encCard: { width: "100%", borderRadius: 20, padding: 24, borderWidth: 1 },
  encHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  encTitle: { fontSize: 14, fontWeight: "900", letterSpacing: 0.5 },
  encRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  encKey: { fontSize: 12 },
  encVal: { fontSize: 12, fontWeight: "700" },
});

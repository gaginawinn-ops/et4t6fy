import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { MatrixLog } from "@/components/MatrixLog";
import { useColors } from "@/hooks/useColors";

export default function HomeScreen() {
  const { user } = useAuth();
  const { chats, groups, publicGroups } = useChat();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const totalUnread =
    chats.reduce((a, c) => a + c.unreadCount, 0) +
    groups.reduce((a, g) => a + g.unreadCount, 0) +
    publicGroups.reduce((a, g) => a + g.unreadCount, 0);

  const myChannels = publicGroups.filter((g) => g.members.includes(user?.uid ?? ""));

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: Platform.OS === "web" ? 67 : insets.top + 8,
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandSection}>
          <View style={styles.brandRow}>
            <Text style={[styles.appName, { color: colors.primary }]}>SHADOWCHAT</Text>
            <View style={[styles.vBadge, { backgroundColor: "rgba(168,85,247,0.12)", borderColor: "rgba(168,85,247,0.3)" }]}>
              <Text style={[styles.vBadgeText, { color: colors.primary }]}>v2.5</Text>
            </View>
          </View>
          <Text style={[styles.subline, { color: colors.mutedForeground }]}>
            INSTANT REALTIME DECENTRALIZED SYNC
          </Text>
          {user && (
            <View style={styles.welcomeRow}>
              <View style={[styles.onlineDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.welcomeText, { color: colors.accent }]}>
                @{user.username} — ONLINE
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.invisibleBanner, { backgroundColor: "rgba(168,85,247,0.08)", borderColor: "rgba(168,85,247,0.25)" }]}>
          <Feather name="eye-off" size={14} color={colors.primary} />
          <Text style={[styles.invisibleText, { color: colors.primary }]}>
            You are entirely invisible here.
          </Text>
        </View>

        <View style={styles.statsRow}>
          {[
            { icon: "message-circle" as const, value: chats.length.toString(), label: "ACTIVE CHATS", color: colors.primary },
            { icon: "bell" as const, value: totalUnread.toString(), label: "UNREAD", color: totalUnread > 0 ? colors.destructive : colors.accent },
            { icon: "users" as const, value: (groups.length + myChannels.length).toString(), label: "CHANNELS", color: colors.accent },
          ].map((stat) => (
            <View key={stat.label} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name={stat.icon} size={16} color={stat.color} />
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.greenDot, { backgroundColor: colors.accent }]} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>QUANTUM CORE SYSTEM</Text>
          </View>
          <View style={styles.statusGrid}>
            {[
              { label: "LOG PROTECTION", value: "0% Retained", color: colors.accent },
              { label: "ENCRYPTION", value: "AES-256-GCM", color: colors.primary },
              { label: "LATENCY", value: "0.00ms", color: "#818cf8" },
            ].map((item) => (
              <View key={item.label} style={[styles.statusItem, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.statusLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
                <Text style={[styles.statusValue, { color: item.color }]}>{item.value}</Text>
              </View>
            ))}
          </View>
        </View>

        <MatrixLog />

        {chats.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 10 }]}>
              RECENT ACTIVITY
            </Text>
            {chats.slice(0, 3).map((chat) => (
              <TouchableOpacity
                key={chat.id}
                onPress={() => router.push({ pathname: "/chat/[id]", params: { id: chat.id, name: chat.contactName } })}
                style={[styles.activityRow, { borderBottomColor: colors.border }]}
                activeOpacity={0.7}
              >
                <View style={[styles.activityAvatar, { backgroundColor: colors.secondary }]}>
                  <Text style={[styles.activityAvatarText, { color: colors.primary }]}>
                    {chat.contactName.slice(0, 2).toUpperCase()}
                  </Text>
                  <View
                    style={[
                      styles.activityDot,
                      {
                        backgroundColor: chat.contactStatus === "online" ? colors.accent : colors.mutedForeground,
                        borderColor: colors.card,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.activityName, { color: colors.foreground }]}>{chat.contactName}</Text>
                  <Text style={[styles.activityMsg, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {chat.lastMessage}
                  </Text>
                </View>
                {chat.unreadCount > 0 && (
                  <View style={[styles.activityBadge, { backgroundColor: colors.accent }]}>
                    <Text style={styles.activityBadgeText}>{chat.unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={[styles.ownerTag, { color: "rgba(100,100,120,0.35)" }]}>
          Owner: matheesha sasmin
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, gap: 14 },
  brandSection: { paddingBottom: 4 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  appName: { fontSize: 32, fontWeight: "900", letterSpacing: -1 },
  vBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  vBadgeText: { fontSize: 10, fontWeight: "700" },
  subline: { fontSize: 10, fontWeight: "600", letterSpacing: 0.8, marginBottom: 8 },
  welcomeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  onlineDot: { width: 6, height: 6, borderRadius: 3 },
  welcomeText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  invisibleBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  invisibleText: { fontSize: 13, fontWeight: "700", letterSpacing: 0.3 },
  statsRow: { flexDirection: "row", gap: 8 },
  statCard: { flex: 1, borderRadius: 14, padding: 12, borderWidth: 1, alignItems: "center", gap: 4 },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: { fontSize: 8, fontWeight: "700", letterSpacing: 0.5, textAlign: "center" },
  section: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 12 },
  greenDot: { width: 6, height: 6, borderRadius: 3 },
  sectionTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8 },
  statusGrid: { flexDirection: "row", gap: 8 },
  statusItem: { flex: 1, borderRadius: 10, padding: 10, borderWidth: 1, alignItems: "center" },
  statusLabel: { fontSize: 8, fontWeight: "600", letterSpacing: 0.3, marginBottom: 4, textAlign: "center" },
  statusValue: { fontSize: 10, fontWeight: "800" },
  activityRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  activityAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", position: "relative" },
  activityAvatarText: { fontSize: 13, fontWeight: "700" },
  activityDot: { position: "absolute", bottom: 0, right: 0, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },
  activityName: { fontSize: 14, fontWeight: "600" },
  activityMsg: { fontSize: 12, marginTop: 1 },
  activityBadge: { minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  activityBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  ownerTag: { fontSize: 9, textAlign: "center", letterSpacing: 0.5, marginTop: 4 },
});

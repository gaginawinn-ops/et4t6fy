import React from "react";
import { FlatList, Platform, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChat } from "@/context/ChatContext";
import { useAuth } from "@/context/AuthContext";
import { GroupListItem } from "@/components/GroupListItem";
import { useColors } from "@/hooks/useColors";

export default function PublicHubsScreen() {
  const { publicGroups, joinGroup } = useChat();
  const { user } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: Platform.OS === "web" ? 67 : insets.top, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>PUBLIC HUBS</Text>
        <View style={[styles.headerBadge, { backgroundColor: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.3)" }]}>
          <Feather name="globe" size={10} color={colors.accent} />
          <Text style={[styles.headerBadgeText, { color: colors.accent }]}>OPEN NETWORK</Text>
        </View>
      </View>

      <View style={[styles.subHeader, { borderBottomColor: colors.border, backgroundColor: "rgba(34,197,94,0.04)" }]}>
        <Text style={[styles.subText, { color: colors.mutedForeground }]}>
          Decentralized public channels open to all operatives
        </Text>
      </View>

      <FlatList
        data={publicGroups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const isMember = item.members.includes(user?.uid ?? "");
          return (
            <GroupListItem
              group={item}
              isMember={isMember}
              onPress={() =>
                router.push({ pathname: "/group/[id]", params: { id: item.id, name: item.name } })
              }
              onJoin={() => joinGroup(item.id)}
              unreadCount={item.unreadCount}
            />
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="globe" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No public hubs</Text>
          </View>
        }
        contentContainerStyle={publicGroups.length === 0 ? { flex: 1 } : {}}
        style={{ flex: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  headerTitle: { fontSize: 24, fontWeight: "900", letterSpacing: -0.5 },
  headerBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1, marginBottom: 2 },
  headerBadgeText: { fontSize: 9, fontWeight: "700", letterSpacing: 0.8 },
  subHeader: { paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  subText: { fontSize: 12 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingBottom: 80 },
  emptyTitle: { fontSize: 18, fontWeight: "700", marginTop: 12 },
});

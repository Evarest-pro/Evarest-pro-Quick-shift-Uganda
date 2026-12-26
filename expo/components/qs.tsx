// QuickShift's shared pieces for the phone screens.
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ProgressRing } from "@/components/native/ProgressRing";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { avgRating } from "@/lib/quickshift";
import { signOut } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { type Rating, useWorkspace } from "@/lib/workspace";

/** Top and bottom padding for a tab screen's scroll content on each platform. */
export function useTabPadding() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return { paddingTop: space.stack, paddingBottom: space.group };
  return { paddingTop: insets.top + space.inset, paddingBottom: (Platform.OS === "web" ? clearance : 0) + space.group };
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] justify-center rounded-full px-4 active:opacity-80", selected ? "bg-primary" : "bg-muted")}
    >
      <Text className={cn("text-[15px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export function Tags({ items }: { items: readonly string[] }) {
  if (!items.length) return null;
  return (
    <View className="flex-row flex-wrap gap-inline">
      {items.map((s) => (
        <View key={s} className="rounded-full bg-muted px-2.5 py-1">
          <Text className="text-[13px] text-foreground">{s}</Text>
        </View>
      ))}
    </View>
  );
}

export function Avatar({ uri, name, size = 44 }: { uri: string | null; name: string; size?: number }) {
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={style} contentFit="cover" transition={200} accessibilityLabel={`${name}'s photo`} />;
  return (
    <View style={style} className="items-center justify-center bg-secondary" accessible={false}>
      <Text className="font-semibold text-primary" style={{ fontSize: size * 0.4 }}>{name.trim().charAt(0).toUpperCase() || "?"}</Text>
    </View>
  );
}

const STATUS_TEXT: Record<string, string> = { Invited: "Invited", Pending: "Applied", Shortlisted: "Shortlisted", Completed: "Completed" };

export function StatusPill({ status }: { status: string }) {
  const strong = status === "Shortlisted" || status === "Completed";
  return (
    <View className={cn("self-start rounded-full px-2.5 py-1", strong ? "bg-primary/15" : "bg-muted")}>
      <Text className={cn("text-[13px] font-semibold", strong ? "text-primary" : "text-muted-foreground")}>{STATUS_TEXT[status] ?? "Updated"}</Text>
    </View>
  );
}

export function Verified() {
  const c = useThemeColors();
  return (
    <View className="flex-row items-center gap-inline">
      <SymbolView {...symbolProps("checkmark")} size={13} tintColor={c.primary} />
      <Text className="text-[13px] font-semibold text-primary">Verified</Text>
    </View>
  );
}

export function Stars({ ratings, target, id }: { ratings: readonly Rating[]; target: "worker" | "business"; id: string | null }) {
  const c = useThemeColors();
  const r = id ? avgRating(ratings, target, id) : null;
  if (!r) return <Text variant="caption">No reviews yet</Text>;
  return (
    <View className="flex-row items-center gap-inline" accessible accessibilityLabel={`${r.avg} out of 5 from ${r.count} reviews`}>
      <SymbolView {...symbolProps("star.fill")} size={14} tintColor={c.primary} />
      <Text className="text-[14px] font-semibold text-foreground">{r.avg.toFixed(1)}</Text>
      <Text variant="caption">({r.count})</Text>
    </View>
  );
}

export function FitRing({ score, size = 52 }: { score: number; size?: number }) {
  return <ProgressRing progress={score / 100} size={size} label={`${score}%`} accessibilityLabel={`${score} percent fit`} />;
}

export function Reminders({ items }: { items: { id: string; text: string }[] }) {
  const c = useThemeColors();
  if (!items.length) return null;
  return (
    <Card className="gap-stack bg-secondary p-inset">
      <View className="flex-row items-center gap-stack">
        <SymbolView {...symbolProps("bell.fill")} size={16} tintColor={c.primary} />
        <Text className="flex-1 font-semibold text-foreground">Reminders</Text>
      </View>
      {items.map((r) => (
        <Text key={r.id} className="text-[15px] leading-[20px] text-foreground">{r.text}</Text>
      ))}
    </Card>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} className="gap-stack p-inset">
          <View className="h-5 w-2/3 rounded-full bg-muted" />
          <View className="h-4 w-1/2 rounded-full bg-muted" />
          <View className="h-4 w-1/3 rounded-full bg-muted" />
        </Card>
      ))}
    </View>
  );
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item p-margin">
      <Text className="text-center text-muted-foreground">{`We couldn't load ${what}. Check your connection and try again.`}</Text>
      <Button variant="tinted" onPress={onRetry}>Retry</Button>
    </View>
  );
}

/** Covers the app while the account loads, and when loading it fails. */
export function BootOverlay() {
  const { status, refresh } = useWorkspace();
  const insets = useSafeAreaInsets();
  if (status !== "booting" && status !== "failed") return null;
  return (
    <View
      className="absolute bottom-0 left-0 right-0 top-0 bg-background px-margin"
      style={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.group }}
    >
      <Text className="mb-group text-[34px] font-bold leading-[41px] text-primary">QuickShift</Text>
      {status === "booting" ? (
        <SkeletonRows />
      ) : (
        <View className="gap-item">
          <LoadFailed what="your QuickShift account" onRetry={() => void refresh()} />
          <Button variant="ghost" onPress={() => void signOut()}>Sign out</Button>
        </View>
      )}
    </View>
  );
}

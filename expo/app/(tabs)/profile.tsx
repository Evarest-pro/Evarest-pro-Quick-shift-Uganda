import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, View } from "react-native";

import { Avatar, Chip, Stars, useTabPadding, Verified } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useActions } from "@/lib/actions";
import { getAppLinks, updateProfile, uploadAvatar, verifyPhone } from "@/lib/api.gen";
import { photoPickerAvailable, pickProfilePhoto } from "@/lib/photo";
import { LOCATIONS, SKILLS } from "@/lib/quickshift";
import { signOut } from "@/lib/supabase-auth";
import { readable, space, useThemeColors } from "@/lib/theme-layout";
import { displayName, useWorkspace } from "@/lib/workspace";

function Label({ children }: { children: string }) {
  return <Text className="mt-stack text-[15px] font-semibold text-foreground">{children}</Text>;
}

export default function ProfileScreen() {
  const { data, role, blocked, patch } = useWorkspace();
  const pad = useTabPadding();
  const c = useThemeColors();
  const toast = useToast();
  const { unblock } = useActions();
  const me = data?.me;
  const business = role === "business";
  const [fullName, setFullName] = useState(me?.fullName ?? "");
  const [businessName, setBusinessName] = useState(me?.businessName ?? "");
  const [location, setLocation] = useState(me?.location ?? "");
  const [about, setAbout] = useState(me?.about ?? "");
  const [skills, setSkills] = useState<string[]>(me?.skills ?? []);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  if (!data || !me) return null;
  const reviews = data.ratings.filter((r) => r.targetId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const name = displayName(me, business);

  async function save() {
    if (!fullName.trim()) return toast.show({ message: "Enter your name first" });
    if (business && !businessName.trim()) return toast.show({ message: "Enter your business name first" });
    setBusy(true);
    try {
      const saved = await updateProfile({
        fullName: fullName.trim(), about: about.trim(),
        ...(location ? { location } : {}),
        ...(business ? { businessName: businessName.trim() } : { skills }),
      });
      patch((w) => ({ ...w, me: saved }));
      toast.show({ message: "Profile saved", symbol: "checkmark" });
    } catch {
      toast.show({ message: "Your profile didn't save. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function changePhoto() {
    setPhotoBusy(true);
    try {
      const photo = await pickProfilePhoto();
      if (!photo) return;
      const saved = await uploadAvatar(photo);
      patch((w) => ({ ...w, me: saved }));
      toast.show({ message: "Photo updated", symbol: "checkmark" });
    } catch {
      toast.show({ message: "Your photo didn't save. Try again." });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function verify() {
    setVerifying(true);
    try {
      // The check is simulated for now: a short wait stands in for the text message code.
      await new Promise<void>((resolve) => setTimeout(() => resolve(), 1500));
      const saved = await verifyPhone({});
      patch((w) => ({ ...w, me: saved }));
      toast.show({ message: "Phone verification complete", symbol: "checkmark" });
    } catch {
      toast.show({ message: "Verification didn't finish. Try again." });
    } finally {
      setVerifying(false);
    }
  }

  async function openPrivacy() {
    try {
      const { privacyUrl } = await getAppLinks();
      await Linking.openURL(privacyUrl);
    } catch {
      toast.show({ message: "The privacy page didn't open. Try again." });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={reviews}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ ...pad, paddingHorizontal: space.margin, gap: space.item }}
        ListHeaderComponent={
          <View style={readable} className="gap-stack">
            <View className="mb-stack flex-row items-center gap-inset">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={me.avatarUrl ? "Change photo" : "Add photo"}
                accessibilityState={{ disabled: !photoPickerAvailable || photoBusy }}
                disabled={!photoPickerAvailable || photoBusy}
                onPress={() => void changePhoto()}
                className={photoBusy ? "items-center gap-inline opacity-60" : "items-center gap-inline active:opacity-70"}
              >
                <Avatar uri={me.avatarUrl} name={name} size={72} />
                <Text className={photoPickerAvailable ? "text-[13px] font-semibold text-primary" : "text-[13px] text-muted-foreground"}>
                  {!photoPickerAvailable ? "Update the app to add a photo" : photoBusy ? "Saving…" : me.avatarUrl ? "Change photo" : "Add photo"}
                </Text>
              </Pressable>
              <View className="flex-1 gap-inline">
                <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">{name}</Text>
                <Text variant="caption">{business ? "Business account" : "Worker account"}</Text>
                <View className="flex-row flex-wrap items-center gap-item">
                  {me.verified ? <Verified /> : null}
                  <Stars ratings={data.ratings} target={business ? "business" : "worker"} id={me.id} />
                </View>
              </View>
            </View>
            {business ? (
              <>
                <Label>Business name</Label>
                <Input accessibilityLabel="Business name" value={businessName} onChangeText={setBusinessName} maxLength={120} />
              </>
            ) : null}
            <Label>{business ? "Contact name" : "Your name"}</Label>
            <Input accessibilityLabel="Name" value={fullName} onChangeText={setFullName} maxLength={120} autoComplete="name" />
            <Label>Area</Label>
            <View className="flex-row flex-wrap gap-stack">
              {LOCATIONS.map((l) => <Chip key={l} label={l} selected={location === l} onPress={() => setLocation(l)} />)}
            </View>
            {business ? null : (
              <>
                <Label>Skills</Label>
                <View className="flex-row flex-wrap gap-stack">
                  {SKILLS.map((s) => (
                    <Chip key={s} label={s} selected={skills.includes(s)} onPress={() => setSkills((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))} />
                  ))}
                </View>
              </>
            )}
            <Label>About</Label>
            <Input
              accessibilityLabel="About"
              placeholder={business ? "What your business does" : "A few words about your experience"}
              value={about}
              onChangeText={setAbout}
              multiline
              maxLength={500}
              className="min-h-[96px]"
              style={{ textAlignVertical: "top" }}
            />
            <Button disabled={busy} onPress={() => void save()} className={busy ? "mt-item opacity-60" : "mt-item"}>Save profile</Button>
            {business || me.verified ? null : (
              <Card className="mt-group gap-stack p-inset">
                <Text className="text-[17px] font-semibold text-foreground">Verify your phone number</Text>
                <Text className="text-[15px] leading-[20px] text-muted-foreground">Businesses see a Verified badge next to your name. No text message is sent.</Text>
                <Button variant="tinted" disabled={verifying} onPress={() => void verify()} className={verifying ? "opacity-60" : undefined}>
                  {verifying ? "Sending code…" : "Verify phone number"}
                </Button>
              </Card>
            )}
            <Text variant="subtitle" className="mt-group">Reviews</Text>
            {reviews.length === 0 ? <Text className="text-muted-foreground">Reviews appear here after your first completed shift.</Text> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Card style={readable} className="gap-inline p-inset">
            <Text className="font-semibold text-foreground" accessibilityLabel={`${item.stars} out of 5 stars`}>{"★".repeat(item.stars)}{"☆".repeat(Math.max(0, 5 - item.stars))}</Text>
            {item.text ? <Text className="text-[15px] leading-[20px] text-foreground">{item.text}</Text> : null}
          </Card>
        )}
        ListFooterComponent={
          <View style={readable} className="mt-group gap-stack">
            {blocked.length ? <Text variant="subtitle">Blocked people</Text> : null}
            {blocked.map((p) => (
              <View key={p.id} className="flex-row items-center gap-item">
                <Text className="flex-1 text-foreground">{displayName(p, !business)}</Text>
                <Button variant="tinted" onPress={() => void unblock(p.id)}>Unblock</Button>
              </View>
            ))}
            <Button variant="ghost" className="mt-item" onPress={() => void signOut()}>Sign out</Button>
            <Button variant="ghost" onPress={() => void openPrivacy()}>Privacy</Button>
            <Button variant="ghost" onPress={() => router.push("/delete-account")}>Delete account</Button>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
}

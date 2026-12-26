import { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/google-button";
import { SegmentedControl } from "@/components/native/SegmentedControl";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable } from "@/integrations/lovable";
import { getAppLinks } from "@/lib/api.gen";
import { getAccessToken, signIn, signUp } from "@/lib/supabase-auth";
import { readable, space, useThemeColors } from "@/lib/theme-layout";

type Mode = "in" | "up";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const [mode, setMode] = useState<Mode>("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");

  async function submit() {
    const address = email.trim();
    setNotice("");
    if (!/^\S+@\S+\.\S+$/.test(address)) return setProblem("Enter your email address.");
    if (password.length < 6) return setProblem("Your password needs at least 6 characters.");
    setProblem("");
    setBusy(true);
    try {
      if (mode === "in") await signIn(address, password);
      else {
        await signUp(address, password);
        if (!(await getAccessToken())) {
          setMode("in");
          setNotice("Check your email for a confirmation link, then sign in here.");
        }
      }
    } catch {
      setProblem(mode === "in" ? "That email and password don't match an account, or the email isn't confirmed yet." : "We couldn't create that account. If you already have one, sign in instead.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setProblem("");
    setBusy(true);
    const { error } = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (error && !/cancel/i.test(error.message)) setProblem("Google sign-in didn't finish. Try again.");
  }

  async function forgot() {
    try {
      const { resetPasswordUrl } = await getAppLinks();
      await Linking.openURL(resetPasswordUrl);
    } catch {
      setProblem("We couldn't open the password reset page. Try again.");
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + space.pause, paddingBottom: insets.bottom + space.group, paddingHorizontal: space.margin, flexGrow: 1 }}
      >
        <View style={readable} className="gap-group">
          <View>
            <Text accessibilityRole="header" className="text-[44px] font-bold leading-[52px] text-primary" style={{ letterSpacing: -1 }}>QuickShift</Text>
            <Text className="mt-inline text-[20px] font-semibold leading-[26px] text-foreground">The shift that fits you, first.</Text>
            <Text className="mt-stack text-muted-foreground">Short-term work and staff across Mbarara.</Text>
          </View>

          <View className="gap-item">
            <SegmentedControl<Mode>
              options={[{ label: "Sign in", value: "in" }, { label: "Create account", value: "up" }]}
              value={mode}
              onChange={(m) => { setMode(m); setProblem(""); }}
            />
            <Input
              accessibilityLabel="Email"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <Input
              accessibilityLabel="Password"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              textContentType={mode === "in" ? "password" : "newPassword"}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
            />
            {problem ? <Text accessibilityRole="alert" className="text-[15px]" style={{ color: c.destructive }}>{problem}</Text> : null}
            {notice ? <Text className="text-[15px] text-primary">{notice}</Text> : null}
            <Button disabled={busy} onPress={() => void submit()} className={busy ? "opacity-60" : ""}>
              {mode === "in" ? "Sign in" : "Create account"}
            </Button>
            {mode === "in" ? <Button variant="ghost" onPress={() => void forgot()}>Forgot password?</Button> : null}
          </View>

          <View className="gap-item">
            <View className="flex-row items-center gap-item">
              <View className="h-hairline flex-1 bg-border" />
              <Text variant="caption">or</Text>
              <View className="h-hairline flex-1 bg-border" />
            </View>
            <GoogleButton disabled={busy} onPress={() => void google()} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

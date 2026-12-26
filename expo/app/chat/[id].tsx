import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions } from "@/components/native/HeaderActions";
import { LoadFailed, SkeletonRows } from "@/components/qs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useActions } from "@/lib/actions";
import { listMessages, type ListMessagesOutput, sendMessage } from "@/lib/api.gen";
import { readable, space, useThemeColors } from "@/lib/theme-layout";
import { cn } from "@/lib/utils";
import { displayName, useWorkspace } from "@/lib/workspace";

type Message = ListMessagesOutput["messages"][number];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, role } = useWorkspace();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const toast = useToast();
  const { block } = useActions();
  const list = useRef<FlatList<Message>>(null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");

  const app = data?.applications.find((a) => a.id === id);
  const job = data?.jobs.find((j) => j.id === app?.jobId);
  const otherId = role === "business" ? app?.workerId : app?.businessId;
  const other = data?.people.find((p) => p.id === otherId);
  const name = role === "business" ? displayName(other) : job?.businessName ?? displayName(other, true);

  const load = useCallback(async () => {
    try {
      const { messages: next } = await listMessages({ id });
      // Messages still on their way out stay at the end until the server returns them.
      setMessages((now) => [...next, ...(now ?? []).filter((m) => m.id.startsWith("temp-"))]);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  async function send() {
    const body = text.trim();
    if (!body || !data) return;
    const temp: Message = { id: `temp-${Date.now()}`, senderId: data.me.id, body, createdAt: new Date().toISOString() };
    setText("");
    setMessages((now) => [...(now ?? []), temp]);
    try {
      const real = await sendMessage({ id, body });
      setMessages((now) => (now ?? []).map((m) => (m.id === temp.id ? real : m)).filter((m, i, all) => all.findIndex((x) => x.id === m.id) === i));
    } catch {
      setMessages((now) => (now ?? []).filter((m) => m.id !== temp.id));
      setText(body);
      toast.show({ message: "Your message didn't send. Try again." });
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 44 : 0}
    >
      <Stack.Screen options={{ title: name }} />
      {otherId ? (
        <HeaderActions
          actions={[{
            icon: "ellipsis.circle", label: "More",
            menu: [
              { label: `Report ${name}`, icon: "flag", onPress: () => router.push({ pathname: "/report/[id]", params: { id: otherId, applicationId: id } }) },
              { label: `Block ${name}`, destructive: true, onPress: () => { void block(otherId); router.back(); } },
            ],
          }]}
        />
      ) : null}
      {messages === null ? (
        <View className="flex-1 p-margin">{failed ? <LoadFailed what="these messages" onRetry={() => void load()} /> : <SkeletonRows count={3} />}</View>
      ) : (
        <FlatList
          ref={list}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          data={messages}
          keyExtractor={(m) => m.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: space.margin, gap: space.stack, flexGrow: 1 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center gap-stack">
              <Text variant="subtitle" className="text-center">No messages yet</Text>
              <Text className="text-center text-muted-foreground">{`Write to ${name} below to arrange ${job ? `"${job.title}"` : "the shift"}.`}</Text>
            </View>
          }
          renderItem={({ item }) => {
            const mine = item.senderId === data?.me.id;
            return (
              <View style={readable}>
                <View className={cn("max-w-[82%] rounded-card px-4 py-2.5", mine ? "self-end bg-primary" : "self-start bg-card")}>
                  <Text className={cn("leading-[22px]", mine ? "text-primary-foreground" : "text-foreground")}>{item.body}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
      <View className="border-t-hairline border-border bg-background px-margin pt-stack" style={{ paddingBottom: insets.bottom + space.stack }}>
        <View style={readable} className="flex-row items-end gap-stack">
          <Input accessibilityLabel="Message" placeholder="Message" value={text} onChangeText={setText} multiline maxLength={1000} className="max-h-[120px] flex-1" />
          <Button disabled={!text.trim()} onPress={() => void send()} className={text.trim() ? "" : "opacity-50"}>Send</Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

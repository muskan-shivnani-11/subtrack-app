import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0F0F14' },
        headerTintColor: '#F0EFF8',
        contentStyle: { backgroundColor: '#0F0F14' },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Subtrack" }} />
      <Stack.Screen name="add" options={{ title: "Add Subscription", presentation: 'modal' }} />
      <Stack.Screen name="[id]" options={{ title: "Details" }} />
      <Stack.Screen name="settings" options={{ title: "Settings" }} />
    </Stack>
  );
}

import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}>
      <Stack.Screen name="create-account" />
      <Stack.Screen name="forgot-password" options={{ headerShown: true, title: 'Forgot Password' }} />
      <Stack.Screen name="reset-password" options={{ headerShown: true, title: 'Reset Password' }} />
    </Stack>
  );
}

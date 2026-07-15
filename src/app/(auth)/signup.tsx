import { Link } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { KeyboardAvoidingView } from '@/components/keyboard-avoiding-view';
import { SafeAreaView } from '@/components/safe-area-view';

import { useSession } from '@/auth/session-provider';
import { Button, ButtonText } from '@/ui/components/button';
import { FormControl, FormControlLabel, FormControlLabelText } from '@/ui/components/form-control';
import { Heading } from '@/ui/components/heading';
import { Input, InputField } from '@/ui/components/input';
import { Text } from '@/ui/components/text';
import { VStack } from '@/ui/components/vstack';

export default function SignUpScreen() {
  const { signUp } = useSession();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    const result = await signUp({ username, email, password, confirmPassword });
    setIsSubmitting(false);
    if (!result.success) {
      setError(result.message ?? 'Something went wrong. Please try again.');
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View pointerEvents="none" className="absolute -top-16 -right-20 h-64 w-64 rounded-full bg-amber-200/40" />
      <View pointerEvents="none" className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-sky-100/50" />

      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow justify-center px-6 py-10"
        >
          <VStack space="xs" className="mb-8 items-center">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-amber-600 shadow-sm shadow-amber-600/25">
              <Text className="text-2xl font-bold text-white">T</Text>
            </View>
            <Text className="mt-3 text-2xl font-semibold text-slate-900">
              Tinda<Text className="text-2xl font-semibold text-amber-600">ventory</Text>
            </Text>
          </VStack>

          <VStack space="xs" className="mb-6 items-center">
            <Heading size="2xl" className="text-slate-900">
              Create your account
            </Heading>
            <Text className="text-center text-slate-600">
              Set up your store&apos;s inventory in a few taps.
            </Text>
          </VStack>

          <VStack space="lg" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <FormControl>
              <FormControlLabel>
                <FormControlLabelText className="text-slate-700">Username</FormControlLabelText>
              </FormControlLabel>
              <Input className="min-h-12 rounded-xl border-slate-200 bg-slate-50 data-[focus=true]:border-amber-500">
                <InputField
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="words"
                  placeholder="Jane Dela Cruz"
                  placeholderTextColor="#94a3b8"
                  className="text-slate-900"
                />
              </Input>
            </FormControl>

            <FormControl>
              <FormControlLabel>
                <FormControlLabelText className="text-slate-700">Email</FormControlLabelText>
              </FormControlLabel>
              <Input className="min-h-12 rounded-xl border-slate-200 bg-slate-50 data-[focus=true]:border-amber-500">
                <InputField
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  placeholder="you@example.com"
                  placeholderTextColor="#94a3b8"
                  className="text-slate-900"
                />
              </Input>
            </FormControl>

            <FormControl>
              <FormControlLabel>
                <FormControlLabelText className="text-slate-700">Password</FormControlLabelText>
              </FormControlLabel>
              <Input className="min-h-12 rounded-xl border-slate-200 bg-slate-50 data-[focus=true]:border-amber-500">
                <InputField
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  placeholder="At least 8 characters"
                  placeholderTextColor="#94a3b8"
                  className="text-slate-900"
                />
              </Input>
            </FormControl>

            <FormControl>
              <FormControlLabel>
                <FormControlLabelText className="text-slate-700">Confirm password</FormControlLabelText>
              </FormControlLabel>
              <Input className="min-h-12 rounded-xl border-slate-200 bg-slate-50 data-[focus=true]:border-amber-500">
                <InputField
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  placeholder="********"
                  placeholderTextColor="#94a3b8"
                  className="text-slate-900"
                />
              </Input>
            </FormControl>

            {error ? (
              <View className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                <Text className="text-sm text-rose-600">{error}</Text>
              </View>
            ) : null}

            <Button
              onPress={handleSubmit}
              disabled={isSubmitting}
              className={
                isSubmitting
                  ? 'min-h-12 rounded-xl bg-amber-400 opacity-100 shadow-sm shadow-amber-400/25'
                  : 'min-h-12 rounded-xl bg-amber-600 shadow-sm shadow-amber-600/25 data-[hover=true]:bg-amber-700 data-[active=true]:bg-amber-700'
              }
            >
              <ButtonText className="font-semibold">
                {isSubmitting ? 'Signing up...' : 'Sign up'}
              </ButtonText>
            </Button>
          </VStack>

          <View className="mt-6 flex-row justify-center">
            <Text className="text-slate-600">Already have an account? </Text>
            <Link href="/login">
              <Text className="font-semibold text-amber-600">Log in</Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

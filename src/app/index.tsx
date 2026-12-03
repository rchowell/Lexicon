import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { lookupWord } from '@/lib/dictionary';

const MAX_WORD_LENGTH = 15;
const CLEAR_BUTTON_SIZE = 44;

type Result = {
  status: 'valid' | 'invalid' | 'error';
  definition?: string;
};

const VERDICTS = {
  valid: { label: 'VALID', color: 'valid' },
  invalid: { label: 'INVALID', color: 'invalid' },
  error: { label: "Couldn't check that word", color: 'textSecondary' },
} as const;

export default function HomeScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const [word, setWord] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  // Lookups are async, so a result is dropped if the word changed while it was pending.
  const latestWord = useRef('');
  const inputRef = useRef<TextInputInstance>(null);
  const verdict = result && VERDICTS[result.status];

  const changeWord = (text: string) => {
    const next = text.replace(/[^a-z]/gi, '').toUpperCase();
    latestWord.current = next;
    setWord(next);
    setResult(null);
  };

  const clearWord = () => {
    changeWord('');
    inputRef.current?.focus();
  };

  const checkWord = async () => {
    if (!word) return;
    const next = await lookupWord(db, word).then(
      (entry): Result =>
        entry ? { status: 'valid', definition: entry.definition } : { status: 'invalid' },
      (): Result => ({ status: 'error' })
    );
    if (latestWord.current === word) setResult(next);
  };

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}>
          <View style={[styles.inputRow, { borderColor: theme.textSecondary }]}>
            <TextInput
              ref={inputRef}
              accessibilityLabel="Word"
              placeholder="WORD"
              placeholderTextColor={theme.textSecondary}
              value={word}
              onChangeText={changeWord}
              onSubmitEditing={checkWord}
              submitBehavior="submit"
              returnKeyType="go"
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect={false}
              spellCheck={false}
              maxLength={MAX_WORD_LENGTH}
              style={[styles.input, word.length > 10 && styles.longInput, { color: theme.text }]}
            />
            {word !== '' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear"
                onPress={clearWord}
                style={styles.clear}>
                <ThemedText themeColor="textSecondary" style={styles.clearLabel}>
                  ✕
                </ThemedText>
              </Pressable>
            )}
          </View>
          <View accessibilityLiveRegion="polite" style={styles.result}>
            {verdict && (
              <ThemedText type="subtitle" themeColor={verdict.color} style={styles.verdict}>
                {verdict.label}
              </ThemedText>
            )}
            {result?.definition && <ThemedText selectable>{result.definition}</ThemedText>}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
    gap: Spacing.five,
  },
  inputRow: {
    borderBottomWidth: 1,
    justifyContent: 'center',
  },
  input: {
    minHeight: 72,
    // Matches the clear button on both sides so the word stays centered.
    paddingHorizontal: CLEAR_BUTTON_SIZE,
    paddingVertical: Spacing.three,
    fontSize: 32,
    fontWeight: 600,
    textAlign: 'center',
  },
  // Fits a 15-letter word beside the clear button.
  longInput: {
    fontSize: 22,
  },
  clear: {
    position: 'absolute',
    right: 0,
    width: CLEAR_BUTTON_SIZE,
    height: CLEAR_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearLabel: {
    fontSize: 20,
  },
  result: {
    gap: Spacing.four,
  },
  verdict: {
    textAlign: 'center',
  },
});

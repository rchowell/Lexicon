import { SQLiteProvider } from 'expo-sqlite';
import type { PropsWithChildren } from 'react';

import { DICTIONARY_DB_NAME } from '@/lib/dictionary';

/** Opens the bundled dictionary. Read it with `useSQLiteContext()` and `lookupWord()`. */
export function DictionaryProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider
      databaseName={DICTIONARY_DB_NAME}
      assetSource={{ assetId: require('@/assets/data/words.db') }}>
      {children}
    </SQLiteProvider>
  );
}

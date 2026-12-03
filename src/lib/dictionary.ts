import type { SQLiteDatabase } from 'expo-sqlite';

// The bundled database is only imported when no file with this name exists on the device,
// so change the name whenever assets/data/words.db changes.
export const DICTIONARY_DB_NAME = 'words-nwl2023-v2.db';

export type DictionaryEntry = {
  word: string;
  /** Text ready to display: `WORD (pos)` and its meaning, with a blank line between senses. */
  definition: string;
};

/** Finds an exact word, ignoring case and surrounding whitespace. Null if it isn't valid. */
export function lookupWord(db: SQLiteDatabase, word: string): Promise<DictionaryEntry | null> {
  return db.getFirstAsync<DictionaryEntry>(
    'SELECT word, definition FROM words WHERE word = ?',
    word.trim().toUpperCase()
  );
}

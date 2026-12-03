import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { lookupWord } from '@/lib/dictionary';

// Runs the app's query against the real bundled database, using Node's SQLite.
describe('dictionary', () => {
  const file = new DatabaseSync(path.join(process.cwd(), 'assets/data/words.db'), {
    readOnly: true,
  });
  const db = {
    getFirstAsync: async (sql, param) => file.prepare(sql).get(param) ?? null,
  };
  const define = async (word) => (await lookupWord(db, word))?.definition;

  afterAll(() => file.close());

  it('contains every NWL2023 word', () => {
    expect(file.prepare('SELECT count(*) AS total FROM words').get()?.total).toBe(196601);
  });

  it('finds a word regardless of case and whitespace', async () => {
    const entry = await lookupWord(db, ' qi ');
    expect(entry?.word).toBe('QI');
    expect(entry?.definition).toContain('vital force');
  });

  it('returns null for an invalid word', async () => {
    expect(await lookupWord(db, 'QZX')).toBeNull();
  });

  it.each([
    ['AAHED', 'AAH (v)\nto exclaim in amazement, joy, or surprise'],
    ['RAN', 'RIN (v)\nto run or melt\n\nRUN (v)\nto move by rapid steps'],
    [
      'LEAVES',
      'LEAF (n)\na usually green, flattened organ of vascular plants\n\nLEAVE (v)\nto go away from',
    ],
    ['BETTER', 'GOOD (adj)\nhaving positive or desirable qualities\n\nBETTER (v)\nto improve'],
    ['SET', 'SET (v)\nto put in a particular position'],
    ['ACCOUNTANCIES', 'ACCOUNTANCY (n)'],
    ['BICEPS', 'BICEPS (n)\nan arm muscle'],
    ['DJINN', 'JINN (n)\na supernatural being in Muslim mythology'],
    ['PEPERONCINI', 'PEPERONCINO (n)\npeperoncini'],
  ])('gives %s a readable definition', async (word, definition) => {
    expect(await define(word)).toBe(definition);
  });

  it('leaves no source markup in any definition', () => {
    const rows = file
      .prepare("SELECT word FROM words WHERE definition = '' OR definition GLOB '*[][<>{}=*]*'")
      .all();
    expect(rows).toEqual([]);
  });
});

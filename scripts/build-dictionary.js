#!/usr/bin/env node

/**
 * Builds assets/data/words.db, which ships with the app, from data/words.tsv.
 * Each TSV line is WORD<TAB>DEFINITION. Run with `pnpm build:dictionary`.
 *
 * Source definitions are written as `meaning [pos FORMS] : DERIVED [pos] / next sense`, and about
 * half only point at another word (`<aah=v> [v]`). They are stored here as text ready to display.
 *
 * After changing the data, bump DICTIONARY_DB_NAME in src/lib/dictionary.ts so that
 * existing installs import the new file.
 */

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const root = process.cwd();
const source = path.join(root, 'data/words.tsv');
const target = path.join(root, 'assets/data/words.db');
const temp = `${target}.tmp`;

const rows = fs
  .readFileSync(source, 'utf8')
  .trimEnd()
  .split('\n')
  .map((line, index) => {
    const fields = line.split('\t');
    if (fields.length !== 2 || !/^[A-Z]{2,15}$/.test(fields[0]) || !fields[1]) {
      throw new Error(`Invalid entry at ${source}:${index + 1}`);
    }
    return fields;
  });

const definitions = new Map(rows);

const POINTER = /[<{]([^=<>{}]+)=([a-z]+)[>}]/;

/** Splits a source definition into senses, dropping inflected and derived forms. */
function parseSenses(word) {
  return definitions
    .get(word)
    .split(' / ')
    .map((sense) => {
      const match = sense.match(/^(.*?)\s*\[([a-z]+)[^\]]*\]/);
      if (!match) throw new Error(`No part of speech for ${word}: ${sense}`);
      return { text: match[1], pos: match[2] };
    });
}

function clean(text) {
  return text
    .replaceAll('{mdash}', '\u2014')
    .replace(new RegExp(POINTER, 'g'), '$1')
    .replaceAll('*', '')
    .trim();
}

/** Follows a sense that only points at another word until it reaches real text. */
function resolveSense(word, { text, pos }, path = []) {
  const pointer = text.match(new RegExp(`^${POINTER.source}$`));
  if (pointer) {
    const target = pointer[1].toUpperCase();
    const seen = [...path, `${word}=${pos}`];
    // Some entries point at each other (BICEP and BICEPS), so stop at the first repeat.
    if (seen.includes(`${target}=${pointer[2]}`))
      return [{ word, pos, meaning: pointer[1], circular: true }];

    const senses = parseSenses(target).filter((sense) => sense.pos === pointer[2]);
    if (!senses.length) throw new Error(`${word} points at missing ${pointer[0]}`);
    return senses.flatMap((sense) => resolveSense(target, sense, seen));
  }

  // `< ABLE, having sufficient power` carries the base word and its meaning inline.
  const inline = text.match(/^< ([A-Z]+), (.*)$/);
  if (inline) return [{ word: inline[1], pos, meaning: clean(inline[2]) }];

  return [{ word, pos, meaning: clean(text) }];
}

function describe(word) {
  const resolved = parseSenses(word).flatMap((sense) => resolveSense(word, sense));
  const hasMeaning = resolved.some((sense) => sense.meaning && !sense.circular);
  const senses = resolved
    // A circular pointer is only worth showing when there is nothing better.
    .filter((sense) => !(sense.circular && hasMeaning))
    // Long words often have no meaning in the source, only a part of speech.
    .map(({ word, pos, meaning }) => `${word} (${pos})${meaning && `\n${meaning}`}`);
  const definition = [...new Set(senses)].join('\n\n');
  if (!definition || /[<>{}[\]=*]/.test(definition)) {
    throw new Error(`Unreadable definition for ${word}: ${definition}`);
  }
  return definition;
}

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.rmSync(temp, { force: true });

const db = new DatabaseSync(temp);
db.exec(`
  CREATE TABLE words (
    word TEXT PRIMARY KEY NOT NULL,
    definition TEXT NOT NULL
  ) WITHOUT ROWID;
  BEGIN;
`);
const insert = db.prepare('INSERT INTO words (word, definition) VALUES (?, ?)');
for (const [word] of rows) insert.run(word, describe(word));
db.exec('COMMIT; VACUUM;');
db.close();

fs.renameSync(temp, target);
console.log(`Wrote ${rows.length} words to ${path.relative(root, target)}`);

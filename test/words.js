// The test of the words: efxWordPattern, written by hand (src/efxWordPattern.js), against the ANTLR
// lexer of each version (test/efx2/oracle/, test/efx1/oracle/). For each version, the pattern must
// match whole, and as each start of it is typed (a `$` alone is not yet a word):
//
// - every field id and node id of the SDK's fields.json, which the lexer reads as one field id or node
//   id, and a field id that has a part also without it;
// - every word of the lexer: those of the word lists of EFX-2 (src/efx2/generated/words.js), and the
//   fixed words of the lexer of EFX-1, the phrases of the lists word by word;
// - every name, id and variable that the lexer reads in the corpus, in its place, so that the pattern
//   stops where the token does, before what follows; and in EFX-2 every notice subtype after IN that
//   starts with a letter, where a range of them (`E3-E6`) is one word, as an expression reads it.
//
// Followed by a sign, or by a dash and more, an id or a word of the lexer must be matched as the lexer
// reads it there, in an expression: up to the sign, or with the dash where the lexer goes on with it,
// as `x-1` is a name of EFX-2 and a subtraction in EFX-1. Names outside expressions, in labels, stage
// headings and template sections, are matched whole too, but for those that the lexer reads
// otherwise there (src/efxWordPattern.js), which the test pins, at their place and as an editor
// searches a line for words: the name of an asset in a label of EFX-1 with a dash before a digit, two
// dashes or a dash at its end; the name of a stage of EFX-2 that starts with a digit or has two
// dashes; a range of notice subtypes of EFX-2 (`E1-E6`); and the `#` of an outline tag, of a
// shorthand label or of the name of a part of the header section of EFX-2, which is not part of the
// word, and the name of a tag, where the word
// stops at two dashes, or at a dash at its end, as in an expression. It reads the build in dist/,
// and the corpus and the lexers that `npm run sync` brings.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CharStream } from 'antlr4ng';
import { modeWords } from '../dist/efx2/generated/words.js';
import { efxWordPattern } from '../dist/index.js';
import { OracleTokens } from './conformance/OracleTokens.js';
import { EfxLexer as Efx1Lexer } from './efx1/oracle/EfxLexer.js';
import { EfxLexer as Efx2Lexer } from './efx2/oracle/EfxLexer.js';

// What can follow a word: a sign, or a dash and more, which the lexer may read with the word or not.
const FOLLOWERS = [' ', '\t', '\n', '==', '!=', '<', '<=', '>', '>=', '+', '*', '/', '%', '(', ')', '[', ']', '{', '}',
  ',', ';', ':', '::', '|', "'", '"', '-1', '-x', '-$x', '- 1', '-(', '-BT-01-notice'];

// Each version: its lexer; a text where an id is read as an expression reads it, before and after the
// id; the types of the tokens that are names, ids and variables; and its fixed words.
const VERSIONS = [
  {
    version: 2,
    folder: 'efx2',
    Lexer: Efx2Lexer,
    expression: ['WITH ND-Root COMPUTE ', ''],
    names: ['Identifier', 'FieldId', 'NodeId', 'BtId', 'RuleIdentifier', 'OtherAssetId', 'ShorthandFieldValueReferenceFromContextField'],
    // The prefix of a variable is a token of its own, before the variable's name.
    prefix: 'VariablePrefix',
    // A notice subtype after IN that starts with a letter is a word too; a range of them is one word,
    // as an expression would read it (`E3-E6`).
    subtype: 'NoticeSubtype',
    words: () => [...modeWords.values()].flatMap((words) => [...words.keys()]),
    // Names outside expressions, at ‸: what the lexer reads, and the word, which is the same but for a
    // stage's name that starts with a digit or has two dashes, a range of notice subtypes, and the `#`
    // of an outline tag, of a shorthand label or of the name of a part of the header section
    // (src/efxWordPattern.js).
    outside: [
      { marked: 'WITH ND-Root DISPLAY #{auxiliary|text|‸place-performance};', token: 'place-performance', word: 'place-performance',
        found: ['WITH', 'ND-Root', 'DISPLAY', 'auxiliary', 'text', 'place-performance'] },
      { marked: 'WITH ND-Root DISPLAY #{code|name|‸indicator.true};', token: 'indicator.true', word: 'indicator.true',
        found: ['WITH', 'ND-Root', 'DISPLAY', 'code', 'name', 'indicator.true'] },
      { marked: '--- TEMPLATE ‸my-name-2 ---\n', token: 'my-name-2', word: 'my-name-2', found: ['TEMPLATE', 'my-name-2'] },
      { marked: '--- STAGE ‸foo-bar ---\n', token: 'foo-bar', word: 'foo-bar', found: ['STAGE', 'foo-bar'] },
      { marked: '--- STAGE ‸foo--bar ---\n', token: 'foo--bar', word: 'foo', found: ['STAGE', 'foo', 'bar'] },
      { marked: '--- STAGE ‸1a ---\n', token: '1a', word: undefined, found: ['STAGE', 'a'] },
      // A range of notice subtypes, which an expression would read as one name.
      { marked: '--- STAGE foo ---\nWITH ND-Root ASSERT TRUE AS ERROR R-1 FOR BT-01-notice IN ‸E1-E6, X01\n', token: 'E1', word: 'E1-E6',
        found: ['STAGE', 'foo', 'WITH', 'ND-Root', 'ASSERT', 'TRUE', 'AS', 'ERROR', 'R-1', 'FOR', 'BT-01-notice', 'IN', 'E1-E6', 'X01'] },
      // The `#` of an outline tag, of a shorthand label and of the name of a part of the header section
      // is not part of the word.
      { marked: '--- HEADER ---\n‸#HEADING DISPLAY a heading;\n', token: '#HEADING', word: undefined,
        found: ['HEADER', 'HEADING', 'DISPLAY', 'a', 'heading'] },
      { marked: '--- MAIN ---\n‸#notice-info WITH ND-Root DISPLAY #value;\n', token: '#notice-info', word: undefined,
        found: ['MAIN', 'notice-info', 'WITH', 'ND-Root', 'DISPLAY', 'value'] },
      { marked: '--- MAIN ---\n#notice-info WITH ND-Root DISPLAY ‸#value;\n', token: '#value', word: undefined,
        found: ['MAIN', 'notice-info', 'WITH', 'ND-Root', 'DISPLAY', 'value'] },
      // In the name of a tag, the word stops at two dashes, or at a dash at its end, as in an expression.
      { marked: '--- MAIN ---\n‸#foo--bar WITH ND-Root DISPLAY yes;\n', token: '#foo--bar', word: undefined,
        found: ['MAIN', 'foo', 'bar', 'WITH', 'ND-Root', 'DISPLAY', 'yes'] },
      { marked: '--- MAIN ---\n‸#foo- WITH ND-Root DISPLAY yes;\n', token: '#foo-', word: undefined,
        found: ['MAIN', 'foo', 'WITH', 'ND-Root', 'DISPLAY', 'yes'] },
    ],
  },
  {
    version: 1,
    folder: 'efx1',
    Lexer: Efx1Lexer,
    expression: ['{ND-Root} ${', '}'],
    names: ['Identifier', 'FieldId', 'NodeId', 'BtId', 'OtherAssetId', 'Variable'],
    prefix: undefined,
    subtype: undefined,
    words: () => literalWords(Efx1Lexer),
    // Names outside expressions: the same but for the name of an asset in a label that has a dash
    // before a digit, or two dashes.
    outside: [
      { marked: '{ND-Root} #{auxiliary|text|‸place-performance}\n', token: 'place-performance', word: 'place-performance',
        found: ['ND-Root', 'auxiliary', 'text', 'place-performance'] },
      { marked: '{ND-Root} #{auxiliary|text|‸foo-1}\n', token: 'foo-1', word: 'foo', found: ['ND-Root', 'auxiliary', 'text', 'foo'] },
      { marked: '{ND-Root} #{auxiliary|text|‸foo--bar}\n', token: 'foo--bar', word: 'foo', found: ['ND-Root', 'auxiliary', 'text', 'foo', 'bar'] },
      { marked: '{ND-Root} #{auxiliary|text|‸foo-}\n', token: 'foo-', word: 'foo', found: ['ND-Root', 'auxiliary', 'text', 'foo'] },
    ],
  },
];

/** The words that a lexer's rules read as they are written, such as `and` or `preceding-sibling`. */
function literalWords(Lexer) {
  const { vocabulary } = Lexer;
  return Array.from({ length: vocabulary.maxTokenType }, (_, index) => vocabulary.getLiteralName(index + 1))
    .filter((literal) => literal !== null && literal !== undefined).map((literal) => literal.slice(1, -1));
}

/** The checks of a pattern: the word at a place of a text, and whether a text is one whole word. */
function checksOf(pattern) {
  const sticky = new RegExp(pattern.source, 'y');
  const whole = new RegExp(`^(?:${pattern.source})$`);
  const wordStarting = (text) => {
    sticky.lastIndex = 0;
    return sticky.exec(text)?.[0] ?? '';
  };
  return {
    wordAt(text, start) {
      sticky.lastIndex = start;
      return sticky.exec(text)?.[0];
    },
    /** Checks that each start of a word, as typed, is one whole word: but a `$` alone. */
    assertTyped(word) {
      for (let length = word.startsWith('$') ? 2 : 1; length <= word.length; length += 1) {
        const typed = word.slice(0, length);
        assert.ok(whole.test(typed), `${typed}, the start of ${word}, is not a word`);
        assert.equal(wordStarting(typed), typed, `${typed}, the start of ${word}`);
      }
    },
  };
}

/** The field and node ids of the fields.json of a version's SDK, and the field ids that have a part, without it. */
function idsOf(folder) {
  const { fields, xmlStructure } = JSON.parse(fs.readFileSync(new URL(`${folder}/corpus/fields/fields.json`, import.meta.url), 'utf8'));
  const fieldIds = fields.map(({ id }) => id);
  const withoutParts = fieldIds.filter((id) => id.includes('(')).map((id) => id.replace(/\([^)]*\)/, ''));
  return { fieldIds: [...fieldIds, ...withoutParts], nodeIds: xmlStructure.map(({ id }) => id) };
}

/** The names, ids and variables that a version's lexer reads in its corpus, each with its file, its text and its start. */
function corpusNames({ folder, Lexer, names, prefix, subtype }) {
  const directory = new URL(`${folder}/corpus/`, import.meta.url);
  const found = [];
  for (const file of fs.readdirSync(directory, { recursive: true }).filter((name) => name.endsWith('.efx')).sort()) {
    const text = fs.readFileSync(new URL(file, directory), 'utf8');
    const tokens = OracleTokens.of(text, Lexer);
    const adjacent = (first, second) => second !== undefined && first.start + first.text.length === second.start;
    tokens.forEach((token, index) => {
      const [before, next, last] = [tokens[index - 1], tokens[index + 1], tokens[index + 2]];
      if (prefix !== undefined && before?.name === prefix && adjacent(before, token)) {
        found.push({ file, text, word: before.text + token.text, start: before.start });
      } else if (names.includes(token.name)) {
        found.push({ file, text, word: token.text, start: token.start });
      } else if (token.name === subtype && /^[A-Za-z_]/.test(token.text)) {
        const range = next?.text === '-' && last?.name === subtype && adjacent(token, next) && adjacent(next, last);
        found.push({ file, text, word: range ? `${token.text}-${last.text}` : token.text, start: token.start });
      }
    });
  }
  return found;
}

const counts = [];
const failures = [];
for (const options of VERSIONS) {
  const { version, folder, Lexer, expression: [before, after], prefix, words } = options;
  const { wordAt, assertTyped } = checksOf(efxWordPattern({ version }));
  /** The token that the lexer reads at a place of a text, where a follower may make it report an error, which is not shown. */
  const tokenAt = (text, start) => {
    const lexer = new Lexer(CharStream.fromString(text));
    lexer.removeErrorListeners();
    const token = lexer.getAllTokens().find((candidate) => candidate.start === start);
    return token === undefined ? undefined : { name: Lexer.vocabulary.getSymbolicName(token.type), text: token.text };
  };
  /**
   * Checks that a word followed by each follower is matched as the lexer reads it there, in an
   * expression: but a type cast of EFX-1, which the lexer reads with its colon (`code:`), is a word
   * and a sign.
   */
  const assertFollowed = (word) => {
    for (const follower of FOLLOWERS) {
      const text = `${before}${word}${follower}${after}`;
      assert.equal(wordAt(text, before.length), tokenAt(text, before.length)?.text.replace(/:$/, ''), `${word}${follower}`);
    }
  };
  const checks = {
    [`EFX-${version}: the field and node ids of fields.json`]: () => {
      const { fieldIds, nodeIds } = idsOf(folder);
      for (const [ids, type] of [[fieldIds, 'FieldId'], [nodeIds, 'NodeId']]) {
        for (const id of ids) {
          const token = tokenAt(`${before}${id}${after}`, before.length);
          assert.deepEqual([token?.name, token?.text], [type, id], `the lexer does not read ${id} as one ${type}`);
          assertFollowed(id);
          assertTyped(id);
        }
      }
      return fieldIds.length + nodeIds.length;
    },
    [`EFX-${version}: the words of the lexer`]: () => {
      const lexerWords = [...new Set(words().flatMap((phrase) => phrase.split(' ')))]
        .filter((word) => /^[A-Za-z_]/.test(word) && !/[^\w-]/.test(word));
      assert.ok(lexerWords.length > 50, `only ${lexerWords.length} words`);
      for (const word of lexerWords) {
        assertFollowed(word);
        assertTyped(word);
      }
      return lexerWords.length;
    },
    [`EFX-${version}: variables, names and field ids followed by a dash`]: () => {
      const words = ['$x-1', '$x-y', '$x-BT-01-notice', 'x-1', 'x-y', 'BT-26(m)-Procedure-1', 'BT-26(m)-Procedure-x'];
      for (const word of words) {
        const text = `${before}${word} ${after}`;
        // A variable of EFX-2 is two tokens, its `$` and its name.
        const [first, second] = [tokenAt(text, before.length), tokenAt(text, before.length + 1)];
        const expected = first?.name === prefix ? `$${second?.text}` : first?.text;
        assert.equal(wordAt(text, before.length), expected, word);
      }
      return words.length;
    },
    // At the place of each name, and as an editor searches a line for its words.
    [`EFX-${version}: names outside expressions, and those read otherwise`]: () => {
      const searched = new RegExp(efxWordPattern({ version }).source, 'g');
      for (const { marked, token, word, found } of options.outside) {
        const [text, start] = [marked.replace('‸', ''), marked.indexOf('‸')];
        assert.equal(tokenAt(text, start)?.text, token, `the lexer in ${marked}`);
        assert.equal(wordAt(text, start), word, `the word in ${marked}`);
        assert.deepEqual(text.match(searched), found, `the words found in ${marked}`);
      }
      return options.outside.length;
    },
    [`EFX-${version}: the names, ids and variables of the corpus`]: () => {
      const found = corpusNames(options);
      assert.ok(found.length > 1000, `only ${found.length} names, ids and variables`);
      for (const { file, text, word, start } of found) {
        assert.equal(wordAt(text, start), word, `${file} at ${start}`);
        assertTyped(word);
      }
      return found.length;
    },
  };
  for (const [name, check] of Object.entries(checks)) {
    try {
      counts.push(`${name}: ${check()}`);
    } catch (error) {
      failures.push(`  ${name}: ${error.message}`);
    }
  }
}
const total = counts.length + failures.length;
console.log(`Words: ${total - failures.length} of ${total} checks pass.\n  ${counts.join('\n  ')}`);
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}

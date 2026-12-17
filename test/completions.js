// The test of efxCompletions, the completions without an editor: at the start, the middle and the
// end of every word and sign of a rules file and of the start of a template, when asked for, and at
// one in five of them while typing, it offers what an editor holding the text offers there, as
// plain items that can be copied; the same with any line ends, at the same places of the text; no
// items after an error; an item of each kind, and the word it replaces; the variables of the whole
// text, however long; nothing in a comment, a string or EFX-1, nor, while typing, for an empty word
// or where template text can go; that, after a character of a word, typing and asking give the same
// items, but in template text, where typing gives nothing; and that a position outside the text, an
// unknown kind or version and EFX-1 rules are refused. What an editor offers is checked by
// efx2/completions.js. It reads the build in dist/, so it runs after `npm run build`.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CompletionContext } from '@codemirror/autocomplete';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { modeWords } from '../dist/efx2/generated/words.js';
import { languageOf } from '../dist/efxLanguage.js';
import { efx, efxCompletions, efxSymbols, efxWordPattern } from '../dist/index.js';

// The ids an application might give, some with their type.
const FIELDS = [{ id: 'BT-01-notice', type: 'code' }, 'BT-26(m)-Procedure'];
const NODES = ['ND-Root', { id: 'ND-Lot' }];

// The texts whose words and signs are checked, with their kind: a rules file, and the start of the
// template of the tests, up to the end of a line, as each check parses the whole text again.
const sample = fs.readFileSync(new URL('efx2/sample.efx', import.meta.url), 'utf8');
const TEXTS = [
  { name: 'stage-4m.efx', kind: 'rules', text: fs.readFileSync(new URL('efx2/corpus/validation/stage-4m.efx', import.meta.url), 'utf8') },
  { name: 'sample.efx', kind: 'template', text: sample.slice(0, sample.indexOf('\n', 3000) + 1) },
];

// The checks made while typing: at one in this many of the positions.
const TYPING_SHARE = 5;

/** The start, the middle and the end of each word and sign of a text: the positions where what is offered changes. */
function positionsOf(text) {
  const positions = new Set();
  for (const { index, 0: token } of text.matchAll(/[\w$-]+|[^\s\w$-]/g)) {
    positions.add(index).add(index + Math.floor(token.length / 2)).add(index + token.length);
  }
  return [...positions].sort((a, b) => a - b);
}

// The type of CodeMirror option that the editor gives each kind of item.
const OPTION_TYPES = { keyword: 'keyword', function: 'function', property: 'property', field: 'constant', node: 'namespace', variable: 'variable' };

/** The state of an editor holding a text of a kind, all of it parsed, with the ids. */
function editorHolding(text, kind) {
  const created = EditorState.create({ doc: text, extensions: [efx(kind), efxSymbols.of({ fields: FIELDS, nodes: NODES })] });
  ensureSyntaxTree(created, text.length, 10_000);
  return created.update({}).state;
}

/** What an editor offers at a position; null when nothing. */
function editorOffers(state, pos, explicit) {
  const [source] = state.languageDataAt('autocomplete', pos);
  const result = source(new CompletionContext(state, pos, explicit));
  return result === null ? null : { state, result };
}

/** The text after an editor's option is picked. */
function picked({ state, result }, option, pos) {
  if (option.apply === undefined) {
    return state.doc.sliceString(0, result.from) + option.label + state.doc.sliceString(pos);
  }
  const editor = { state, dispatch(transaction) { this.state = transaction.state; } };
  option.apply(editor, option, result.from, pos);
  return editor.state.doc.toString();
}

/** The text after an item is picked: its fields hold their names, as an editor's snippet leaves them. */
function inserted(text, from, pos, { insert }) {
  return text.slice(0, from) + insert.replace(/\$\{([^}]*)\}/g, '$1') + text.slice(pos);
}

/**
 * Checks that an item is the editor's option: its label, the icon of its kind, its detail and its
 * signatures; and what it inserts, its label but for a function, whose snippet is picked when `pick`
 * says so, as picking every option at every position would take long.
 */
function assertSameAs(item, option, { text, from, pos, editor, pick }) {
  assert.equal(item.label, option.label);
  assert.equal(OPTION_TYPES[item.kind], option.type, `${item.label}: kind ${item.kind}`);
  const detail = item.kind === 'field' || item.kind === 'node' ? item.type ?? item.kind : item.type;
  assert.equal(detail, option.detail, `${item.label}: type`);
  assert.equal(item.signatures?.join('\n'), option.info, `${item.label}: signatures`);
  if (item.kind !== 'function') {
    assert.equal(item.insert, item.label, `${item.label}: insert`);
    assert.equal(option.apply, undefined, `${item.label}: apply`);
  } else if (pick) {
    assert.equal(inserted(text, from, pos, item), picked(editor, option, pos), `${item.label}: insert`);
  }
}

/** The items' labels offered at the position marked ‸ in a text of a kind. */
function labelsAt(kind, marked, options = { explicit: true }) {
  return efxCompletions(marked.replace('‸', ''), marked.indexOf('‸'), kind, options)?.items.map(({ label }) => label) ?? null;
}

/** The item of a label offered at the position marked ‸, when asked for, with the ids. */
function itemAt(kind, marked, label) {
  const offered = efxCompletions(marked.replace('‸', ''), marked.indexOf('‸'), kind, { explicit: true, fields: FIELDS, nodes: NODES });
  return offered.items.find((item) => item.label === label);
}

const CHECKS = {
  'offers what an editor offers, at each word and sign of a template and a rules file, when asked for and while typing': () => {
    let compared = 0;
    for (const { name, kind, text } of TEXTS) {
      const state = editorHolding(text, kind);
      positionsOf(text).forEach((pos, index) => {
        for (const explicit of index % TYPING_SHARE === 0 ? [true, false] : [true]) {
          const offered = efxCompletions(text, pos, kind, { explicit, fields: FIELDS, nodes: NODES });
          const editor = editorOffers(state, pos, explicit);
          assert.equal(offered === null, editor === null, `${name} at ${pos}: offered ${offered !== null}, editor ${editor !== null}`);
          if (offered !== null) {
            assert.equal(offered.from, editor.result.from, `${name} at ${pos}: from`);
            assert.equal(offered.items.length, editor.result.options.length, `${name} at ${pos}: items`);
            // The snippet of the first function offered, if any, picked.
            const first = offered.items.findIndex(({ kind: itemKind }) => itemKind === 'function');
            offered.items.forEach((item, at) => assertSameAs(item, editor.result.options[at],
              { text, from: offered.from, pos, editor, pick: at === first }));
            compared += 1;
          }
        }
      });
    }
    assert.ok(compared > 1000, `only ${compared} positions offer something`);
  },

  'gives the same items with \\r\\n, \\r and mixed line ends, at the same places of the text as it is': () => {
    const lines = ["LET text:$title = 'x';", '// A comment', '--- MAIN ---', 'WITH ND-Root DISPLAY ${$ti'];
    const expected = efxCompletions(lines.join('\n'), lines.join('\n').length, 'template', { explicit: true });
    for (const text of [lines.join('\r\n'), lines.join('\r'), `${lines[0]}\r\n${lines[1]}\r${lines[2]}\n${lines[3]}`]) {
      const offered = efxCompletions(text, text.length, 'template', { explicit: true });
      assert.equal(offered.from, text.length - '$ti'.length, JSON.stringify(text));
      assert.deepEqual(offered.items, expected.items, JSON.stringify(text));
    }
  },

  'after an error, offers no items, while typing and when asked for': () => {
    assert.deepEqual(efxCompletions('WITH ND-Root COMPUTE + ', 23, 'expression', { explicit: true }), { from: 23, items: [] });
    assert.deepEqual(efxCompletions('WITH ND-Root COMPUTE + co', 25, 'expression'), { from: 23, items: [] });
  },

  'gives plain items, which a worker can hand on': () => {
    const offered = efxCompletions('WITH ND-Root COMPUTE ', 21, 'expression', { explicit: true, fields: FIELDS, nodes: NODES });
    assert.deepEqual(structuredClone(offered), offered);
  },

  'offers a function where an expression starts as a call, with its required parameters as fields and all its signatures': () => {
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE co‸', 'count'), {
      label: 'count',
      kind: 'function',
      type: 'NUMBER',
      signatures: ['count(sequence TEXT_SEQUENCE) -> NUMBER', 'count(sequence INDICATOR_SEQUENCE) -> NUMBER',
        'count(sequence NUMBER_SEQUENCE) -> NUMBER', 'count(sequence DATE_SEQUENCE) -> NUMBER',
        'count(sequence TIME_SEQUENCE) -> NUMBER', 'count(sequence DATE_TIME_SEQUENCE) -> NUMBER',
        'count(sequence DURATION_SEQUENCE) -> NUMBER'],
      insert: 'count(${sequence})',
    });
    assert.equal(itemAt('expression', 'WITH ND-Root COMPUTE substring(‸', 'substring')?.insert, 'substring(${value}, ${start})');
  },

  'offers the words, the properties after a colon, the ids with their types, and the variables': () => {
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE ‸', 'TRUE'), { label: 'TRUE', kind: 'keyword', type: 'INDICATOR', insert: 'TRUE' });
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE 1 ‸', 'and'), { label: 'and', kind: 'keyword', insert: 'and' });
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE BT-01-notice:‸', 'rawValue'),
      { label: 'rawValue', kind: 'property', type: 'TEXT', insert: 'rawValue' });
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE ‸', 'BT-01-notice'),
      { label: 'BT-01-notice', kind: 'field', type: 'code', insert: 'BT-01-notice' });
    assert.deepEqual(itemAt('expression', 'WITH ND-Root COMPUTE ‸', 'BT-26(m)-Procedure'),
      { label: 'BT-26(m)-Procedure', kind: 'field', insert: 'BT-26(m)-Procedure' });
    assert.deepEqual(itemAt('template', 'WITH ‸', 'ND-Root'), { label: 'ND-Root', kind: 'node', insert: 'ND-Root' });
    assert.deepEqual(itemAt('template', 'WITH ‸', 'ND-Lot'), { label: 'ND-Lot', kind: 'node', insert: 'ND-Lot' });
    assert.deepEqual(itemAt('template', "LET text:$title = 'x';\n--- MAIN ---\nWITH ND-Root DISPLAY ${$t‸};", '$title'),
      { label: '$title', kind: 'variable', insert: '$title' });
  },

  'replaces the word before the position: a name, a field id with its part, a variable with its $': () => {
    const fromAt = (kind, marked) => efxCompletions(marked.replace('‸', ''), marked.indexOf('‸'), kind, { explicit: true })?.from;
    const expression = 'WITH ND-Root COMPUTE ';
    assert.equal(fromAt('expression', `${expression}cou‸`), expression.length);
    assert.equal(fromAt('expression', `${expression}BT-26(m‸`), expression.length);
    assert.equal(fromAt('expression', `${expression}$ti‸`), expression.length);
    assert.equal(fromAt('expression', `${expression}‸`), expression.length);
  },

  'offers the variables of the whole text, however long': () => {
    // A declaration after more than fifty thousand characters of comments, much more than an editor
    // parses when it opens.
    const header = Array.from({ length: 1200 }, (_, index) => `// Line ${index} of the header of the template.\n`).join('');
    const text = `${header}LET text:$late = 'x';\n--- MAIN ---\nWITH ND-Root DISPLAY \${$‸};\n`;
    assert.ok(text.length > 50_000);
    assert.ok(labelsAt('template', text).includes('$late'));
  },

  'offers nothing in a comment, in a string, or in EFX-1': () => {
    assert.equal(labelsAt('template', 'WITH ND-Root DISPLAY x; // co‸'), null);
    assert.equal(labelsAt('expression', "WITH ND-Root COMPUTE 'co‸'"), null);
    assert.equal(labelsAt('template', '{ND-Root} ${co‸}', { version: 1, explicit: true }), null);
    assert.equal(labelsAt('expression', '{ND-Root} ${co‸}', { version: 1, explicit: true }), null);
  },

  'while typing, offers nothing for an empty word or where template text can go, and does when asked for': () => {
    assert.equal(labelsAt('expression', 'WITH ND-Root COMPUTE ‸', { explicit: false }), null);
    assert.ok(labelsAt('expression', 'WITH ND-Root COMPUTE ‸', { explicit: true }).includes('count'));
    assert.ok(labelsAt('expression', 'WITH ND-Root COMPUTE co‸', { explicit: false }).includes('count'));
    assert.equal(labelsAt('template', 'WITH ND-Root DISPLAY Proc‸', { explicit: false }), null);
    assert.notEqual(labelsAt('template', 'WITH ND-Root DISPLAY Proc‸', { explicit: true }), null);
    assert.deepEqual(labelsAt('expression', 'WITH ND-Root COMPUTE co‸'), labelsAt('expression', 'WITH ND-Root COMPUTE co‸', { version: 2, explicit: true }));
  },

  // VS Code calls the same for Ctrl+Space and for typing, but while typing it asks only after a
  // character of a word, so the VS Code extension takes a request where a word ends at the cursor as
  // typed, and one where none does as asked for. Typing and asking must then give the same items after
  // each character of a word, but in template text, or in a word that the lexer reads in it, where
  // typing gives nothing, and asking only such words, as OTHERWISE, WHEN or INVOKE. Checked after the
  // first character of each word's name (after the `$` of a variable) and at the word's end, in each
  // file whole, through an editor, which offers what efxCompletions offers (the first check), and
  // parses the text once.
  'after a character of a word, typing and asking give the same items, but in template text': () => {
    const files = [['sample.efx', 'template'], ['corpus/view-templates/1.efx', 'template'], ['corpus/validation/stage-4m.efx', 'rules']];
    // The words that the lexer reads in template text, and their types.
    const templateWords = modeWords.get('TEMPLATE');
    let compared = 0;
    let inText = 0;
    for (const [file, kind] of files) {
      const text = fs.readFileSync(new URL(`efx2/${file}`, import.meta.url), 'utf8');
      const state = editorHolding(text, kind);
      const { parser } = languageOf(kind, 2);
      const labels = (pos, explicit) => editorOffers(state, pos, explicit)?.result.options.map(({ label }) => label) ?? [];
      for (const { index, 0: word } of text.matchAll(new RegExp(efxWordPattern().source, 'g'))) {
        // After the first character of the word's name, and at its end.
        for (const pos of new Set([index + (word.startsWith('$') ? 2 : 1), index + word.length])) {
          const where = `${file} at ${pos}, in ${word}`;
          const [typing, asking] = [labels(pos, false), labels(pos, true)];
          if (typing.join() !== asking.join()) {
            // Template text, or a word that the lexer reads in it, as the text typed so far reads.
            const typed = parser.parse(text.slice(0, pos)).resolveInner(pos, -1).name;
            assert.ok(typed === 'FreeText' || [...templateWords.values()].includes(typed), `${where}: ${typed}`);
            assert.deepEqual(typing, [], where);
            assert.ok(asking.every((label) => templateWords.has(label)), `${where}: ${asking}`);
            inText += 1;
          }
          compared += 1;
        }
      }
    }
    assert.ok(compared > 3000 && inText > 0, `only ${compared} positions, ${inText} of them in template text where asking differs`);
  },

  'refuses a position outside the text, an unknown kind or version, and EFX-1 rules': () => {
    for (const position of [-1, 3, 1.5, Number.NaN, '1']) {
      assert.throws(() => efxCompletions('abc'.slice(0, 2), position, 'expression'), RangeError, `position ${position}`);
    }
    assert.throws(() => efxCompletions('x', 1, 'rule'), RangeError);
    assert.throws(() => efxCompletions('x', 1, 'template', { version: 3 }), RangeError);
    assert.throws(() => efxCompletions('x', 1, 'rules', { version: 1 }), RangeError);
  },
};

const failures = Object.entries(CHECKS).flatMap(([name, check]) => {
  try {
    check();
    return [];
  } catch (error) {
    return [`  ${name}: ${error.message}`];
  }
});
console.log(`Completions without an editor: ${Object.keys(CHECKS).length - failures.length} of ${Object.keys(CHECKS).length} checks pass.`);
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}

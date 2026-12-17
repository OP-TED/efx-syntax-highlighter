// The completion test: what the editor offers at the cursor, marked ‸ in each text, one check for
// each kind of place; that every item of the toolkit's completion list is offered somewhere; and
// that every word of two template files and a rules file is offered where it stands. It reads the
// build in dist/, so it runs after `npm run build`.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CompletionContext } from '@codemirror/autocomplete';
import { ensureSyntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { completionItems } from '../../dist/efx2/generated/completions.js';
import * as words from '../../dist/efx2/generated/words.js';
import { efx, efxSymbols } from '../../dist/index.js';

// The ids an application might give the editor, some with their type, as two extensions that add up.
const SYMBOLS = [
  efxSymbols.of({ fields: [{ id: 'BT-01-notice', type: 'code' }, 'BT-26(m)-Procedure'], nodes: ['ND-Root'] }),
  efxSymbols.of({ nodes: [{ id: 'ND-Lot' }] }),
];

const PROPERTIES = completionItems.filter(({ kind }) => kind === 'PROPERTY').map(({ label }) => label.slice(1));
const FUNCTIONS = [...new Set(completionItems.filter(({ kind }) => kind === 'FUNCTION').map(({ label }) => label))];

// The names of the tokens the lexer reads from the words of its modes (src/efx2/generated/words.js).
const WORD_TOKENS = new Set([...words.modeWords.values()].flatMap((table) => [...table.values()]));

/** An editor's state, with its cursor at a position. */
class Editor {
  constructor(state, pos) {
    this.state = state.update({ selection: { anchor: pos } }).state;
    this.pos = pos;
  }

  /** An editor holding a text of a kind, with its cursor where ‸ marks it. */
  static at(kind, marked) {
    return new Editor(Editor.holding(kind, marked.replace('‸', '')), marked.indexOf('‸'));
  }

  /** The state of an editor holding a text of a kind. */
  static holding(kind, text) {
    return EditorState.create({ doc: text, extensions: [efx(kind), SYMBOLS] });
  }

  /** What the editor offers at the cursor while typing, or when asked for (explicit); null when nothing. */
  offered(explicit = false) {
    const [source] = this.state.languageDataAt('autocomplete', this.pos);
    return source(new CompletionContext(this.state, this.pos, explicit));
  }

  /** The labels offered when asked for. */
  labels() {
    return this.offered(true).options.map(({ label }) => label);
  }

  /** The option of a label offered when asked for. */
  option(label) {
    return this.offered(true).options.find((option) => option.label === label);
  }

  /** The text after the option of a label is picked: its snippet, or else its label, in place of the word. */
  picked(label) {
    const result = this.offered(true);
    const option = result.options.find((candidate) => candidate.label === label);
    const editor = { state: this.state, dispatch(transaction) { this.state = transaction.state; } };
    if (typeof option.apply === 'function') {
      option.apply(editor, option, result.from, this.pos);
    } else {
      editor.dispatch(this.state.update({ changes: { from: result.from, to: this.pos, insert: option.label } }));
    }
    return editor.state.doc.toString();
  }
}

const expression = (text) => Editor.at('expression', `WITH ND-Root COMPUTE ${text}`);
const template = (text) => Editor.at('template', text);
const rules = (text) => Editor.at('rules', `---- STAGE 1a ----\nWITH ND-Root ASSERT ${text}`);

// The places where the list's items are offered: the functions as calls, TRUE, FALSE, ALWAYS and
// NEVER at the start of an expression, the type words in a declaration, the properties after a colon.
const LIST_PLACES = [expression('‸'), template('LET ‸'), expression('BT-01-notice:‸')];

/**
 * The words of a file of a kind that the lexer reads from its tables, each with an editor whose
 * cursor is after its first letter. A word may take the whitespace before or after it, and a phrase
 * is written with one blank between its words.
 */
function wordsIn(kind, file) {
  const text = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
  const state = Editor.holding(kind, text);
  const found = [];
  ensureSyntaxTree(state, text.length, 10_000).iterate({
    enter: ({ name, from, to }) => {
      if (WORD_TOKENS.has(name)) {
        const start = from + text.slice(from, to).search(/\S/);
        found.push({ word: text.slice(from, to).trim().replace(/\s+/g, ' '), editor: new Editor(state, start + 1) });
      }
    },
  });
  return found;
}

const CHECKS = {
  'the start of an expression offers the functions as calls, the keywords and the ids': () => {
    const labels = expression('‸').labels();
    for (const label of ['count', 'not', 'TRUE', 'ALWAYS', 'every', 'BT-01-notice', 'ND-Root']) {
      assert.ok(labels.includes(label), label);
    }
    assert.equal(expression('‸').option('count').type, 'function');
    assert.equal(expression('‸').option('format-short').info,
      'format-short(value TIME) -> TEXT\nformat-short(value DATE, time TIME?) -> TEXT\nformat-short(value DATE_TIME) -> TEXT');
  },
  'a bare expression offers what the expression of WITH … COMPUTE offers': () => {
    const bare = (text) => Editor.at('bare-expression', text);
    for (const text of ['‸', 'BT-01-notice is ‸', 'BT-01-notice:‸', 'every text:$x in BT-01-notice satisfies $‸', '  co‸']) {
      assert.deepEqual(bare(text).labels().sort(), expression(text).labels().sort(), text);
    }
  },
  'a call fills in its required parameters': () => {
    assert.equal(expression('con‸').picked('contains'), 'WITH ND-Root COMPUTE contains(haystack, needle)');
    assert.equal(expression('sub‸').picked('substring'), 'WITH ND-Root COMPUTE substring(value, start)');
    assert.equal(expression('cur‸').picked('current-date'), 'WITH ND-Root COMPUTE current-date()');
  },
  'after `is`, not and empty are words': () => {
    assert.deepEqual(expression('BT-01-notice is ‸').labels().sort(), ['empty', 'not', 'present', 'unique']);
    assert.equal(expression('BT-01-notice is ‸').option('not').type, 'keyword');
  },
  'after a colon, the properties': () => {
    assert.deepEqual(expression('BT-01-notice:‸').labels().sort(), [...PROPERTIES].sort());
    assert.equal(expression('BT-01-notice:raw‸').option('rawValue').type, 'property');
  },
  'a label block offers asset types, label types and field ids': () => {
    const labels = template('1 WITH ND-Root DISPLAY #{‸').labels();
    for (const label of ['field', 'auxiliary', 'name', 'when-true', 'BT-01-notice']) {
      assert.ok(labels.includes(label), label);
    }
    assert.ok(!labels.includes('ND-Root'));
    assert.deepEqual(template('1 WITH ND-Root DISPLAY #{field|‸').labels().sort(),
      ['description', 'hint', 'name', 'template', 'text', 'when-false', 'when-true']);
  },
  'an id is shown with its type, if it is given one, or else with what it is': () => {
    assert.deepEqual(expression('‸').option('BT-01-notice'), { label: 'BT-01-notice', type: 'constant', detail: 'code' });
    assert.deepEqual(expression('‸').option('BT-26(m)-Procedure'), { label: 'BT-26(m)-Procedure', type: 'constant', detail: 'field' });
    assert.deepEqual(template('1 WITH ‸').option('ND-Lot'), { label: 'ND-Lot', type: 'namespace', detail: 'node' });
    // The ids are kept as the application gave them, as in 0.4.0.
    assert.deepEqual(Editor.holding('expression', '').facet(efxSymbols).fields,
      [{ id: 'BT-01-notice', type: 'code' }, 'BT-26(m)-Procedure']);
  },
  'after the pipe of an expression block, the format options': () => {
    assert.deepEqual(template('1 WITH ND-Root DISPLAY ${BT-01-notice | ‸').labels().sort(), ['long', 'medium', 'no-formatting', 'no-unit', 'short']);
  },
  'a template line starts with its words': () => {
    assert.deepEqual(template('‸').labels().sort(),
      ['#include', 'DISPLAY', 'INVOKE', 'LET', 'UNLESS', 'WHEN', 'WITH']);
  },
  'date-time is offered as a type, a property and a function': () => {
    assert.ok(template('LET ‸').labels().includes('date-time'));
    assert.ok(template('WITH ND-Root DISPLAY ${BT-05(a)-notice:‸').labels().includes('dateTime'));
    assert.ok(template('WITH ND-Root DISPLAY ${cur‸').labels().includes('current-date-time'));
  },
  'UNLESS MASKED and WHEN MASKED are offered where a line can take them': () => {
    assert.ok(template('WITH ND-Root ‸').labels().includes('UNLESS'));
    assert.deepEqual(template('WITH ND-Root UNLESS ‸').labels(), ['MASKED']);
    assert.ok(template('WITH ND-Root WHEN ‸').labels().includes('MASKED'));
    assert.ok(!template('WITH ND-Root WHEN 1 == 1 DISPLAY a WHEN ‸').labels().includes('MASKED'));
    assert.ok(!template('WITH ND-Root INVOKE t() ‸').labels().includes('UNLESS'));
    assert.ok(!template('1 WITH ND-Root ‸').labels().includes('UNLESS'));
    assert.ok(!template('WITH ND-Root DISPLAY a;\n--- HEADER ---\n#HEADING WITH ND-Root ‸').labels().includes('UNLESS'));
    assert.ok(!template('WITH ND-Root WHEN MASKED BT-01-notice DISPLAY a WHEN ‸').labels().includes('MASKED'));
    assert.deepEqual(template('WITH ND-Root WHEN MASKED BT-01-notice ‸').labels(), ['DISPLAY']);
    // After the bracket of a field, a colon starts a property of the value or one of the four privacy properties.
    assert.deepEqual(template('WITH ND-Root DISPLAY ${BT-01-notice[at 1]:‸').labels().sort(),
      ['dateTime', 'isDisclosed', 'isMasked', 'isWithheld', 'preferredLanguage', 'preferredLanguageText', 'rawValue',
        'wasWithheld']);
    assert.ok(template('WITH ND-Root DISPLAY ${BT-01-notice[BT-02-notice == 1]:isM‸').labels().includes('isMasked'));
    assert.ok(!template('WITH ND-Root DISPLAY ${$x[1]:‸').labels().includes('isMasked'));
    // In the brackets of a field after MASKED, the same words as in the brackets of a context.
    assert.deepEqual(template('WITH ND-Root UNLESS MASKED BT-01-notice[‸').labels(), template('WITH BT-01-notice[‸').labels());
    assert.ok(!Editor.at('rules', '---- STAGE 1a ----\nWITH ND-Root WHEN ‸').labels().includes('MASKED'));
  },
  'a line of the header section starts with the names of the parts that can still come, with their `#`': () => {
    const header = (text) => template(`WITH ND-Root DISPLAY a;\n--- HEADER ---\n${text}`);
    const NAMES = ['#COUNTRY', '#FORM-TYPE', '#HEADING', '#MAIN-CLASSIFICATION', '#MAIN-NATURE', '#NOTICE-TYPE',
      '#OJ-ISSUE', '#PUBLICATION-DATE', '#PUBLICATION-NUMBER', '#SUBHEADING', '#TITLE'];
    assert.deepEqual(header('‸').labels().sort(), [...NAMES, '#include', 'DISPLAY', 'UNLESS', 'WHEN', 'WITH']);
    // The `#` is part of the word they replace, typed alone or with the start of a name, also while typing.
    for (const typed of ['#', '#HE', '#MAIN-', '#include']) {
      const editor = header(`${typed}‸`);
      assert.equal(editor.offered().from, editor.pos - typed.length, typed);
      assert.deepEqual(editor.labels().sort(), [...NAMES, '#include'], typed);
    }
    assert.equal(header('#HE‸').picked('#HEADING'), 'WITH ND-Root DISPLAY a;\n--- HEADER ---\n#HEADING');
    // Each part comes at most once, in its order; normal lines follow them.
    assert.deepEqual(header('#HEADING DISPLAY h;\n#‸').labels().sort(), NAMES.filter((name) => name !== '#HEADING'));
    assert.deepEqual(header('#OJ-ISSUE DISPLAY o;\n‸').labels().sort(), ['#PUBLICATION-DATE', 'DISPLAY', 'UNLESS', 'WHEN', 'WITH']);
    assert.deepEqual(header('#PUBLICATION-DATE DISPLAY d;\n#‸').labels(), []);
    assert.deepEqual(header('DISPLAY x;\n#‸').labels(), []);
  },
  'elsewhere the `#` of an outline marker is not part of the word': () => {
    // After the `#`, the line goes on with its words: `#DISPLAY` is a line without a number.
    const second = template('WITH ND-Root DISPLAY a;\n#WI‸');
    assert.equal(second.offered().from, second.pos - 'WI'.length);
    assert.deepEqual(second.labels(), ['WITH']);
    const first = template('--- MAIN ---\n#D‸');
    assert.equal(first.offered().from, first.pos - 'D'.length);
    assert.ok(first.labels().includes('WITH'));
    // ... but for `#include`, where an include directive can go.
    const include = template('--- MAIN ---\n#in‸');
    assert.equal(include.offered().from, include.pos - '#in'.length);
    assert.deepEqual(include.labels(), ['#include']);
    // After a `#` alone, the words of the line when asked for, and `#include` while the `#` is typed.
    const bare = template('--- MAIN ---\n#‸');
    assert.equal(bare.offered(true).from, bare.pos);
    assert.deepEqual(bare.labels(), ['WITH']);
    assert.equal(bare.offered().from, bare.pos - 1);
    assert.deepEqual(bare.offered().options.map(({ label }) => label), ['#include']);
  },
  'the options go on being valid while their word is typed, as long as the same would be offered': () => {
    // Whether the options offered, when asked for or while typing, are valid for the word typed on or deleted to a text.
    const validFor = (editor, text, explicit = true) => {
      const { from, validFor: valid } = editor.offered(explicit);
      return valid(text, from, from + text.length, editor.state.update({ changes: { from, to: editor.pos, insert: text } }).state);
    };
    assert.equal(validFor(expression('co‸'), 'con'), true);
    assert.equal(validFor(expression('co‸'), ''), true);
    // A word after a `#` can become one with its `#`: `#WI`, `#`, then `#i` gives `#include`.
    assert.equal(validFor(template('--- MAIN ---\n#WI‸'), 'WIT'), false);
    assert.equal(validFor(template('--- MAIN ---\n#WI‸'), ''), false);
    // A word with its `#` is valid while it starts one of the options: not once its `#` is deleted,
    // where DISPLAY, WHEN and WITH are offered too, nor at `#D` in a main section, where WITH is, nor
    // for the `#` alone, where, asked for, WITH comes first.
    const header = (text) => template(`WITH ND-Root DISPLAY a;\n--- HEADER ---\n${text}`);
    assert.equal(validFor(header('#HE‸'), '#HEA'), true);
    assert.equal(validFor(header('#‸'), '#MAIN-N'), true);
    assert.equal(validFor(header('#‸'), ''), false);
    assert.equal(validFor(header('#‸'), '#X'), false);
    assert.equal(validFor(template('--- MAIN ---\n#‸'), '#inc', false), true);
    assert.equal(validFor(template('--- MAIN ---\n#‸'), '#D', false), false);
    assert.equal(validFor(template('--- MAIN ---\n#in‸'), '#'), false);
    assert.equal(validFor(header('#HE‸'), '#'), false);
  },
  'after a template, the words that go on': () => {
    assert.deepEqual(template('1 WHEN BT-01-notice is present DISPLAY abc ‸').labels().sort(),
      ['OTHERWISE', 'OTHERWISE DISPLAY', 'WHEN']);
    // A line that invokes a template invokes one in each alternative: OTHERWISE DISPLAY is not offered.
    assert.deepEqual(template('WITH ND-Root WHEN BT-01-notice is present INVOKE t() ‸').labels().sort(),
      ['OTHERWISE', 'WHEN']);
    // ... also in a line already ended, where the cursor is between the alternatives and the `;`.
    assert.deepEqual(template('WITH ND-Root WHEN BT-01-notice is present INVOKE t() ‸;').labels().sort(),
      ['OTHERWISE', 'WHEN']);
    assert.deepEqual(template('WITH ND-Root WHEN BT-01-notice is present DISPLAY abc ‸;').labels().sort(),
      ['OTHERWISE', 'OTHERWISE DISPLAY', 'WHEN']);
    // ... with a comment between the alternative and the cursor,
    assert.deepEqual(template('WITH ND-Root WHEN BT-01-notice is present INVOKE t() // a comment\n ‸;').labels().sort(),
      ['OTHERWISE', 'WHEN']);
    // ... and in a long text, which the editor has not parsed as far as the cursor when it is made.
    const long = `${'WITH ND-Root DISPLAY some text;\n'.repeat(2000)}WITH ND-Root WHEN BT-01-notice is present INVOKE t() ‸;`;
    assert.deepEqual(template(long).labels().sort(), ['OTHERWISE', 'WHEN']);
  },
  'a rule offers its clauses': () => {
    assert.deepEqual(rules('BT-01-notice is present AS ‸').labels().sort(), ['ERROR', 'INFO', 'WARNING']);
    assert.ok(rules('BT-01-notice is present ‸').labels().includes('AS'));
  },
  'a declaration offers the types': () => {
    const labels = template('LET ‸').labels();
    for (const label of ['text', 'number', 'indicator', 'date', 'time', 'duration']) {
      assert.ok(labels.includes(label), label);
    }
    assert.deepEqual(template('LET ‸').option('text'), { label: 'text', type: 'keyword', detail: 'TEXT' });
  },
  'the variables a place can use': () => {
    const variables = (editor) => editor.labels().filter((label) => label.startsWith('$'));
    assert.deepEqual(variables(template('1 WITH ND-Root DISPLAY ${for text:$x in BT-01-notice return $‸')), ['$x']);
    assert.deepEqual(variables(template('1 WITH ND-Root DISPLAY ${for text:$x in BT-01-notice return 1} ${$‸')), []);
    assert.deepEqual(variables(template('LET text:$t = 1;\n1 WITH ND-Root DISPLAY ${$‸')), ['$t']);
    assert.deepEqual(variables(Editor.at('expression', 'WITH ND-Root, text:$p COMPUTE $‸')), ['$p']);
    // A template section's parameters are usable in its lines, not in another section or the main one.
    const sections = '--- TEMPLATE greet ---\nLET text:$person;\nDISPLAY ${$person};\n'
      + '--- TEMPLATE other ---\nDISPLAY ${$x};\n--- MAIN ---\nDISPLAY ${$y};\n';
    const at = (text) => Editor.at('template', sections.replace(text, `${text.slice(0, -2)}‸}`));
    assert.deepEqual(variables(at('${$person}')), ['$person']);
    assert.deepEqual(variables(at('${$x}')), []);
    assert.deepEqual(variables(at('${$y}')), []);
  },
  'after WITH, the node ids and the field ids': () => {
    assert.deepEqual(Editor.at('expression', 'WITH ‸').labels().sort(), ['BT-01-notice', 'BT-26(m)-Procedure', 'ND-Lot', 'ND-Root']);
  },
  'a field id with its part in parentheses is one word': () => {
    assert.equal(template('1 WITH ND-Root DISPLAY ${BT-26(m‸').offered().from, '1 WITH ND-Root DISPLAY ${'.length);
  },
  'a number or a minus starts no word': () => {
    assert.equal(expression('12‸').offered(), null);
    assert.equal(expression('1 + -‸').offered(), null);
    assert.equal(expression('1 + -co‸').offered().from, 'WITH ND-Root COMPUTE 1 + -'.length);
  },
  'template text offers its words only when asked for': () => {
    assert.equal(template('1 WHEN BT-01-notice is present DISPLAY abc W‸').offered(), null);
    assert.ok(template('1 WHEN BT-01-notice is present DISPLAY abc W‸').labels().includes('WHEN'));
  },
  'nothing is offered in a comment or a string, or after an error': () => {
    assert.equal(template('// a co‸').offered(true), null);
    assert.equal(template("1 WITH ND-Root DISPLAY ${'co‸'}").offered(true), null);
    assert.deepEqual(rules('BT-01-notice is is ‸').labels(), []);
    // ... nor in any of the comments of a list of notice subtypes,
    assert.equal(rules('TRUE AS ERROR R-AAA-AAA FOR BT-01-notice IN 1 // first\n// sec‸ond\n;').offered(true), null);
    assert.equal(rules('TRUE AS ERROR R-AAA-AAA FOR BT-01-notice IN 1 // first\f// sec‸ond\n;').offered(true), null);
  },
  'every item of the completion list is offered somewhere': () => {
    const offered = new Set(LIST_PLACES.flatMap((editor) => editor.offered(true).options.map(({ label, type }) => `${type} ${label}`)));
    const TYPES = { FUNCTION: 'function', KEYWORD: 'keyword', PROPERTY: 'property' };
    const missing = completionItems.map(({ kind, label }) => `${TYPES[kind]} ${label.replace(/^:/, '')}`).filter((item) => !offered.has(item));
    assert.deepEqual(missing, []);
    assert.equal(completionItems.length, 179);
    assert.equal(FUNCTIONS.length, 73);
  },
  'every word of two templates files and a rules file is offered where it stands': () => {
    const found = [...wordsIn('template', 'sample.efx'), ...wordsIn('template', 'corpus/view-templates/1.efx'),
      ...wordsIn('rules', 'corpus/validation/stage-4m.efx')];
    const missing = found.filter(({ word, editor }) => !editor.labels().includes(word)).map(({ word, editor }) => `${word} at ${editor.pos - 1}`);
    assert.deepEqual(missing, []);
    assert.equal(found.length, 1957);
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
console.log(`Completions: ${Object.keys(CHECKS).length - failures.length} of ${Object.keys(CHECKS).length} checks pass.`);
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}

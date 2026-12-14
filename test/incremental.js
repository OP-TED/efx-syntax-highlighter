// The incremental test: after an edit, an editor parses its text again reusing its earlier tree, and
// the tree must be the one a parse from scratch makes. Each version's sample is edited at random
// places, with pieces that keep it right and pieces that break it, and with pairs of edits made
// before the editor parses again, and is typed line by line at its end; and EFX-2 texts are changed
// just after a comment of each length around the parser's margin, where the parser closes a section
// on the token after the comment. All by the parser of each version's template language, as an
// editor parses (src/lexer/EditorParser.js). It reads the build in dist/, so it runs after
// `npm run build`.

import fs from 'node:fs';
import { TreeFragment } from '@lezer/common';
import { efx } from '../dist/index.js';

// How many edits are made to each sample with each set of pieces.
const EDITS = 200;

// The pieces put in: some keep a text right, some break it, as typing does.
const PIECES = {
  'pieces that keep it right': ['x', ' ', 'BT-1-Lot', '1', '\nWITH ND-Root DISPLAY more text;\n', ' and BT-2-Lot is present', '-'],
  'pieces that break it': ['${', '}', '//', '"', ';', '#{', '|', 'DISPLAY ', 'WITH ', '\n', '(', ')', '/', '@', '[', ']', '[at 1]', ':isMasked'],
};

const VERSIONS = [
  { name: 'EFX-2', version: 2, sample: 'efx2/sample.efx', broken: (text) => text.replaceAll(';', '') },
  { name: 'EFX-1', version: 1, sample: 'efx1/sample.efx', broken: (text) => text.replaceAll('}', '') },
];

/** A generator of numbers at random, always the same ones, so that a failure can be read again. */
function randomNumbers(seed) {
  let state = seed;
  return (bound) => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state % bound;
  };
}

const failures = [];
for (const { name, version, sample } of VERSIONS) {
  const { parser } = efx('template', { version }).language;
  const original = fs.readFileSync(new URL(sample, import.meta.url), 'utf8');
  const earlier = TreeFragment.addTree(parser.parse(original));
  for (const [kind, pieces] of Object.entries(PIECES)) {
    const random = randomNumbers(20261120);
    let differing = 0;
    for (let edit = 0; edit < EDITS; edit += 1) {
      const at = random(original.length);
      const piece = pieces[random(pieces.length)];
      const text = original.slice(0, at) + piece + original.slice(at);
      const change = { fromA: at, toA: at, fromB: at, toB: at + piece.length };
      const again = parser.parse(text, TreeFragment.applyChanges(earlier, [change]));
      if (again.toString() !== parser.parse(text).toString()) {
        differing += 1;
        failures.push(`${name}, ${JSON.stringify(piece)} put in at ${at}: the tree differs from a parse from scratch`);
      }
    }
    console.log(`Incremental: ${name}, ${EDITS - differing} of ${EDITS} edits with ${kind} parse as from scratch.`);
  }
}
// Edits that come one after the other before the editor parses again: each pair of edits is made on
// the earlier tree as two changes, the second after the first.
for (const { name, version, sample } of VERSIONS) {
  const { parser } = efx('template', { version }).language;
  const original = fs.readFileSync(new URL(sample, import.meta.url), 'utf8');
  const earlier = TreeFragment.addTree(parser.parse(original));
  const random = randomNumbers(20261121);
  const pieces = PIECES['pieces that break it'];
  let differing = 0;
  for (let edit = 0; edit < EDITS; edit += 1) {
    const [first, second] = [random(original.length), random(original.length)].sort((a, b) => a - b);
    const [one, two] = [pieces[random(pieces.length)], pieces[random(pieces.length)]];
    const text = original.slice(0, first) + one + original.slice(first, second) + two + original.slice(second);
    const once = TreeFragment.applyChanges(earlier, [{ fromA: first, toA: first, fromB: first, toB: first + one.length }]);
    const shifted = second + one.length;
    const twice = TreeFragment.applyChanges(once, [{ fromA: shifted, toA: shifted, fromB: shifted, toB: shifted + two.length }]);
    if (parser.parse(text, twice).toString() !== parser.parse(text).toString()) {
      differing += 1;
      failures.push(`${name}, ${JSON.stringify(one)} at ${first} then ${JSON.stringify(two)} at ${shifted}: the tree differs`);
    }
  }
  console.log(`Incremental: ${name}, ${EDITS - differing} of ${EDITS} pairs of edits made before parsing again parse as from scratch.`);
}

// A text wrong throughout, as a text being typed can be: each version's sample without the character
// that ends its lines or blocks. The parser recovers from each error, and the tree after an edit
// must still be the one a parse from scratch makes.
for (const { name, version, sample, broken } of VERSIONS) {
  const { parser } = efx('template', { version }).language;
  const original = broken(fs.readFileSync(new URL(sample, import.meta.url), 'utf8'));
  const earlier = TreeFragment.addTree(parser.parse(original));
  const random = randomNumbers(20261122);
  const pieces = Object.values(PIECES).flat();
  let differing = 0;
  for (let edit = 0; edit < EDITS; edit += 1) {
    const at = random(original.length);
    const piece = pieces[random(pieces.length)];
    const text = original.slice(0, at) + piece + original.slice(at);
    const change = { fromA: at, toA: at, fromB: at, toB: at + piece.length };
    if (parser.parse(text, TreeFragment.applyChanges(earlier, [change])).toString() !== parser.parse(text).toString()) {
      differing += 1;
      failures.push(`${name}, wrong throughout, ${JSON.stringify(piece)} put in at ${at}: the tree differs from a parse from scratch`);
    }
  }
  console.log(`Incremental: ${name}, ${EDITS - differing} of ${EDITS} edits of a text wrong throughout parse as from scratch.`);
}

// Each version's sample typed line by line at its end, as a text is written: after each line, the
// text is parsed again from the tree of the text before it.
for (const { name, version, sample } of VERSIONS) {
  const { parser } = efx('template', { version }).language;
  const original = fs.readFileSync(new URL(sample, import.meta.url), 'utf8');
  let [tree, length, lines, differing] = [parser.parse(''), 0, 0, 0];
  for (let end = original.indexOf('\n') + 1; end > 0; end = original.indexOf('\n', end) + 1) {
    const text = original.slice(0, end);
    tree = parser.parse(text, TreeFragment.applyChanges(TreeFragment.addTree(tree), [{ fromA: length, toA: length, fromB: length, toB: end }]));
    length = end;
    lines += 1;
    if (tree.toString() !== parser.parse(text).toString()) {
      differing += 1;
      failures.push(`${name}, typed up to the end of line ${lines}: the tree differs from a parse from scratch`);
    }
  }
  console.log(`Incremental: ${name}, ${lines - differing} of ${lines} lines typed at the end parse as from scratch.`);
}

// The parser closes a section on the token after its last line, which may come after a comment. A
// long main section, its last line, and a comment of each length from 20 to 30 characters, followed
// by a summary section; changed just after the comment: the summary's heading removed, a character
// of it removed, a line put in before it, the text cut there and then typed on with a line. Long, so
// that the parser reuses parts of the earlier tree, which it does not for a short text.
{
  const { parser } = efx('template').language;
  const line = 'WITH ND-Root DISPLAY more text;\n';
  const heading = '--- SUMMARY ---\n';
  const changes = [];
  for (let length = 20; length <= 30; length += 1) {
    const comment = ` // ${'c'.repeat(length - 5)}\n`;
    const original = `--- MAIN ---\n${line.repeat(300)}WITH ND-Root DISPLAY last;${comment}${heading}${line}`;
    const at = original.indexOf(heading);
    const cut = original.slice(0, at);
    changes.push(
      { what: `a comment of ${length} characters, the heading removed`, original, text: cut + original.slice(at + heading.length),
        change: { fromA: at, toA: at + heading.length, fromB: at, toB: at } },
      { what: `a comment of ${length} characters, a character of the heading removed`, original,
        text: original.slice(0, at + 1) + original.slice(at + 2), change: { fromA: at + 1, toA: at + 2, fromB: at + 1, toB: at + 1 } },
      { what: `a comment of ${length} characters, a line put in`, original, text: cut + line + original.slice(at),
        change: { fromA: at, toA: at, fromB: at, toB: at + line.length } },
      { what: `a comment of ${length} characters, the text cut there`, original, text: cut,
        change: { fromA: at, toA: original.length, fromB: at, toB: at } },
      { what: `a comment of ${length} characters at the end, a line typed on`, original: cut, text: cut + line,
        change: { fromA: at, toA: at, fromB: at, toB: at + line.length } },
    );
  }
  let differing = 0;
  for (const { what, original, text, change } of changes) {
    const again = parser.parse(text, TreeFragment.applyChanges(TreeFragment.addTree(parser.parse(original)), [change]));
    if (again.toString() !== parser.parse(text).toString()) {
      differing += 1;
      failures.push(`EFX-2, ${what}: the tree differs from a parse from scratch`);
    }
  }
  console.log(`Incremental: EFX-2, ${changes.length - differing} of ${changes.length} changes just after a comment parse as from scratch.`);
}

failures.slice(0, 10).forEach((failure) => console.error(`  ${failure}`));
if (failures.length > 0) {
  process.exitCode = 1;
}

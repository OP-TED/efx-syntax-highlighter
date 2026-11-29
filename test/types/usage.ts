// How an application written in TypeScript uses the package: each call here must compile, and each
// call marked @ts-expect-error must not, so that the types refuse what the package refuses.

import { autocompletion } from '@codemirror/autocomplete';
import type { LanguageSupport } from '@codemirror/language';
import { EditorState, type Extension } from '@codemirror/state';
import {
  efx, efxCompletions, efxDarkHighlightStyle, efxDarkTheme, efxHighlights, efxHighlightStyle, efxSymbols, efxTextMateScopes, efxTheme,
  efxWordPattern, inferEfx, type EfxCommonKind, type EfxCompletionItem, type EfxCompletionKind, type EfxCompletionList, type EfxHighlight,
  type EfxHighlightTag, type EfxKind, type EfxReading,
} from '@op-ted/efx-syntax-highlighter';

const template: LanguageSupport = efx('template');
const rules: LanguageSupport = efx('rules', { version: 2 });
const efx1: LanguageSupport = efx('bare-expression', { version: 1 });
const kind: EfxKind = 'expression';
const common: EfxCommonKind = 'template';
const version = Math.random() < 0.5 ? 1 : 2;
const chosen: LanguageSupport = efx(common, { version });
const options: { version?: 1 | 2 } = Math.random() < 0.5 ? {} : { version };
const optional: LanguageSupport = efx(common, options);
const symbols: Extension = efxSymbols.of({ fields: ['BT-01-notice', { id: 'BT-02-notice', type: 'code' }], nodes: ['ND-Root'] });
const { fields, nodes } = EditorState.create({ extensions: [efx(kind), symbols] }).facet(efxSymbols);
const ids: string[] = [...fields, ...nodes].map((entry) => (typeof entry === 'string' ? entry : entry.id));
const types: (string | undefined)[] = fields.map((entry) => (typeof entry === 'string' ? undefined : entry.type));
const extensions: Extension[] = [template, rules, efx1, chosen, optional, autocompletion(), efxTheme, efxDarkTheme];
const colours = [efxHighlightStyle.module, efxDarkHighlightStyle.module];
const highlights: EfxHighlight[] = [...efxHighlights('WITH ND-Root DISPLAY x;', 'template'),
  ...efxHighlights('{ND-Root} x', 'template', { version: 1 }), ...efxHighlights('1 + 2', common, { version })];
const tags: EfxHighlightTag[] = highlights.map(({ tag }) => tag);
const reading: EfxReading = inferEfx('WITH ND-Root DISPLAY x;');
const readingKind: 'template' | 'rules' = reading.kind;
const efx2Kind: 'template' | 'rules' = inferEfx('--- STAGE 1a ---', { version: 2 }).kind;
const efx1Kind: 'template' = inferEfx('{ND-Root} x', { version: 1 }).kind;
const keywordScope: string = efxTextMateScopes.keyword;
const offered: EfxCompletionList | null = efxCompletions('WITH ND-Root COMPUTE c', 22, 'expression',
  { explicit: true, fields: ['BT-01-notice', { id: 'BT-02-notice', type: 'code' }], nodes: ['ND-Root'] });
const items: EfxCompletionItem[] = offered?.items ?? [];
const completionKinds: EfxCompletionKind[] = items.map((item) => item.kind);
const inserts: string[] = items.map(({ insert, signatures }) => `${insert} ${signatures?.join(' ') ?? ''}`);
const efx1Offered: null = efxCompletions('{ND-Root} ${c}', 13, 'template', { version: 1 });
const chosenOffered: EfxCompletionList | null = efxCompletions('c', 1, common, { version });
const wordPatterns: RegExp[] = [efxWordPattern(), efxWordPattern({ version: 1 }), efxWordPattern({ version })];

// @ts-expect-error an unknown kind
efx('templat');
// @ts-expect-error EFX-1 has no rules files
efx('rules', { version: 1 });
// @ts-expect-error an unknown version
efx('template', { version: 3 });
// @ts-expect-error a misspelt option
efx('template', { versoin: 2 });
// @ts-expect-error an id that is not text
efxSymbols.of({ fields: [1] });
// @ts-expect-error EFX-1 has no rules files to highlight
efxHighlights('x', 'rules', { version: 1 });
// @ts-expect-error a highlight has no colour of its own
highlights[0].colour;
// @ts-expect-error plain names have no scope
efxTextMateScopes.name;
// @ts-expect-error an unknown version
inferEfx('x', { version: 3 });
// @ts-expect-error EFX-1 has no rules files to complete
efxCompletions('x', 1, 'rules', { version: 1 });
// @ts-expect-error a position is an offset, not a line and a character
efxCompletions('x', { line: 0, character: 1 }, 'template');
// @ts-expect-error an unknown version
efxWordPattern({ version: 3 });
// @ts-expect-error an item's kind is one of the kinds
const unknownKind: EfxCompletionKind = 'constant';
// @ts-expect-error an EFX-1 reading is of a template
const efx1Rules: EfxReading = { version: 1, kind: 'rules' };

export {
  chosenOffered, colours, completionKinds, efx1Kind, efx1Offered, efx1Rules, efx2Kind, extensions, ids, inserts, keywordScope,
  readingKind, tags, types, unknownKind, wordPatterns,
};

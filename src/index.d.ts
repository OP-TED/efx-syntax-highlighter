// The types of the package's public surface (index.js), for applications written in TypeScript.

import type { HighlightStyle, LanguageSupport } from '@codemirror/language';
import type { Extension, Facet } from '@codemirror/state';

/** The kinds of EFX text an editor can hold. */
export type EfxKind = 'template' | 'rules' | 'expression' | 'bare-expression';

/** The kinds of EFX text that both versions of EFX have: EFX-1 has no rules files. */
export type EfxCommonKind = Exclude<EfxKind, 'rules'>;

/** EFX support for an editor that holds one kind of EFX-2 text: its parser, the EFX colours and the completions. */
export function efx(kind: EfxKind, options?: { version?: 2 }): LanguageSupport;
/** EFX support for an editor that holds one kind of EFX-1 text: its parser and the EFX colours. */
export function efx(kind: EfxCommonKind, options: { version: 1 }): LanguageSupport;
/** EFX support for a kind of text both versions have, in a version chosen when the application runs. */
export function efx(kind: EfxCommonKind, options?: { version?: 1 | 2 }): LanguageSupport;

/** A field or node id, with its type, such as a field's type in the SDK's fields.json, shown beside the id. */
export interface EfxSymbol {
  id: string;
  type?: string;
}

/** The field and node ids an application gives the editor: ids, or ids with their type. */
export interface EfxSymbols {
  fields?: readonly (string | EfxSymbol)[];
  nodes?: readonly (string | EfxSymbol)[];
}

/**
 * The field and node ids the editor offers where the grammar takes one: `efxSymbols.of({ fields, nodes })`.
 * The ids of several such extensions add up, each entry as the application gave it.
 */
export const efxSymbols: Facet<EfxSymbols, { fields: (string | EfxSymbol)[]; nodes: (string | EfxSymbol)[] }>;

/** The EFX colours for a light background, which efx() gives the editor as its default colours. */
export const efxHighlightStyle: HighlightStyle;

/** A light look for the editor itself, which an application adds if it wants it. */
export const efxTheme: Extension;

/** The EFX colours for a dark background. efxDarkTheme already includes them. */
export const efxDarkHighlightStyle: HighlightStyle;

/**
 * A dark look for the editor itself, with the EFX colours for a dark background, which an application
 * adds instead of efxTheme on a dark screen.
 */
export const efxDarkTheme: Extension;

/** The name of a highlight tag, as efxHighlights gives it: the tags of the EFX style tables, as Lezer writes them. */
export type EfxHighlightTag =
  | 'keyword'
  | 'className'
  | 'typeName'
  | 'function(keyword)'
  | 'literal'
  | 'string'
  | 'number'
  | 'propertyName'
  | 'variableName'
  | 'function(name)'
  | 'special(name)'
  | 'special(string)'
  | 'operator'
  | 'punctuation'
  | 'bracket'
  | 'lineComment'
  | 'name';

/** A range of an EFX text that a highlight tag colours. */
export interface EfxHighlight {
  /** Where the range starts, as an offset in the text. */
  from: number;
  /** Where it ends: the offset after its last character. */
  to: number;
  /** The name of its highlight tag. */
  tag: EfxHighlightTag;
}

/** The highlighted ranges of a text of one kind of EFX-2 text, in their order, as an editor's parser reads it. */
export function efxHighlights(text: string, kind: EfxKind, options?: { version?: 2 }): EfxHighlight[];
/** The highlighted ranges of a text of one kind of EFX-1 text, in their order, as an editor's parser reads it. */
export function efxHighlights(text: string, kind: EfxCommonKind, options: { version: 1 }): EfxHighlight[];
/** The highlighted ranges of a kind of text both versions have, in a version chosen when the application runs. */
export function efxHighlights(text: string, kind: EfxCommonKind, options?: { version?: 1 | 2 }): EfxHighlight[];

/** The kind of a completion item: a word of the language, a function, a property, a field or node id, a variable. */
export type EfxCompletionKind = 'keyword' | 'function' | 'property' | 'field' | 'node' | 'variable';

/** An item offered at a position of an EFX text. */
export interface EfxCompletionItem {
  /** What the item shows: a word, a function's name, an id, or a variable with its `$`. */
  label: string;
  kind: EfxCompletionKind;
  /** The type of its value, if it has one: a function's result, a property's type, or the type given with an id. */
  type?: string;
  /** A function's signatures, each as `count(sequence TEXT_SEQUENCE) -> NUMBER`. */
  signatures?: string[];
  /**
   * The text that replaces the word, from `from` to the position: the label, or a call of a function
   * with its required parameters as fields to fill in, as CodeMirror's snippets write them: `count(${sequence})`.
   */
  insert: string;
}

/** What is offered at a position of an EFX text: the items, which replace the text from `from` to the position. */
export interface EfxCompletionList {
  /**
   * Where the word before the position starts, as an offset in the text: at its `#` where the items
   * are words that start with one, as the names of the parts of the header section (`#HEADING`).
   */
  from: number;
  items: EfxCompletionItem[];
}

/** What efxCompletions takes besides the text, the position and the kind. */
export interface EfxCompletionOptions extends EfxSymbols {
  /** Whether the completions are asked for, rather than offered while typing. */
  explicit?: boolean;
}

/**
 * What an editor holding a text of one kind of EFX-2 text would offer with its cursor at a position,
 * an offset in the text; null where it offers nothing.
 */
export function efxCompletions(text: string, position: number, kind: EfxKind,
  options?: EfxCompletionOptions & { version?: 2 }): EfxCompletionList | null;
/** EFX-1 has no completions. */
export function efxCompletions(text: string, position: number, kind: EfxCommonKind,
  options: EfxCompletionOptions & { version: 1 }): null;
/** The completions of a kind of text both versions have, in a version chosen when the application runs. */
export function efxCompletions(text: string, position: number, kind: EfxCommonKind,
  options?: EfxCompletionOptions & { version?: 1 | 2 }): EfxCompletionList | null;

/** A version of EFX and a kind of file of it: EFX-1 has no rules files. */
export type EfxReading = { version: 2; kind: 'template' | 'rules' } | { version: 1; kind: 'template' };

/**
 * The version of EFX and the kind of file that a text reads as best: the reading of its start with
 * the fewest errors, EFX-2 before EFX-1 and a template before rules on a tie.
 */
export function inferEfx(text: string): EfxReading;
/** The kind of EFX-2 file that a text reads as best, for an application that knows the text is EFX-2. */
export function inferEfx(text: string, options: { version: 2 }): EfxReading & { version: 2 };
/** An EFX-1 text is a template: EFX-1 has no rules files. */
export function inferEfx(text: string, options: { version: 1 }): EfxReading & { version: 1 };
/** The version and kind, or the kind of the version given. */
export function inferEfx(text: string, options?: { version?: 1 | 2 }): EfxReading;

/**
 * The regular expression of a word of EFX, as an editor finds the word at a position, to complete it
 * or to find it elsewhere: a name, a field id with its part, a variable with its `$`, and the start of
 * one as it is typed. A word ends where the lexer's token ends in an expression, so the versions
 * differ: in EFX-2, a dash followed by a digit goes on a name (`x-1`), as do dots (`indicator.true`);
 * in EFX-1, it does not. Where the lexer reads a name otherwise outside expressions, the word is what
 * an expression would read: the name of an asset in a label of EFX-1 with a dash before a digit, two
 * dashes or a dash at its end (`foo-1`, `foo--bar`, `foo-`: the word is `foo`); the name of a stage of
 * EFX-2 that starts with a digit or has two dashes (`1a`: no word starts at the digit, a search finds
 * `a`); and a range of notice subtypes of EFX-2 after IN (`E1-E6` is one word). The `#` of an outline
 * tag, of a shorthand label or of the name of a part of the header section of EFX-2 is not part of
 * the word (`#notice-info` gives `notice-info`, `#HEADING` gives `HEADING`), and in the name of a tag
 * the word stops at two dashes, or at a dash at its end, as in an expression (`#foo--bar` gives `foo`
 * and `bar`). The completions replace the name of a part of the header with its `#` all the same.
 */
export function efxWordPattern(options?: { version?: 1 | 2 }): RegExp;

/**
 * The TextMate scope of each highlight tag, as the package's TextMate grammars scope the tokens the
 * tag colours. The tag of plain names, name, has none.
 */
export const efxTextMateScopes: Readonly<Record<Exclude<EfxHighlightTag, 'name'>, string>>;

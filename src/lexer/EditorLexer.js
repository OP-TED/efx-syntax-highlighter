// An ANTLR lexer (AntlrLexer.js) as the tokenizer of an editor's grammar. The lexer reads the text on
// its own, from its start, as ANTLR's does (Lexing.js), whatever the parser makes of the tokens: the
// tokenizer gives the parser the token the lexer read at the parser's position. As a token depends on
// all the text before it, through the lexer's modes, a parse may reuse an earlier tree only before
// the first change to the text, and the lexer reads the parts of the document the parse reads as one
// text (EditorParser.js).
//
// A token of a type the grammar declares is that token of the grammar, or the token the grammar
// names for its type, where a rule of the grammar has the type's name. A token the lexer skips or
// hides (-> skip, -> channel(...)) is one of the grammar's skip tokens, named for each such rule. A
// type the grammar takes in no rule is listed as unused: the tokenizer gives no token there, so the
// parser reports an error, as ANTLR's parser would. A type that is neither declared nor listed is
// reported when the lexer first makes it. Where the lexer finds no token, the tokenizer gives none
// either, and the parser reports the error.
//
// Where an LR parser must see past a token to know what it is, the grammar may give the token a term
// of its own for when a given type follows it (`followedBy`): the tokenizer looks at the next token
// the lexer read, past the ones it skips or hides. Where the parser must see past a whole bracket
// after the token, the grammar may give it a term for when a bracket, then given types, follow it
// (`bracketFollowedBy`): the tokenizer looks past the bracket and those inside it, to the one that
// closes it, and gives up at a token that ends the statement. A token that holds a comment and more is given as
// its pieces (Lexing.js): the token, or blanks, before the comment; the comment; the blanks and line
// ends after it.
//
// A bare expression has no lines: in the grammar's `bare` dialect, the lexer starts in the mode of
// expressions, on top of the default one.

import { ExternalTokenizer } from '@lezer/lr';
import { AntlrLexer } from './AntlrLexer.js';
import { Lexing } from './Lexing.js';
import { currentRanges } from './ParseRanges.js';

const DEFAULT_MODE = 'DEFAULT_MODE';

/**
 * The tokenizer of a grammar for a lexer's table: `terms`, the grammar's terms;
 * `skipTokens`, the grammar's skip token for each rule the lexer skips or hides, by its name;
 * `typeTokens`, the grammar's token for each type it does not name after the type; `followedBy`, for
 * a type, the grammar's token for it when a token of another type follows, by that type;
 * `bracketFollowedBy`, for a type, the grammar's token for it (`token`) when a bracket follows it
 * (`open`, `close`: the types that open and close one; `stop`, the type that ends the statement
 * and the search), then tokens of one of the sequences of types given (`then`);
 * `unusedTypes`, the types the grammar takes in no rule; `comment`, the lexer's fragment rule of a
 * comment, and `commentToken` and `spaceToken`, the grammar's skip tokens for the comment and the
 * blanks of a token that holds one; `bare`, the dialect of a bare expression and the mode its text starts in.
 */
export function editorLexer(table, terms, options) {
  const { skipTokens, typeTokens = {}, followedBy = {}, bracketFollowedBy = {}, unusedTypes, comment, commentToken, spaceToken, bare } = options;
  const lexer = new AntlrLexer(table);
  const unused = new Set(unusedTypes);
  // The lexer's reading of each parse's input, by the input and the dialect; and the latest reading
  // of each dialect, which the next parse's reading continues where the text has not changed.
  const readings = new WeakMap();
  const latest = new Map();

  /** The lexer's reading of the input a tokenizer or a context tracker is given, for a parse stack. */
  const lexingOf = (input, stack) => {
    const isBare = bare !== undefined && stack.dialectEnabled(terms[`Dialect_${bare.dialect}`]);
    if (!readings.has(input)) {
      readings.set(input, new Map());
    }
    const byDialect = readings.get(input);
    if (!byDialect.has(isBare)) {
      const lexing = Lexing.continuing(latest.get(isBare), lexer, (from, to) => input.read(from, to), currentRanges(),
        isBare ? [DEFAULT_MODE, bare.mode] : [DEFAULT_MODE], comment);
      byDialect.set(isBare, lexing);
      latest.set(isBare, lexing);
    }
    return byDialect.get(isBare);
  };

  /** The grammar's term for a token: a term, or null for a type the grammar takes in no rule. */
  const termOf = (token) => {
    if (token.skipped || token.hidden) {
      const term = terms[skipTokens[token.rule]];
      if (term === undefined) {
        throw new Error(`The lexer skips or hides the tokens of ${token.rule}, which has no skip token in the grammar`);
      }
      return term;
    }
    if (unused.has(token.type)) {
      return null;
    }
    const term = terms[typeTokens[token.type] ?? token.type];
    if (term === undefined) {
      throw new Error(`The lexer makes tokens of type ${token.type}, which the grammar does not declare`);
    }
    return term;
  };

  /** The stretch of the token the parser takes after a stretch, past those the lexer skips or hides. */
  const nextTaken = (lexing, stretch) => {
    let next = lexing.stretchAfter(stretch);
    while (next?.token !== undefined && (next.token.skipped || next.token.hidden)) {
      next = lexing.stretchAfter(next);
    }
    return next?.token === undefined ? undefined : next;
  };

  /**
   * The grammar's token for a stretch that a bracket, then one of the sequences of types given,
   * follow, and the stretch of the last token looked at; with no token where they do not follow.
   */
  const afterBracket = (lexing, stretch) => {
    const { open, close, stop, then, token } = bracketFollowedBy[stretch.token.type] ?? {};
    if (token === undefined) {
      return { last: stretch };
    }
    let next = nextTaken(lexing, stretch);
    if (next?.token.type !== open) {
      return { last: next ?? stretch };
    }
    let depth = 1;
    while (depth > 0) {
      const seen = next;
      next = nextTaken(lexing, next);
      if (next === undefined || next.token.type === stop) {
        return { last: next ?? seen };
      }
      depth += next.token.type === open ? 1 : next.token.type === close ? -1 : 0;
    }
    let last = next;
    for (const types of then) {
      let at = next;
      const fits = types.every((type) => {
        at = nextTaken(lexing, at);
        last = at ?? last;
        return at?.token.type === type;
      });
      if (fits) {
        return { token, last: at };
      }
    }
    return { last };
  };

  /**
   * What the tokenizer gives at a position: the stretch the lexer read there, the piece of it that
   * starts there (the whole token, if it has no pieces) and the grammar's term for it; undefined
   * where the lexer read no token, or the type is one the grammar takes in no rule.
   */
  const tokenAt = (lexing, position) => {
    const { stretch, piece } = lexing.pieceAt(position) ?? {};
    if (stretch?.token === undefined) {
      return undefined;
    }
    if (piece.kind === 'comment') {
      return { stretch, piece, term: terms[commentToken] };
    }
    if (piece.kind === 'space') {
      return { stretch, piece, term: terms[spaceToken] };
    }
    const term = termOf(stretch.token);
    if (term === null) {
      return undefined;
    }
    const next = nextTaken(lexing, stretch);
    const { token: bracketed, last } = afterBracket(lexing, stretch);
    const other = bracketed ?? followedBy[stretch.token.type]?.[next?.token.type];
    // The term depends on the text up to the last token looked at.
    const end = Math.max(stretch.start + stretch.extent, last.start + last.extent);
    return { stretch, piece, term: other === undefined ? term : terms[other], end };
  };

  const lexerModes = new ExternalTokenizer((input, stack) => {
    const lexing = lexingOf(input, stack);
    const offset = lexing.offsetOf(input.pos);
    const found = tokenAt(lexing, offset);
    if (found === undefined) {
      return;
    }
    const { piece, term, end } = found;
    // The token depends on the text the lexer read to decide it.
    input.peek(end - 1 - offset);
    input.acceptToken(term, piece.end - piece.start);
  }, { contextual: true });

  /** The name of the mode the lexer is in where a parse stack stands, in the input given. */
  const modeAt = (input, stack) => {
    const lexing = lexingOf(input, stack);
    return lexing.modesAt(lexing.offsetOf(stack.pos))?.at(-1);
  };

  return { lexerModes, modeAt };
}

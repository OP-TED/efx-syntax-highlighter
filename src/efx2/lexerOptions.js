// How the editor runs the EFX-2 lexer (src/efx2/lexer.js): the grammar's tokens for the lexer's
// rules and types, kept apart from the lexer itself so that the sync can read them too, where it
// writes the TextMate grammar (scripts/sync/TextMateGrammar.js).

// The grammar's skip token for each rule the lexer skips or hides. A token of a rule that can hold a
// comment is cut into the comment and blanks (comment, below), whatever its rule's skip token.
const SKIP_TOKENS = {
  EmptyOrCommentLine: 'Comment',
  SkippedComment: 'Comment',
  SkippedWhitespace: 'space',
  LineJoining: 'space',
  CommentInTemplate: 'Comment',
  WhitespaceInFormat: 'space',
  Comment: 'Comment',
  WhitespaceInExpression: 'space',
  WhitespaceInNoticeSubtypeList: 'space',
  CommentInNoticeSubtypeList: 'Comment',
};

// The grammar's token for each type it does not name after the type: a rule of the grammar has that
// name, and holds the token, as in ANTLR's tree.
const TYPE_TOKENS = { ShorthandIndirectLabelReferenceFromContextField: 'sharpValue' };

// The grammar's token for a slash that an `@` follows: at the slash, an LR parser must know whether it
// divides or starts an attribute, which ANTLR's parser finds by looking further.
const FOLLOWED_BY = { Slash: { AtPrefix: 'AttributeSlash' } };

// The grammar's token for a field id that a bracket and a privacy property follow, as in
// BT-1-Lot[at 1]:isMasked: at the bracket, an LR parser must know whether it belongs to the field,
// for the property, or makes a predicate of the expression, which ANTLR's parser finds by looking
// further.
const BRACKET_FOLLOWED_BY = {
  FieldId: {
    open: 'OpenBracket',
    close: 'CloseBracket',
    stop: 'Semicolon',
    then: ['WasWithheld', 'IsWithheld', 'IsDisclosed', 'IsMasked'].map((property) => ['Colon', property]),
    token: 'FieldIdBeforePrivacyProperty',
  },
};

/**
 * The token types the grammar takes in no rule: words Efx.g4 never uses, the types of rules that
 * never make a token, since a rule before them always matches the same text, and EndOfLine, which
 * the lexer makes only to end a template line that lacks its semicolon, an error for both parsers.
 */
export const UNUSED_TYPES = ['Value', 'Codelist', 'Code', 'EndOfLine',
  ...['BusinessTerm', 'Field', 'Node', 'Group', 'View', 'Notice', 'Auxiliary', 'Rule', 'Expression', 'Interval',
    'Pattern'].map((name) => `AssetType${name}`),
  ...['Name', 'WhenTrue', 'WhenFalse', 'Description', 'Hint', 'Template'].map((name) => `LabelType${name}`)];

export const LEXER_OPTIONS = {
  skipTokens: SKIP_TOKENS,
  typeTokens: TYPE_TOKENS,
  followedBy: FOLLOWED_BY,
  bracketFollowedBy: BRACKET_FOLLOWED_BY,
  unusedTypes: UNUSED_TYPES,
  // Comments are a fragment of several rules: of lines, of the `;` that ends a template, of the path
  // of an include, and of expressions.
  comment: 'COMMENT',
  commentToken: 'Comment',
  spaceToken: 'space',
  bare: { dialect: 'bare', mode: 'EXPRESSION' },
};

// The table of token names: for each kind of token the EFX-2 lexer makes in the corpus, the node the
// editor's grammar uses for it, or null where the grammar has no node for it. Since P2.3 every kind,
// in template and rules files alike, is named as in the lexer. A kind missing from the table fails
// the test, so a new kind of token in the lexer is noticed.

// The kinds named the same on both sides.
const SAME_NAMES = [
  // Identifiers.
  'FieldId', 'NodeId', 'BtId', 'Identifier',
  // Punctuation and prefixes.
  'Colon', 'Pipe', 'Comma', 'Semicolon', 'Assignment', 'OpenParenthesis', 'CloseParenthesis', 'OpenBracket',
  'CloseBracket', 'Ellipsis', 'StartExpressionBlock', 'StartHyperlinkBlock', 'EndBlock', 'VariablePrefix', 'HashPrefix',
  'AtPrefix', 'FunctionPrefix',
  // Template files: lines, sections and includes.
  'Tabs', 'Spaces', 'OutlineNumber', 'AutoOutlineNumber', 'NoOutlineNumber', 'OutlineTag', 'LET', 'WITH', 'WHEN', 'UNLESS', 'MASKED', 'DISPLAY', 'OTHERWISE', 'INVOKE', 'INDEX', 'BY',
  'MainSectionHeader', 'TemplateSectionHeaderStart', 'TemplateSectionHeaderEnd', 'HeaderSectionHeader', 'Bullet',
  'HEADING', 'SUBHEADING', 'TITLE', 'COUNTRY', 'MAIN_CLASSIFICATION', 'MAIN_NATURE', 'FORM_TYPE', 'NOTICE_TYPE',
  'PUBLICATION_NUMBER', 'OJ_ISSUE', 'PUBLICATION_DATE',
  'SummarySectionHeader', 'NavigationSectionHeader', 'IncludeDirective', 'IncludePath',
  // Rules files.
  'StageHeaderStart', 'StageIdentifier', 'StageHeaderEnd', 'RuleIdentifier', 'ASSERT', 'AS', 'ERROR', 'WARNING',
  'FOR', 'IN', 'SCOPE', 'NoticeSubtype', 'IS', 'NOT', 'EMPTY', 'PRESENT', 'REPEATED', 'MODIFIED', 'ADDED',
  'REMOVED', 'VIA', 'OCCURS', 'LENGTH', 'VALUE', 'BETWEEN', 'AND', 'LIKE', 'POST', 'EVERY', 'ENDPOINT', 'Dynamic', 'CALL', 'API', 'ON', 'WARN',
  // Template text and labels.
  'FreeText', 'Whitespace', 'ShorthandFieldValueReferenceFromContextField',
  'ShorthandIndirectLabelReferenceFromContextField', 'StartLabelBlock', 'AssetType', 'LabelType', 'OtherAssetId',
  'FormatShort', 'FormatLong', 'FormatDecimals',
  // Literals.
  'IntegerLiteral', 'DecimalLiteral', 'StringLiteral', 'TRUE', 'FALSE', 'DayTimeDurationLiteral',
  'YearMonthDurationLiteral',
  // Operators.
  'Comparison', 'Plus', 'Minus', 'Star', 'Slash', 'Percent',
  // Words of expressions.
  'And', 'Or', 'Not', 'Is', 'In', 'Like', 'Present', 'Unique', 'Has', 'No', 'Duplicates', 'Every', 'Some',
  'Satisfies', 'If', 'Then', 'Else', 'For', 'Return', 'At', 'Text', 'Number', 'Indicator', 'Date', 'Time',
  'IsMasked', 'RawValue', 'PreferredLanguageText',
  // Functions.
  'ConcatFunction', 'CountFunction', 'DistinctValuesFunction', 'FormatNumberFunction', 'StartsWithFunction',
  'StringLengthFunction', 'SubstringFunction', 'SumFunction', 'ValueExceptFunction', 'ValueIntersectFunction',
  'ValueUnionFunction',
];

const TABLE = new Map(SAME_NAMES.map((name) => [name, name]));

export class Efx2TokenNames {
  /** Whether the table has a row for a kind of token. */
  static has(oracleName) {
    return TABLE.has(oracleName);
  }

  /** The editor's node for a kind of token: null when it has none, undefined when the table has no row. */
  static editorNameOf(oracleName) {
    return TABLE.get(oracleName);
  }
}

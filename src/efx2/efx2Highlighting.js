// The highlight tags of the grammar: which tag each kind of node carries, read by the parser
// (grammar/efx2.grammar, @external propSource). The colours of the tags are in src/efxTheme.js.
import { styleTags, tags as t } from "@lezer/highlight";

// The highlight tag of each kind of node of the grammar (grammar/efx2.grammar), named by the node or by
// the node and its parent (Parent/Node). A node that is not listed is plain text.
export const EFX2_STYLES = {
  // The words that start a line, a part of a line or a clause of a rule, and the headers.
  "LET WITH EVERY WHEN UNLESS MASKED OTHERWISE DISPLAY INVOKE INDEX BY COMPUTE SELECT": t.keyword,
  "ENDPOINT AT CALL API ON OnErrorClause/ERROR": t.keyword,
  "ASSERT REPORT OTHERWISE_ASSERT OTHERWISE_REPORT AS FOR IN SCOPE": t.keyword,
  // The words of the behaviours written after ASSERT.
  "IS NOT EMPTY PRESENT REPEATED MODIFIED ADDED REMOVED VIA OCCURS LENGTH VALUE BETWEEN AND LIKE": t.keyword,
  "IncludeDirective MainSectionHeader SummarySectionHeader NavigationSectionHeader HeaderSectionHeader": t.keyword,
  "StageHeaderStart StageHeaderEnd": t.keyword,
  "TemplateSectionHeaderStart TemplateSectionHeaderEnd": t.keyword,
  // The names of the parts of the header section.
  "HEADING SUBHEADING TITLE COUNTRY MAIN_CLASSIFICATION MAIN_NATURE FORM_TYPE NOTICE_TYPE PUBLICATION_NUMBER": t.className,
  "OJ_ISSUE PUBLICATION_DATE": t.className,

  // The words of expressions.
  "And Or Not Is In Like Present Empty Unique Has No Duplicates Every Some Satisfies If Then Else For Return": t.className,
  "Distinct At": t.className,
  // The words chosen from a fixed list: asset and label types, format options, field properties,
  // severities, what a failed call does, any notice type and the scope annotations.
  "AssetType LabelType FormatDecimals FormatShort FormatMedium FormatLong FormatNoUnit FormatNoFormatting": t.className,
  "PublicationDate JustificationCode JustificationDescription WasWithheld IsWithheld IsWithholdable IsDisclosed": t.className,
  "IsMasked PrivacyCode RawValue DateTimeProperty PreferredLanguage PreferredLanguageText": t.className,
  "ERROR WARNING INFO WARN REJECT ANY AnyNoticeTypes/Star PRE POST": t.className,

  // Types, with the colon after them in a declaration.
  "Text Number Indicator Date Time DateTime Duration Context Dynamic TypeDeclaration/Star": t.typeName,
  "TypedVariableInitializer/Colon DynamicVariableInitializer/Colon ContextVariableInitializer/Colon": t.typeName,
  "ParameterDeclaration/Colon ValueIterator/Colon ContextIterator/Colon": t.typeName,
  "FunctionDeclaration/Colon DynamicFunctionDeclaration/Colon": t.typeName,

  // The built-in functions.
  "BuiltInFunction/Not BuiltInFunction/Indicator BuiltInFunction/Empty BuiltInFunction/Number": t.function(t.keyword),
  "BuiltInFunction/Text BuiltInFunction/Date BuiltInFunction/Time BuiltInFunction/DateTime": t.function(t.keyword),
  "CountFunction SubstringFunction SubstringBeforeFunction SubstringAfterFunction ContainsFunction": t.function(t.keyword),
  "StartsWithFunction EndsWithFunction StringLengthFunction IndexOfSubstringFunction SumFunction": t.function(t.keyword),
  "MinFunction MaxFunction AverageFunction AbsoluteFunction RoundFunction RoundDownFunction": t.function(t.keyword),
  "RoundUpFunction YearFunction MonthFunction DayFunction HoursFunction MinutesFunction SecondsFunction": t.function(t.keyword),
  "YearsFunction MonthsFunction DaysFunction FormatNumberFunction FormatShortFunction FormatMediumFunction": t.function(t.keyword),
  "FormatLongFunction UpperCaseFunction LowerCaseFunction NormalizeSpaceFunction TrimFunction": t.function(t.keyword),
  "TrimLeftFunction TrimRightFunction PadLeftFunction PadRightFunction RepeatFunction ReplaceFunction": t.function(t.keyword),
  "ReplaceRegexFunction UrlEncodeFunction CapitalizeFirstFunction ConcatFunction StringJoinFunction": t.function(t.keyword),
  "CurrentDateFunction CurrentTimeFunction CurrentDateTimeFunction": t.function(t.keyword),
  "DayTimeDurationFunction YearMonthDurationFunction": t.function(t.keyword),
  "AddDurationFunction SubtractDurationFunction DistinctValuesFunction CountDuplicatesFunction": t.function(t.keyword),
  "GetDuplicatesFunction ValueUnionFunction ValueIntersectFunction ValueExceptFunction SequenceEqualFunction": t.function(t.keyword),
  "SubsequenceFunction IndexOfFunction PreferredLanguageFunction PreferredLanguageTextFunction": t.function(t.keyword),
  "SortFunction ReverseFunction SplitFunction": t.function(t.keyword),

  // Literals, the notice types of a rule, the path of an include and the outline markers of a template:
  // strings and numbers with the tags of their own, which are literals too, so that an editor can tell
  // them apart.
  "StringLiteral IncludePath": t.string,
  "IntegerLiteral DecimalLiteral NumericLiteral/Minus": t.number,
  "UuidV4Literal TRUE FALSE ALWAYS NEVER DateTimeLiteral DateLiteral TimeLiteral": t.literal,
  "DayTimeDurationLiteral YearMonthDurationLiteral": t.literal,
  "NoticeSubtype NoticeTypeRange/Minus OutlineNumber AutoOutlineNumber NoOutlineNumber OutlineTag Bullet": t.literal,

  // The data of a notice: fields, nodes and attributes.
  "FieldId NodeId BtId": t.propertyName,
  "AttributeReference/AtPrefix AttributeReference/Identifier": t.propertyName,
  "AttributeExpression/AtPrefix AttributeExpression/Identifier": t.propertyName,

  // Variables, and the field value and label of the context in a template.
  "VariablePrefix VariableReference/Identifier TypedVariableInitializer/Identifier": t.variableName,
  "DynamicVariableInitializer/Identifier ContextVariableInitializer/Identifier ParameterDeclaration/Identifier": t.variableName,
  "ValueIterator/Identifier ContextIterator/Identifier DictionaryDeclaration/Identifier": t.variableName,
  "ShorthandFieldValueReferenceFromContextField ShorthandIndirectLabelReferenceFromContextField": t.variableName,

  // Functions and templates that a file declares.
  "FunctionPrefix FunctionInvocation/Identifier FunctionDeclaration/Identifier": t.function(t.name),
  "DynamicFunctionDeclaration/Identifier TemplateSection/Identifier InvokeTemplate/Identifier": t.function(t.name),

  // Names of assets: asset ids in a label, codelists, flags, rules and stages.
  "OtherAssetId AssetId/AssetType AssetId/LabelType RuleIdentifier StageIdentifier": t.special(t.name),
  "CodelistReference/Identifier Flag/HashPrefix Flag/Identifier": t.special(t.name),

  // Template text.
  "FreeText OtherEscapeSequence CharacterReference NewLine": t.special(t.string),

  "Assignment Comparison Plus Minus Star Slash Percent ColonColon": t.operator,
  "OpenParenthesis CloseParenthesis OpenBracket CloseBracket Pipe Colon Ellipsis Comma Semicolon": t.punctuation,
  "AttributeReference/Slash AttributeExpression/Slash": t.punctuation,
  "StartExpressionBlock StartLabelBlock StartHyperlinkBlock EndBlock": t.bracket,
  Comment: t.lineComment,
  Identifier: t.name,
};

export const efx2Highlighting = styleTags(EFX2_STYLES);

# EFX Syntax Highlighter 0.11.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows three changes to the EFX-2 grammar of the eForms SDK: what stands in the brackets of a predicate or lookup is now read as a predicate ([TEDEFO-5445](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5445)), and a template line can choose what it displays by whether fields that can be withheld are masked, with `UNLESS MASKED` and `WHEN MASKED` ([TEDEFO-5450](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5450)), whose fields, like the field before `:wasWithheld`, `:isWithheld`, `:isDisclosed` and `:isMasked`, can have one predicate or one index ([TEDEFO-5455](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5455)). An application sets up its editor as for 0.10. Code that reads the tree must follow the changes listed below. A template written for 0.10 that puts a privacy property after a linked field property, as in `BT-1-Lot:publicationDate:isMasked`, is now shown with an error, as the SDK reads it. EFX-1 is unchanged.

### The brackets of a predicate or lookup

- In the tree, what stands in the brackets of a `PredicateOrLookupExpression` is now held in a `Predicate`, as in the brackets of a field or node context. This holds both for a condition, as in `BT-1-Lot[BT-2-Lot == 1]`, and for the key of a dictionary, as in `$labels['key']`. Code that reads the tree finds the expression one level lower. An index, as in `BT-1-Lot[at 1]`, is read as before.

### UNLESS MASKED and WHEN MASKED

- A normal line, a bulleted line, or a line of the header section other than `#HEADING` and `#SUBHEADING`, can display a template unless any of some fields is masked: `WITH BT-00-Number UNLESS MASKED BT-00-Number DISPLAY #{name}: ${BT-00-Number};`. The template has a caption and content, and nothing follows it: no `WHEN` and no `OTHERWISE`.
- A line that chooses what it displays, also a heading, can start with `WHEN MASKED`, followed by `WHEN`, `OTHERWISE` or both: `WITH BT-00-Indicator WHEN MASKED BT-00-Indicator DISPLAY #{name} WHEN BT-00-Indicator == TRUE DISPLAY #{name}: #{code|name|indicator.true};`. What follows its `DISPLAY`, if anything, is a caption, without a colon.
- `MASKED` is followed by one or more fields, separated by commas. Each field can have one predicate or one index in brackets: `UNLESS MASKED BT-500-Organization-Company[OPT-200-Organization-Company == $id], BT-1-Lot[at 1] DISPLAY …`. A second bracket, a field with a `/` before it, a property such as `:publicationDate`, a field read from a context variable, a node or anything else there is an error, as in the SDK.
- `UNLESS` and `MASKED` are coloured as the other keywords of a template line, such as `WHEN`, also in the TextMate grammars. In upper case, both are keywords in expressions too.
- The completions offer `UNLESS` where a line can take it, and `MASKED` after `UNLESS` and after the first `WHEN` of a line.
- In the tree, `UnlessMaskedTemplate` is a new alternative of `NormalLine`, `BulletedLine` and `HeaderNormalTemplate`. It holds `UNLESS`, `MASKED`, a `WithholdableFields` with a `WithholdableField` for each field (a `SimpleFieldReference`, then a `ContextBracket` if the field has a bracket), `DISPLAY`, the caption, a `Colon` and the content, with no `NormalTemplate` around them. A `ChooseNormalTemplate` or `ChooseHeadingTemplate` can start with a `WhenMaskedTemplate`, which holds `WHEN`, `MASKED`, a `WithholdableFields`, `DISPLAY` and the caption, if any.

### Privacy properties after a predicate or an index

- `:wasWithheld`, `:isWithheld`, `:isDisclosed` and `:isMasked` can follow a field with one predicate or one index, as after `MASKED`: `BT-1-Lot[BT-2-Lot == 'x']:isMasked`, `BT-1-Lot[at 1]:wasWithheld` ([TEDEFO-5455](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5455)). `:isWithholdable` and `:privacyCode` concern the field itself and take no bracket. A second bracket, or a `/` before the field, is an error there.
- These four no longer follow a linked field property: `BT-1-Lot:publicationDate:isMasked` is now an error, as in the SDK. `BT-1-Lot:publicationDate:isWithholdable` is read as before.
- After the bracket of a field, the completions offer these four and the properties of the value.
- In the tree, these four properties hold a `WithholdableField`, as after `MASKED`, in the place of a `FieldMention`.

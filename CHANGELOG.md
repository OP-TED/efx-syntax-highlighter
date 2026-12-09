# EFX Syntax Highlighter 0.11.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows two changes to the EFX-2 grammar of the eForms SDK: what stands in the brackets of a predicate or lookup is now read as a predicate ([TEDEFO-5445](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5445)), and a template line can choose what it displays by whether fields that can be withheld are masked, with `UNLESS MASKED` and `WHEN MASKED` ([TEDEFO-5450](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5450)). An application sets up its editor as for 0.10. EFX-1 is unchanged.

### The brackets of a predicate or lookup

- In the tree, what stands in the brackets of a `PredicateOrLookupExpression` is now held in a `Predicate`, as in the brackets of a field or node context. This holds both for a condition, as in `BT-1-Lot[BT-2-Lot == 1]`, and for the key of a dictionary, as in `$labels['key']`. Code that reads the tree finds the expression one level lower. An index, as in `BT-1-Lot[at 1]`, is read as before.

### UNLESS MASKED and WHEN MASKED

- A normal line, a bulleted line, or a line of the header section other than `#HEADING` and `#SUBHEADING`, can display a template unless any of some fields is masked: `WITH BT-00-Number UNLESS MASKED BT-00-Number DISPLAY #{name}: ${BT-00-Number};`. The template has a caption and content, and nothing follows it: no `WHEN` and no `OTHERWISE`.
- A line that chooses what it displays, also a heading, can start with `WHEN MASKED`, followed by `WHEN`, `OTHERWISE` or both: `WITH BT-00-Indicator WHEN MASKED BT-00-Indicator DISPLAY #{name} WHEN BT-00-Indicator == TRUE DISPLAY #{name}: #{code|name|indicator.true};`. What follows its `DISPLAY`, if anything, is a caption, without a colon.
- `MASKED` is followed by one or more field identifiers, separated by commas. Anything else there is an error, as in the SDK.
- `UNLESS` and `MASKED` are coloured as the other keywords of a template line, such as `WHEN`, also in the TextMate grammars. In upper case, both are keywords in expressions too.
- The completions offer `UNLESS` where a line can take it, and `MASKED` after `UNLESS` and after the first `WHEN` of a line.
- In the tree, `UnlessMaskedTemplate` is a new alternative of `NormalLine`, `BulletedLine` and `HeaderNormalTemplate`. It holds `UNLESS`, `MASKED`, a `WithholdableFields` with the field identifiers, `DISPLAY`, the caption, a `Colon` and the content, with no `NormalTemplate` around them. A `ChooseNormalTemplate` or `ChooseHeadingTemplate` can start with a `WhenMaskedTemplate`, which holds `WHEN`, `MASKED`, a `WithholdableFields`, `DISPLAY` and the caption, if any.

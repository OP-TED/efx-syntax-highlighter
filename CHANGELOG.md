# EFX Syntax Highlighter 0.8.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows the latest changes to the EFX-2 grammar of the eForms SDK: heading tags, and lines that display or invoke ([TEDEFO-5393](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5393)), semantic assertions in rules ([TEDEFO-5392](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5392)), the list of notice subtypes after `IN` ([TEDEFO-5379](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5379), [TEDEFO-5400](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5400)), decimal numbers ([TEDEFO-5395](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5395)), and the names of its tokens ([TEDEFO-5402](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5402)). It also makes the editor faster on long texts. An application that sets up its editor as for 0.7 needs no change, but a template written for 0.7 that uses a form that is now an error is shown with that error, as the SDK reads it. EFX-1 is unchanged.

### Heading tags

- A template line can carry a tag instead of an outline number: `#` followed by a lower-case letter and then lower-case letters, digits and hyphens, such as `#notice-info`. The line has no number, as with `#` alone, and the tag names it, for example for navigation.
- Tags are coloured as the other outline markers, in the TextMate grammars too.

### Lines that display and lines that invoke

- A template line either displays a template in each of its alternatives, or invokes a template in each of them. `WHEN … DISPLAY … OTHERWISE INVOKE …` and `WHEN … INVOKE … OTHERWISE DISPLAY …` are now errors.
- A line that invokes a template has no outline number and no tag: the invoked template is displayed in the place of the line.
- On a line that invokes a template, the completions no longer offer `OTHERWISE DISPLAY`.
- In the tree, `ChooseDisplayTemplate` and `ChooseInvokeTemplate` replace `ChooseTemplate`, `WhenBlock` and `OtherwiseBlock`, as in the SDK's grammar.

### Semantic assertions

- After `ASSERT` or `OTHERWISE ASSERT`, a rule can state what is required of its field or node in the place of an expression: `IS NOT EMPTY`, `IS NOT PRESENT`, `NOT REPEATED`, `NOT MODIFIED VIA …`, `NOT ADDED VIA …`, `NOT REMOVED VIA …`, `OCCURS …`, `LENGTH …`, `VALUE …`, `IN [...codelist]` and `LIKE '…'`.
- Their words are coloured as the other words of a rule, such as `ASSERT` and `FOR`, in the TextMate grammars too. They are written in upper case only: `is not empty` is not a semantic assertion.
- In the tree, each kind is a node of its own, named as in the SDK's grammar: `MandatoryBehaviour`, `ForbiddenBehaviour`, `NotRepeatedBehaviour`, `NotModifiedBehaviour`, `NotAddedBehaviour`, `NotRemovedBehaviour`, `LimitCountBehaviour`, `LimitSizeBehaviour`, `LimitRangeBehaviour`, `LimitValuesBehaviour` and `MatchPatternBehaviour`.

### Notice subtypes after IN

- Each notice subtype in the list after `IN` is one token, so a dash always separates the two ends of a range, in `E1-E6` as in `1-6`.
- Notice subtypes are coloured as literals, those made of digits too.
- Comments in the list are coloured as comments, as anywhere else.
- In the tree, a notice subtype is a `NoticeSubtype` node, with no child. Until now it was a `NoticeType` node that held an `IntegerLiteral` or an `Identifier`.

### Decimal numbers

- A decimal number can have any number of digits before the decimal point, as in `12.5` and `9999.99`. Until now, such a number was shown with an error.

### Token names

- The tokens in the tree are named as in the SDK's grammar, which renamed them. Keywords in upper case are named as they are written: `WITH`, `ASSERT`, `TRUE`, `OTHERWISE_ASSERT` and so on, instead of `With`, `Assert`, `True` and `OtherwiseAssert`. Code that reads the tree must use the new names.
- The colours do not change.

### Faster editing

After an edit, the editor reads again only the part of the text that the edit can change, instead of the whole text. On the SDK's largest view template, about 67 KB, parsing again after an edit takes about 10 ms instead of 45 ms, and completions take about 35 ms instead of 53 ms.

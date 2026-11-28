# EFX Syntax Highlighter 0.8.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows three changes to the EFX-2 grammar of the eForms SDK: heading tags, and lines that display or invoke ([TEDEFO-5393](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5393)), and semantic assertions in rules ([TEDEFO-5392](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5392)). It also makes the editor faster on long texts. An application that sets up its editor as for 0.7 needs no change, but a template written for 0.7 that uses a form that is now an error is shown with that error, as the SDK reads it. EFX-1 is unchanged.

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

### Faster editing

After an edit, the editor reads again only the part of the text that the edit can change, instead of the whole text. On the SDK's largest view template, about 67 KB, parsing again after an edit takes about 10 ms instead of 45 ms, and completions take about 35 ms instead of 53 ms.

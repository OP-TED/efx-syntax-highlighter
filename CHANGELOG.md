# EFX Syntax Highlighter 0.10.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows one change to the EFX-2 grammar of the eForms SDK: captions ([TEDEFO-5406](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5406)). An application sets up its editor as for 0.9. A template written for 0.9 that has more than one colon on a line without an outline marker, is now shown with an error, as the SDK reads it. EFX-1 is unchanged.

### Captions

- On a line without an outline marker, the first colon separates the caption of the template from its content: `DISPLAY #{name}: ${BT-1-Lot};`. The content may be left out: `DISPLAY #{name}:;`. A second colon on such a line is an error.
- On a heading, a line with an outline marker, every colon is text.
- A colon that is part of a word is written `\:`, as in `10\:30`.
- The word `value` alone is text, as in `DISPLAY the value is ${1};`. Until now it was shown with an error. `$value` and `#value` are read as before.
- In the tree, `NormalTemplate` and `HeadingTemplate` replace `Template`, and `DisplayNormalTemplate`, `WhenNormalTemplate`, `OtherwiseNormalTemplate` and `ChooseNormalTemplate`, with their `Heading` counterparts, replace `DisplayTemplate`, `WhenDisplayTemplate`, `OtherwiseDisplayTemplate` and `ChooseDisplayTemplate`.

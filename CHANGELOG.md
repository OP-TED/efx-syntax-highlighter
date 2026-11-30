# EFX Syntax Highlighter 0.10.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows four changes to the EFX-2 grammar of the eForms SDK: captions ([TEDEFO-5406](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5406)), the header section ([TEDEFO-5409](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5409)), `LET` for the parameters of a template ([TEDEFO-5410](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5410)) and bulleted lines ([TEDEFO-5411](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5411)). It also fixes an error that an editor could show where there is none ([TEDEFO-5420](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5420)). An application sets up its editor as for 0.9. A template written for 0.9 that uses `PARAMETERS`, or has more than one colon on a line without an outline marker, is now shown with an error, as the SDK reads it. EFX-1 is unchanged.

### Captions

- On a line without an outline marker, the first colon separates the caption of the template from its content: `DISPLAY #{name}: ${BT-1-Lot};`. The content may be left out: `DISPLAY #{name}:;`. A second colon on such a line is an error.
- On a heading, a line with an outline marker, every colon is text.
- A colon that is part of a word is written `\:`, as in `10\:30`.
- The word `value` alone is text, as in `DISPLAY the value is ${1};`. Until now it was shown with an error. `$value` and `#value` are read as before.
- In the tree, `NormalTemplate` and `HeadingTemplate` replace `Template`, and `DisplayNormalTemplate`, `WhenNormalTemplate`, `OtherwiseNormalTemplate` and `ChooseNormalTemplate`, with their `Heading` counterparts, replace `DisplayTemplate`, `WhenDisplayTemplate`, `OtherwiseDisplayTemplate` and `ChooseDisplayTemplate`. A `TemplateLine` holds a `HeadingLine`, a `BulletedLine`, a `NormalLine` or an `InvokingLine`.

### The header section

- A template file can have a `--- HEADER ---` section, which can come before or after the navigation and summary sections, in any order.
- Its lines can start with the names of its parts, each at most once and in this order: `#HEADING`, `#SUBHEADING`, `#TITLE`, `#COUNTRY`, `#MAIN-CLASSIFICATION`, `#MAIN-NATURE`, `#FORM-TYPE`, `#NOTICE-TYPE`, `#PUBLICATION-NUMBER`, `#OJ-ISSUE` and `#PUBLICATION-DATE`. Normal lines can follow them. Headings, bulleted lines and lines that invoke a template are errors there.
- The names of the parts are coloured as the other words chosen from a fixed list, such as `ERROR`; the section header as the other section headers.
- At the start of a line of the header section, the completions offer the names of the parts that can still come, as soon as their `#` is typed. The name replaces what is typed with its `#`: picking `#HEADING` after `#HE` gives `#HEADING`. Where an include directive can go, `#include` is offered too.

### LET for the parameters of a template

- The parameters of a `--- TEMPLATE ---` section are declared with `LET`, as in `LET text:$name;`. `PARAMETERS` is no longer a keyword, and is no longer offered as a completion.

### Bulleted lines

- A template line can start with a bullet, `*`, instead of an outline marker: `* WITH ND-Lot DISPLAY #{name}: ${BT-21-Lot};`. It displays a template as a line without marker does, and can have nested lines. It cannot invoke a template.
- The bullet is coloured as the outline markers.

### An error where there is none

- An editor that parses its text again after each change, as CodeMirror does, could show an error on a line that has none. It happened after a line was typed at the end of the text, or after the text was changed just after a comment, when the comment had a certain length. Such a text is now read as a parse from scratch reads it. `efxHighlights` and `efxCompletions`, which parse from scratch, were not affected, nor was the VS Code extension.

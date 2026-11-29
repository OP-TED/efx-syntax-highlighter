# EFX Syntax Highlighter 0.9.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release lets other editors, such as VS Code with the EFX extension, offer the completions of EFX that the package's editor offers. An application sets up its editor as for 0.8. In the editor, the word being completed now ends where EFX ends it, which changes what is offered in three cases: typing `x--` no longer offers words that only look alike, such as `index-of-substring`; Ctrl+Space after two minus signs and a number, as in `$x--1`, now offers what can follow, such as `and`; and Ctrl+Space after two dashes in an outline tag, as in `#foo--`, now offers `WITH`.

### Completions without an editor

**`efxCompletions(text, position, kind)`** gives what an editor holding an EFX-2 text would offer at a position: the keywords, the functions, the properties, the variables, and the field and node ids given to it. Each comes with its kind, its type where it has one, a function's signatures, and the text to insert, where a function is a call with the required parameters of its first signature to fill in.

### Words

**`efxWordPattern()`** tells what a word of EFX is, for an editor that completes the word at a position or finds it elsewhere: a name with its dashes, such as `starts-with`, a field id with its part, such as `BT-26(m)-Lot`, or a variable with its `$`. `efxWordPattern({ version: 1 })` tells the words of EFX-1.

# EFX Syntax Highlighter 0.12.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows one change to the EFX-2 grammar of the eForms SDK: a date-time type, a property and a function that give one ([TEDEFO-2051](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-2051)). An application sets up its editor as for 0.11. `date-time`, `dateTime` and `current-date-time` are now keywords in expressions, so a template named with one of them can still be declared but no longer invoked, as in the SDK. EFX-1 is unchanged.

### Date-time

- `date-time` is a type, as `date` and `time` are: `LET date-time:$moment = current-date-time();`, also as a sequence, `date-time*`. It is coloured as the other types.
- `:dateTime` is a property of a date or a time field, as in `BT-05(a)-notice:dateTime`, also after a predicate. It is coloured as the other properties.
- `current-date-time()` is a function, as `current-date()` and `current-time()` are, and takes no argument. It is coloured as the other functions.
- The completions offer all three, with the signatures of the toolkit, which also lists the functions that now take a date-time, such as `format-short`.
- In the tree, `:dateTime` makes a `DateTimeExpression`, `date-time` is a `DateTime` in a `PrimitiveType`, and the function is a `CurrentDateTimeFunction` in a `BuiltInFunction`.

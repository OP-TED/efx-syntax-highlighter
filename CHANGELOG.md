# EFX Syntax Highlighter 0.13.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows the second round of date-time changes to the EFX-2 grammar of the eForms SDK: a date-time literal, the function `date-time(text)`, and date-times in `add-duration`, `subtract-duration` and other date and time functions ([TEDEFO-5487](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5487), [TEDEFO-5489](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5489), [TEDEFO-5490](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5490)). An application sets up its editor as for 0.12. Texts written for 0.12 are read and coloured as before. EFX-1 is unchanged.

### Date-time

- A date-time can be written as a literal, with its timezone: `2026-12-17T10:00:00Z` or `2026-12-17T10:00:00+01:00`. It is coloured as the other literals. Without a timezone it is an error, as for dates and times.
- `date-time(text)` reads a date-time from a text, as `date(text)` and `time(text)` do, and is coloured as they are.
- `add-duration`, `subtract-duration`, `year`, `month`, `day`, `hours`, `minutes`, `seconds` and `text` take a date-time too. The completions show these signatures, as the toolkit lists them. Adding a duration with `+` or `-` was already read in 0.12 and is unchanged.
- In the tree, the literal is a `DateTimeLiteral` in a `Literal`, and `date-time(text)` is a `DateTime` call in a `BuiltInFunction`.

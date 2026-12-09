# EFX Syntax Highlighter 0.11.0 Release Notes

_The EFX Syntax Highlighter gives [CodeMirror 6](https://codemirror.net/) editors syntax highlighting and completions for [EFX](https://docs.ted.europa.eu/eforms/latest/efx), the expression and template language of the eForms SDK._

---

## In this release

This release follows one change to the EFX-2 grammar of the eForms SDK: what stands in the brackets of a predicate or lookup is now read as a predicate ([TEDEFO-5445](https://citnet.tech.ec.europa.eu/CITnet/jira/browse/TEDEFO-5445)). An application sets up its editor as for 0.10. Texts are read and coloured as before. EFX-1 is unchanged.

### The brackets of a predicate or lookup

- In the tree, what stands in the brackets of a `PredicateOrLookupExpression` is now held in a `Predicate`, as in the brackets of a field or node context. This holds both for a condition, as in `BT-1-Lot[BT-2-Lot == 1]`, and for the key of a dictionary, as in `$labels['key']`. Code that reads the tree finds the expression one level lower. An index, as in `BT-1-Lot[at 1]`, is read as before.

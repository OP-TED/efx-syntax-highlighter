// The toolkit's completion list (src/efx2/generated/completions.js) by word: the item offered for a word.
// A function is offered as a call where an expression can start, which is where the parser can take
// `(`: its word, then the required parameters of its first signature as fields to fill in, with all
// its signatures as information. Elsewhere its word is offered bare, as `not` and `empty` after `is`.
// The list writes a property with its colon; its word is offered after the colon. A word the list
// does not have is offered as a keyword.

export class CompletionItems {
  #byWord = new Map();

  constructor(items) {
    for (const item of items) {
      const word = item.label.replace(/^:/, '');
      this.#byWord.set(word, [...(this.#byWord.get(word) ?? []), item]);
    }
  }

  /** The item for a word, as a call when an expression can start where it goes. */
  itemFor(word, expressionStarts) {
    const items = this.#byWord.get(word) ?? [];
    const functions = items.filter(({ kind }) => kind === 'FUNCTION');
    if (expressionStarts && functions.length > 0) {
      return CompletionItems.#call(word, functions);
    }
    const item = items.find(({ kind }) => kind !== 'FUNCTION');
    const kind = item?.kind === 'PROPERTY' ? 'property' : 'keyword';
    return { label: word, kind, ...(item?.dataType === undefined ? {} : { type: item.dataType }), insert: word };
  }

  /** A call: the word, with the required parameters of its first signature as fields, as CodeMirror's snippets write them. */
  static #call(word, functions) {
    const [first] = functions;
    const fields = first.parameters.filter(({ optional }) => !optional).map(({ name }) => `\${${name}}`);
    return {
      label: word,
      kind: 'function',
      type: first.dataType,
      signatures: functions.map((item) => CompletionItems.#signature(item)),
      insert: `${word}(${fields.join(', ')})`,
    };
  }

  /** A signature as the toolkit's list writes it: `label(name TYPE, name TYPE?, name TYPE...) -> TYPE`. */
  static #signature({ label, parameters, dataType }) {
    const mark = ({ optional, variadic }) => (optional ? '?' : variadic ? '...' : '');
    const written = parameters.map((parameter) => `${parameter.name} ${parameter.dataType}${mark(parameter)}`);
    return `${label}(${written.join(', ')}) -> ${dataType}`;
  }
}

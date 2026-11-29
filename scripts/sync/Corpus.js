// The SDK's files the tests read: the EFX files the conformance test reads, its view templates and,
// in SDK 2, its rules files, kept under the SDK's folder names so that the #include paths of the
// rules files still resolve; and its fields.json, whose field and node ids the test of the word
// pattern reads (test/words.js).

const FOLDERS = ['view-templates', 'validation'];
const FIELDS = 'fields/fields.json';

export class Corpus {
  #files;

  constructor(files) {
    this.#files = files;
  }

  /**
   * The EFX files of an SDK under some of its folders, by default its view templates and rules files,
   * and its fields.json.
   */
  static async of(sdk, folders = FOLDERS) {
    const paths = (await Promise.all(folders.map((folder) => sdk.filesUnder(folder))))
      .flat().filter((path) => path.endsWith('.efx'));
    return new Corpus(new Map(await Promise.all([...paths, FIELDS].map(async (path) => [path, await sdk.read(path)]))));
  }

  /** How many EFX files it holds. */
  get size() {
    return [...this.#files.keys()].filter((path) => path.endsWith('.efx')).length;
  }

  /** The files, by their path in the SDK. */
  files() {
    return this.#files;
  }
}

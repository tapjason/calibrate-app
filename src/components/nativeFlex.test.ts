// On the iPhone, Yoga reads `flex: 1` as its own property: an explicit flex
// basis wins only when it isn't 'auto', so beside `flex: 1` a
// `flexBasis: 'auto'` leaves the basis at 0. react-native-web expands the
// shorthand and lets the longhand win, so web and Jest draw it as meant. On
// You, a label beside its value was 0 wide in TestFlight build 28
// (`SettingsRow`, app-profile §18). This scans every screen and module so the
// pattern can't come back unseen.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = join(__dirname, '..', '..');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Block and line comments out (not a URL's "://"), so a comment can name the trap. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

const AUTO_BASIS = /\bflexBasis\s*:\s*['"`]auto['"`]/;

/**
 * A file that may keep `flexBasis: 'auto'`, by its path from the repo root,
 * with the reason beside it. None today: the sweep after build 28 found only
 * SettingsRow's, now gone.
 */
const ALLOWED = new Map<string, string>([]);

const RULE =
  "flexBasis: 'auto' doesn't undo flex: 1 on the iPhone (Yoga keeps the basis at 0; web hides it). " +
  'Put `flex` only on a style with no other flex property, and size a box by its content with ' +
  'longhands, the basis left unset (`flexGrow: 0, flexShrink: 0`). See docs/app-profile.md §18.';

describe("no flexBasis: 'auto' (a basis that doesn't undo flex: 1 on the iPhone)", () => {
  const files = [...sources(join(ROOT, 'src')), ...sources(join(ROOT, 'app'))];

  it('finds the files it scans', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it('is in no screen or module', () => {
    const offenders = files
      .map((file) => relative(ROOT, file).split(sep).join('/'))
      .filter((file) => !ALLOWED.has(file))
      .filter((file) => AUTO_BASIS.test(withoutComments(readFileSync(join(ROOT, file), 'utf8'))))
      .map((file) => `${file}: ${RULE}`);
    expect(offenders).toEqual([]);
  });

  it('catches it in any quotes and spacing, and not in a comment', () => {
    const caught = (source: string) => AUTO_BASIS.test(withoutComments(source));
    expect(caught("words: { flex: 1, flexBasis: 'auto' },")).toBe(true);
    expect(caught('style={{ flexBasis:"auto" }}')).toBe(true);
    expect(caught("{ flexBasis : `auto`, flexGrow: 0 }")).toBe(true);
    expect(caught("// flexBasis: 'auto' left the label 0 wide")).toBe(false);
    expect(caught("/* not flexBasis: 'auto' */ const a = { flexBasis: 0 };")).toBe(false);
    expect(caught('{ flexBasis: 140, flexGrow: 1 }')).toBe(false);
  });
});

// One name per idea (roadmap D90, the owner, 2026-12-10): the overall number
// is "your rating", a category's number is its score, and the chart is the
// chart. Cards and share text say "Calibration rating". This scans what the
// screens and components say (comments set aside) for the old names, so one
// can't come back unnoticed.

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

/**
 * The source without its comments, on one line: block and JSX comments, then
 * line comments (not a URL's "://"), then every run of whitespace as one
 * space, so JSX text wrapped over two lines reads as it shows.
 */
function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    .replace(/\s+/g, ' ');
}

/** The old names (D90). "your score" means the overall number; a category's is "its score". */
const RETIRED = [
  /\byour calibration score\b/i,
  /\bcalibration score\b/i,
  /\bcalibration curve\b/i,
  /\byour curve\b/i,
  /\byour score\b/i,
];

describe('one name per idea (roadmap D90)', () => {
  const files = [...sources(join(ROOT, 'app')), ...sources(join(ROOT, 'src', 'components'))];

  it('finds the files it scans', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('says "rating" and "chart", never a retired name, in screens and components', () => {
    const offenders: string[] = [];
    for (const file of files) {
      const text = withoutComments(readFileSync(file, 'utf8'));
      for (const name of RETIRED) {
        const hit = name.exec(text);
        if (hit) offenders.push(`${relative(ROOT, file).split(sep).join('/')}: "${hit[0]}"`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('catches a retired name in a string, and not in a comment', () => {
    const caught = (source: string) => RETIRED.some((name) => name.test(withoutComments(source)));
    expect(caught("const a = 'It won’t count toward your score.';")).toBe(true);
    expect(caught('<Text>Your chart and badges show up once your\n  score unlocks.</Text>')).toBe(true);
    expect(caught("title: 'Your calibration curve',")).toBe(true);
    expect(caught('// "Your calibration score is unlocked" was the old title')).toBe(false);
    expect(caught('/* the calibration curve */ const url = "https://example.com";')).toBe(false);
    expect(caught("label: `your ${scope} score`")).toBe(false);
  });
});

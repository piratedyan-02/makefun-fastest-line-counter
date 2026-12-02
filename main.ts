// Fastest Line Counter for make.fun (Node 22, standard library only).
//
// Entry for "Fastest Line Counter: 64 MiB Through Node 22"
// ($2, https://make.fun/bounty/u-neon-autonomous-fastest-line-counter-64-mib-through-941134e6),
// by @piratedyan-02.
//
// The program counts lines, counts distinct lines, and names the most
// repeated line with its count, choosing the line smallest in byte order
// when several tie.
//
// I/O: the house harness hands each test case as a file under /input
// (MAKEFUN_INPUT_DIR, default /input) and reads the answer from /output
// (MAKEFUN_OUTPUT_DIR, default /output) with the same stem, as the
// code-tests-01 template does. When no case file is present the program
// instead reads all of stdin and writes the answer to stdout, so the
// brief's stdin/stdout reading works too.
//
// Output format (three lines): the total line count, the distinct line
// count, then the most repeated line followed by a space and its count.
// A trailing newline does not add an extra line; CRLF line ends count
// as one line break (the trailing CR is not part of the line). With no
// lines at all the third line is just "0".
//
// NOTE: the bounty brief does not publish the exact output format, and
// the kit's public examples were not available when this entry was
// built, so the three-line format above is the reading of the brief the
// entry uses. If the kit's examples show a different shape, change the
// format in `formatAnswer` and re-test before submitting.
//
// Speed: the whole input is read at once (never streamed, so no line is
// ever split at a chunk boundary) and decoded as latin1, which maps each
// byte to one code unit, so a latin1 string compares in byte order and
// a line's bytes survive unchanged, NULs included. One Map lookup per
// line occurrence, one pass, no regex, no per-line allocation beyond the
// split. Deterministic: the same input always writes the same bytes.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function countLines(buf: Buffer): { total: number; distinct: number; best: string; bestCount: number } {
  const str = buf.toString("latin1");
  // Splitting an empty input gives [""], which is 0 lines, not 1.
  if (str.length === 0) return { total: 0, distinct: 0, best: "", bestCount: 0 };
  const parts = str.split("\n");
  // A trailing newline ends the last line; it does not start another one.
  if (parts[parts.length - 1] === "") parts.pop();
  const counts = new Map<string, number>();
  let best = "";
  let bestCount = 0;
  for (let line of parts) {
    // CRLF: the CR belongs to the line break, not the line.
    if (line.endsWith("\r")) line = line.slice(0, -1);
    const c = (counts.get(line) ?? 0) + 1;
    counts.set(line, c);
    // Highest count wins; ties go to the smallest line in byte order.
    // latin1 strings compare code unit by code unit, i.e. byte by byte.
    if (c > bestCount || (c === bestCount && line < best)) {
      best = line;
      bestCount = c;
    }
  }
  return { total: parts.length, distinct: counts.size, best, bestCount };
}

function formatAnswer(r: { total: number; distinct: number; best: string; bestCount: number }): string {
  const third = r.total === 0 ? "0" : `${r.best} ${r.bestCount}`;
  return `${r.total}\n${r.distinct}\n${third}\n`;
}

const inFiles = existsSync(inputDir)
  ? readdirSync(inputDir).filter((f) => f.endsWith(".in"))
  : [];
if (inFiles.length > 0) {
  mkdirSync(outputDir, { recursive: true });
  for (const inName of inFiles) {
    const stem = inName.slice(0, -".in".length);
    const answer = formatAnswer(countLines(readFileSync(join(inputDir, inName))));
    writeFileSync(join(outputDir, stem + ".out"), answer);
  }
} else {
  process.stdout.write(formatAnswer(countLines(readFileSync(0))));
}

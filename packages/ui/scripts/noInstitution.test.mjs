import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * The library belongs to no institution. It is used at a university, at other universities and at
 * projects that are not institutions at all, so nothing in `packages/` may name one of them: no
 * preset, no font entry, no example colour, no "measured on <their portal>" comment. What is theirs
 * lives in their app. The owner's rule, 2026-12-03: the library is used at an institution, but it is
 * not that institution's, which is why it lives outside and stays independent (CLAUDE.md quotes it).
 *
 * Scope is `packages/` AND the repository's `docs/`. `docs/` was outside this gate while the
 * repository was private; it is public since 2026-12-14, so the directory that ships beside
 * `packages/` in the same public repository has to be watched too — a gate that guards one of the
 * two siblings is where the next note lands. Note it reads `git ls-files`: a file that is only
 * copied into place, and not yet added to the index, is invisible to it and the gate passes in
 * false (verified by mutation).
 *
 * The CHANGELOG is the one exception: it is history, and it has to say what was removed.
 * The names are built from parts so this file does not trip its own gate.
 */
const BANNED = [["u", "cu"].join("")];

const root = join(import.meta.dirname, "..", "..", "..");
const SCANNED = ["packages", "docs"];

const files = execFileSync("git", ["ls-files", "-z", ...SCANNED], { cwd: root, encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .filter((f) => !/(^|\/)CHANGELOG\.md$/.test(f))
  .filter((f) => !/\.(png|jpe?g|gif|webp|woff2?|ico)$/i.test(f))
  // A nested worktree shows up as one directory entry: read files only (see CLAUDE.md, Gotchas).
  .filter((f) => {
    try {
      return statSync(join(root, f)).isFile();
    } catch {
      return false;
    }
  });

describe("the library names no institution", () => {
  it("lists the files it checks", () => {
    expect(files.length).toBeGreaterThan(100);
  });

  for (const word of BANNED) {
    it(`no versioned file of ${SCANNED.map((d) => `${d}/`).join(" or ")} writes «${word}»`, () => {
      const pattern = new RegExp(word, "i");
      const hits = [];
      for (const f of files) {
        if (pattern.test(f)) hits.push(`${f} (file name)`);
        readFileSync(join(root, f), "utf8")
          .split("\n")
          .forEach((line, i) => {
            if (pattern.test(line)) hits.push(`${f}:${i + 1}`);
          });
      }
      expect(hits, "move it to the app that owns it, or write it neutrally").toEqual([]);
    });
  }
});

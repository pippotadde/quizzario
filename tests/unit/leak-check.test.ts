// Leak checker: 8-word phrases of the content dirs must not appear in any blob or commit message of a git history.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalize, phrasesFrom, scanRepo } from "../../dev/leak-check.mjs";

const CLI = fileURLToPath(new URL("../../dev/leak-check.mjs", import.meta.url));
const SENTENCE = "Il router inoltra il pacchetto verso la sua destinazione finale seguendo la tabella";
const TEMPLATE_PIECE = "la finestra di congestione raddoppia a ogni round trip durante lo slow start";
const ACCENTED = "la velocità della luce nel vuoto è una costante perché non dipende dall'osservatore";

const dirs: string[] = [];
const tmp = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

const write = (root: string, rel: string, text: string) => {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
};
// local identity and no signing via -c: the user's global config is never written
const git = (repo: string, ...args: string[]) => execFileSync("git", [
  "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false",
  "-c", "init.defaultBranch=main", "-c", "core.hooksPath=/dev/null", ...args,
], { cwd: repo, encoding: "utf8" }).trim();
const commit = (repo: string, message: string) => {
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "--allow-empty", "-m", message);
  return git(repo, "rev-parse", "HEAD");
};
const newRepo = () => {
  const repo = tmp("leak-repo-");
  git(repo, "init", "-q");
  write(repo, "README.md", "A study app.\n");
  commit(repo, "init");
  return repo;
};

let content: string;
let phrases: Map<string, string>;
beforeAll(() => {
  content = tmp("leak-content-");
  write(content, "reti/quiz.json", JSON.stringify([{ q: SENTENCE, answers: ["breve", ACCENTED], "una chiave lunga che non conta come testo del contenuto": 1 }]));
  write(content, "reti/course/c01.ts", `export const c = [\`${TEMPLATE_PIECE} \${x} fine\`, "corta"];\n`);
  phrases = phrasesFrom([content]);
});

describe("normalize", () => {
  test("NFC, lowercase, non-letters and non-digits split words", () => {
    expect(normalize("**Perché** l'IPv6\n— 128 bit!")).toEqual(["perché", "l", "ipv6", "128", "bit"]);
    expect(normalize("perché")).toEqual(["perché"]);
  });
});

describe("phrasesFrom", () => {
  test("8-word windows of JSON string values and TS string/template pieces, keys excluded", () => {
    const words = normalize(SENTENCE);
    expect(phrases.get(words.slice(0, 8).join(" "))).toBe(join(content, "reti/quiz.json"));
    expect(phrases.get(words.slice(-8).join(" "))).toBe(join(content, "reti/quiz.json"));
    expect(phrases.get(normalize(TEMPLATE_PIECE).slice(0, 8).join(" "))).toBe(join(content, "reti/course/c01.ts"));
    expect([...phrases.keys()].some(p => p.startsWith("una chiave lunga"))).toBe(false);
  });
});

describe("scanRepo", () => {
  test("clean repo: nothing blocked", () => {
    const repo = newRepo();
    write(repo, "src/app.ts", "export const title = \"Quizzario\";\n");
    commit(repo, "feat: app shell");
    expect(scanRepo(repo, phrases, [])).toEqual({ blocked: [], allowed: [] });
  });

  test("a sentence in an old commit, other case, line breaks and markdown: blocked with its path", () => {
    const repo = newRepo();
    const leaky = "# Notes\n\nil ROUTER **inoltra** il pacchetto verso\nla sua destinazione finale seguendo la tabella.\n";
    write(repo, "notes/leak.md", leaky);
    const old = commit(repo, "docs: notes");
    rmSync(join(repo, "notes"), { recursive: true });
    commit(repo, "docs: drop notes");
    const { blocked, allowed } = scanRepo(repo, phrases, []);
    expect(allowed).toEqual([]);
    expect(blocked).toEqual([{ path: "notes/leak.md", commit: old, phrase: normalize(SENTENCE).join(" "), source: join(content, "reti/quiz.json") }]);
  });

  test("a sentence in a commit message: blocked with path <message>", () => {
    const repo = newRepo();
    const sha = commit(repo, `fix: wording\n\n${SENTENCE}`);
    const { blocked } = scanRepo(repo, phrases, []);
    expect(blocked).toEqual([{ path: "<message>", commit: sha, phrase: normalize(SENTENCE).join(" "), source: join(content, "reti/quiz.json") }]);
  });

  test("a sentence in an annotated tag message: blocked with path <tag>, never allowed", () => {
    const repo = newRepo();
    git(repo, "tag", "-a", "v0", "-m", `release\n\n${SENTENCE}`);
    const tagSha = git(repo, "rev-parse", "v0");
    const expected = [{ path: "<tag>", commit: tagSha, phrase: normalize(SENTENCE).join(" "), source: join(content, "reti/quiz.json") }];
    expect(scanRepo(repo, phrases, []).blocked).toEqual(expected);
    expect(scanRepo(repo, phrases, ["<tag>"]).blocked).toEqual(expected);
    expect(spawnSync("node", [CLI, "--content", content, "--repo", repo], { encoding: "utf8" }).status).toBe(1);
  });

  test("a tag on a non-commit object, with a nested tag: both messages are scanned", () => {
    const repo = newRepo();
    git(repo, "tag", "-a", "inner", "-m", SENTENCE, "HEAD^{tree}");
    git(repo, "tag", "-a", "outer", "-m", "fine", "inner");
    const { blocked } = scanRepo(repo, phrases, []);
    expect(blocked.map(m => [m.path, m.commit])).toEqual([["<tag>", git(repo, "rev-parse", "inner")]]);
  });

  test("a match under an allowed prefix is allowed, not blocked", () => {
    const repo = newRepo();
    write(repo, "src/mappa/mappa.html", `<p>${TEMPLATE_PIECE}</p>\n`);
    const sha = commit(repo, "feat: mappa");
    const { blocked, allowed } = scanRepo(repo, phrases, ["src/mappa/"]);
    expect(blocked).toEqual([]);
    expect(allowed).toEqual([{ path: "src/mappa/mappa.html", commit: sha, phrase: normalize(TEMPLATE_PIECE).join(" "), source: join(content, "reti/course/c01.ts") }]);
  });

  test("the same blob under an allowed and a disallowed path: the disallowed path is blocked", () => {
    const repo = newRepo();
    write(repo, "zz/leak.txt", SENTENCE);
    write(repo, "src/ui/figures/a.txt", SENTENCE);
    const sha = commit(repo, "add copies");
    const phrase = normalize(SENTENCE).join(" ");
    const source = join(content, "reti/quiz.json");
    expect(scanRepo(repo, phrases, ["src/ui/figures/"])).toEqual({
      blocked: [{ path: "zz/leak.txt", commit: sha, phrase, source }],
      allowed: [{ path: "src/ui/figures/a.txt", commit: sha, phrase, source }],
    });
  });

  test("replace refs do not hide the original objects", () => {
    const repo = newRepo();
    write(repo, "a.txt", SENTENCE);
    const leaky = commit(repo, "add a");
    const parent = git(repo, "rev-parse", "HEAD~1");
    const clean = git(repo, "commit-tree", git(repo, "rev-parse", "HEAD~1^{tree}"), "-p", parent, "-m", "add a");
    git(repo, "replace", leaky, clean);
    const { blocked } = scanRepo(repo, phrases, []);
    expect(blocked.map(m => `${m.path}@${m.commit}`)).toEqual([`a.txt@${leaky}`]);
  });

  test("\\uXXXX escapes and HTML entities in a blob are decoded before matching", () => {
    const repo = newRepo();
    const ascii = JSON.stringify({ q: ACCENTED }).replace(/[\u0080-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
    expect(ascii).toContain("\\u00e0");
    write(repo, "data/escaped.json", ascii);
    write(repo, "page.html", `<p>${ACCENTED.replace("à", "&agrave;").replace("è", "&#232;").replace("é", "&#xe9;")}</p>`);
    commit(repo, "add escaped copies");
    const { blocked } = scanRepo(repo, phrases, []);
    expect(blocked.map(m => [m.path, m.phrase])).toEqual([
      ["data/escaped.json", normalize(ACCENTED).join(" ")],
      ["page.html", normalize(ACCENTED).join(" ")],
    ]);
  });

  test("--allow-path matches whole directories, not name prefixes", () => {
    const repo = newRepo();
    write(repo, "src/ui/figures-x/a.txt", SENTENCE);
    commit(repo, "add a");
    for (const allow of ["src/ui/figures", "src/ui/figures/"]) {
      const { blocked, allowed } = scanRepo(repo, phrases, [allow]);
      expect(blocked.map(m => m.path)).toEqual(["src/ui/figures-x/a.txt"]);
      expect(allowed).toEqual([]);
    }
  });

  test("a 7-word overlap is not a match", () => {
    const repo = newRepo();
    write(repo, "src/x.ts", "// il router inoltra il pacchetto verso la nostra altra strada\n");
    commit(repo, "feat: x");
    expect(scanRepo(repo, phrases, [])).toEqual({ blocked: [], allowed: [] });
  });
});

describe("CLI", () => {
  const run = (...args: string[]) => spawnSync("node", [CLI, ...args], { encoding: "utf8" });

  test("exit 0 on a clean repo, 1 on a leak, 2 on a usage error", () => {
    const clean = newRepo();
    expect(run("--content", content, "--repo", clean).status).toBe(0);

    const leaky = newRepo();
    write(leaky, "a.txt", SENTENCE);
    const sha = commit(leaky, "add a");
    const r = run("--content", content, "--repo", leaky);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(`a.txt@${sha}  "${normalize(SENTENCE).join(" ")}"  ← ${join(content, "reti/quiz.json")}`);

    expect(run("--content", content, "--repo", leaky, "--allow-path", "a.txt").status).toBe(0);
    expect(run("--content", content).status).toBe(2);
    expect(run("--repo", clean).status).toBe(2);
    expect(run("--content", content, "--repo", clean, "--bogus").status).toBe(2);
  }, 30_000); // six node processes, each loading the TypeScript compiler
});

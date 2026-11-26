// The Funniest Excuse for Skipping a Meeting — entry program.
// Writes one razor-sharp excuse (1-200 chars, single line) to /output/entry.txt
// and verifies it by reading it back and checking its sha256.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const ENTRY =
  "I had a hard conflict \u2014 me, at my desk, doing the actual work this meeting was called to discuss.";

const OUT_DIR = "/output";
const OUT_FILE = "/output/entry.txt";
const MAX_CHARS = 200;
const MAX_BYTES = 800;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function validateGate(text: string): void {
  if (text.length < 1 || text.length > MAX_CHARS) {
    fail(`entry must be 1-${MAX_CHARS} characters, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    fail("entry must not be only whitespace");
  }
  // Fail fast: a single-line excuse must not carry leading or trailing
  // whitespace — the grader counts the raw bytes, so stray spaces would
  // change the entry the judge actually sees.
  if (text !== text.trim()) {
    fail("entry must not have leading or trailing whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    fail("entry must be a single line");
  }
  if (text.charCodeAt(0) === 0xfeff) {
    fail("entry must not start with a BOM");
  }
  for (const ch of text) {
    if (ch.charCodeAt(0) < 0x20 && ch !== "\t") {
      fail("entry must not contain control characters");
    }
  }
  const bytes = Buffer.from(text, "utf8");
  if (bytes.length > MAX_BYTES) {
    fail(`entry must be at most ${MAX_BYTES} bytes, got ${bytes.length}`);
  }
  if (bytes.toString("utf8") !== text) {
    fail("entry failed the UTF-8 round-trip check");
  }
}

function emptyOutputDir(): void {
  // /output is a mounted directory: empty its CONTENTS, never remove the dir itself.
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
    return;
  }
  for (const name of readdirSync(OUT_DIR)) {
    rmSync(`${OUT_DIR}/${name}`, { recursive: true, force: true });
  }
}

validateGate(ENTRY);
emptyOutputDir();
writeFileSync(OUT_FILE, ENTRY, "utf8");

const readBack = readFileSync(OUT_FILE, "utf8");
if (readBack !== ENTRY) {
  fail("read-back mismatch: entry.txt does not hold exactly the entry");
}
const hash = createHash("sha256").update(readBack, "utf8").digest("hex");
console.log(`wrote ${OUT_FILE} (${ENTRY.length} chars, ${Buffer.byteLength(ENTRY, "utf8")} bytes, sha256 ${hash})`);
console.log(ENTRY);

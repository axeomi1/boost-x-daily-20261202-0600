// Boost-posts entry for make.fun bounty boost-x-daily-20261202-0600.
//
// The entry is the X posts themselves: up to 4 quote-reposts from one public
// X account (@omiliu130920), each quoting a different one of @makefunai's
// pool posts (every @makefunai post at or above floor post
// https://x.com/makefunai/status/2127530658725556464), each carrying
// make.fun / @makefunai and the play code makefun-snowdrop-stencil-cone.
// The house reads POSTS.json from the repository and each post's reposts,
// quotes and likes from X through FxTwitter; score = 2 * reposts +
// 2 * quotes + likes, summed over the posts. Nothing this program writes
// is scored.
//
// This program's only job: read POSTS.json at the repository root, check
// it is a well-formed list of 1 to 4 post addresses, and copy it byte for
// byte to the output directory so the grader's run is deterministic.
// It prints nothing on success and exits 0.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POSTS_FILE = 'POSTS.json';

function fail(message: string): never {
  console.error(`boost-x-daily-20261202-0600: ${message}`);
  process.exit(1);
}

function readPostsList(): string[] {
  let raw: Buffer;
  try {
    raw = readFileSync(join(BOT_DIR, POSTS_FILE));
  } catch (err) {
    fail(`could not read ${POSTS_FILE} from ${BOT_DIR}: ${(err as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!.toString('utf8'));
  } catch (err) {
    fail(`${POSTS_FILE} is not valid JSON: ${(err as Error).message}`);
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    fail(`${POSTS_FILE} must be an object with a "posts" list`);
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail(`${POSTS_FILE} must contain a "posts" array`);
  }
  if (posts.length < 1 || posts.length > 4) {
    fail(`${POSTS_FILE} must name 1 to 4 posts, found ${posts.length}`);
  }
  for (const [index, entry] of posts.entries()) {
    if (typeof entry !== 'string' || entry.length === 0) {
      fail(`${POSTS_FILE} posts[${index}] must be a non-empty post address string`);
    }
  }
  // One post of yours per make.fun post, and the house reads a repeated
  // address once: an exact duplicate wastes a slot and is almost always a
  // copy error, so refuse it here instead of submitting a short list.
  const seen = new Set<string>();
  for (const entry of posts as string[]) {
    if (seen.has(entry)) {
      fail(`${POSTS_FILE} names the same post address twice: ${entry}`);
    }
    seen.add(entry);
  }
  return posts as string[];
}

function main(): void {
  const posts = readPostsList();
  // Note: the placeholder address the starter ships is not a real post,
  // but it still copies through — the shape check above is the whole
  // validation, so the program never fails the run before the house
  // can read POSTS.json and refuse the placeholder itself.
  void posts;

  // --check-only validates the list and writes nothing: handy before a
  // submit, and it leaves the grader's plain `node main.ts` run untouched.
  if (process.argv.includes('--check-only')) {
    return;
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const source = join(BOT_DIR, POSTS_FILE);
  const target = join(OUTPUT_DIR, POSTS_FILE);
  let bytes: Buffer;
  try {
    bytes = readFileSync(source);
  } catch (err) {
    fail(`could not re-read ${POSTS_FILE} from ${BOT_DIR}: ${(err as Error).message}`);
  }
  try {
    writeFileSync(target, bytes!);
  } catch (err) {
    fail(`could not write ${POSTS_FILE} to ${OUTPUT_DIR}: ${(err as Error).message}`);
  }

  // Verify the copy is byte-identical, so both grader runs write the
  // same bytes: a short read after the write catches a partial write.
  const copied = readFileSync(target);
  if (!copied.equals(bytes!)) {
    fail(`copied ${POSTS_FILE} does not match the source byte for byte`);
  }
}

main();

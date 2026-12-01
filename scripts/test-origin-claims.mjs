import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { register } from 'node:module';

// Lightweight slug copy of OriginClaims (keep in sync with src/core/constants/OriginClaims.ts).
function toSlug(text) {
  if (!text) return '';
  return text.toString().toLowerCase().trim()
    .replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-').replace(/^-+/, '').replace(/-+$/, '');
}
const MADE = ['talladega', 'sonoma', 'laguna'];
function isMade(series) { return MADE.includes(toSlug(series)); }
function isAssembled(series) {
  const slug = toSlug(series);
  if (!slug || isMade(slug)) return false;
  if (slug === 'sebring-2p') return true;
  return /(^|-)2p($|-)/.test(slug) || slug.includes('two-piece') || slug.includes('twopiece');
}

const cases = [
  ['talladega', true, false],
  ['Talladega', true, false],
  ['sonoma', true, false],
  ['laguna', true, false],
  ['sebring-2p', false, true],
  ['Sebring 2P', false, true],
  ['sebring', false, false],
  ['daytona', false, false],
  ['speedway', false, false],
  ['gt01', false, false],
  ['GT.03', false, false],
];

let failed = 0;
for (const [input, made, assembled] of cases) {
  const gotMade = isMade(input);
  const gotAssembled = isAssembled(input);
  if (gotMade !== made || gotAssembled !== assembled) {
    console.error(`FAIL ${input}: made=${gotMade} assembled=${gotAssembled} expected made=${made} assembled=${assembled}`);
    failed += 1;
  }
}
if (failed) process.exit(1);
console.log(`origin-claims: ${cases.length} cases passed`);

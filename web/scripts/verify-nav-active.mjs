import { resolveNavKey } from '../src/lib/nav-active.ts';

const latestIssueId = 'issue-6';

const cases = [
  { path: '/', expected: '/weekly/current' },
  { path: '/weekly/current', expected: '/weekly/current' },
  { path: '/weekly/current/', expected: '/weekly/current' },
  { path: '/archive', expected: '/archive' },
  { path: '/archive/', expected: '/archive' },
  { path: '/weekly/issue-6', expected: '/weekly/current' },
  { path: '/weekly/issue-6/', expected: '/weekly/current' },
  { path: '/weekly/issue-1', expected: '/archive' },
  { path: '/weekly/issue-5/', expected: '/archive' },
  { path: '/article/art-c489', expected: '/weekly/current' },
  { path: '/article/art-c489/', expected: '/weekly/current' },
  {
    path: '/article/art-001/',
    context: { issueId: 'issue-1' },
    expected: '/archive',
  },
  {
    path: '/article/art-c489/',
    context: { issueId: 'issue-6' },
    expected: '/weekly/current',
  },
  {
    path: '/article/art-001/',
    context: { from: 'archive' },
    expected: '/archive',
  },
  { path: '/skills', expected: '/skills' },
  { path: '/skills/', expected: '/skills' },
  { path: '/skills/systems-thinking', expected: '/skills' },
  { path: '/skills/systems-thinking/', expected: '/skills' },
  { path: '/about', expected: '/about' },
  { path: '/about/', expected: '/about' },
  { path: '/search', expected: '/search' },
  { path: '/search/', expected: '/search' },
];

let failed = 0;
for (const item of cases) {
  const actual = resolveNavKey(item.path, latestIssueId, item.context ?? {});
  if (actual !== item.expected) {
    failed += 1;
    console.error(
      `[nav-active] ${item.path} expected ${item.expected} got ${actual}`,
    );
  }
}

const pendingLatest = resolveNavKey('/weekly/issue-6/', null);
if (pendingLatest !== null) {
  failed += 1;
  console.error('[nav-active] latest issue should stay unselected before id loads');
}

if (failed > 0) {
  console.error(`[nav-active] ${failed} case(s) failed`);
  process.exit(1);
}

console.log(`[nav-active] ${cases.length} cases passed`);

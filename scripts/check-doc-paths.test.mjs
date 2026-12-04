import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { extractCodeBlocks, findBrokenDocPaths } from './check-doc-paths.mjs'

test('planned blocks are not scanned', () => {
  const NL = String.fromCharCode(10)
  const md = [
    '# Draft',
    '```text planned',
    'node conformance/harness/l3.js --adapter anthropic',
    '```',
  ].join(NL)
  assert.deepEqual(extractCodeBlocks(md), [])

  const dir = mkdtempSync(join(tmpdir(), 'vap-docpaths-'))
  try {
    mkdirSync(join(dir, 'docs'))
    writeFileSync(join(dir, 'docs', 'DRAFT.md'), md)
    assert.deepEqual(findBrokenDocPaths(dir), [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('normal blocks with a missing path still fail', () => {
  const NL = String.fromCharCode(10)
  const dir = mkdtempSync(join(tmpdir(), 'vap-docpaths-'))
  try {
    mkdirSync(join(dir, 'docs'))
    writeFileSync(
      join(dir, 'docs', 'BAD.md'),
      ['# Bad', '```bash', 'node conformance/harness/missing.js', '```', ''].join(NL),
    )
    const problems = findBrokenDocPaths(dir)
    assert.equal(problems.length, 1)
    assert.match(problems[0], /conformance\/harness\/missing\.js/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

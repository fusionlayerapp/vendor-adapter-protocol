#!/usr/bin/env node
// CI guard (fusionlayerapp/vendor-adapter-protocol#19, #24): every repo-relative path referenced
// inside a fenced code sample in docs/*.md must exist in this repo.
// Fenced blocks with info string `text planned` (or any `<lang> planned`) are skipped so
// documented future interfaces do not fail while unimplemented.
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(here, '..')

const PATH_RE = /(?:\.\/)?[\w-]+(?:\/[\w.-]+){1,4}\.\w{1,5}\b/g

export function extractCodeBlocks(markdown) {
  const blocks = []
  const re = /```([^\u000a]*)\u000a([\s\S]*?)```/g
  let m
  while ((m = re.exec(markdown)) !== null) {
    const tokens = m[1].trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (tokens.includes('planned')) continue
    blocks.push(m[2])
  }
  return blocks
}

function docFiles(docsDir) {
  const out = []
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md')) out.push(full)
    }
  }
  if (existsSync(docsDir)) walk(docsDir)
  return out
}

export function findBrokenDocPaths(repoRoot = REPO_ROOT) {
  const problems = []
  for (const file of docFiles(join(repoRoot, 'docs'))) {
    const markdown = readFileSync(file, 'utf8')
    for (const block of extractCodeBlocks(markdown)) {
      for (const m of block.matchAll(PATH_RE)) {
        const rel = m[0].replace(/^\.\//, '')
        if (!existsSync(join(repoRoot, rel))) {
          problems.push(`${file}: references missing path "${m[0]}"`)
        }
      }
    }
  }
  return problems
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const problems = findBrokenDocPaths(REPO_ROOT)
  if (problems.length > 0) {
    console.error(`check-doc-paths: ${problems.length} broken repo-relative path(s) in docs/*.md code samples:`)
    for (const p of problems) console.error(`  - ${p}`)
    process.exit(1)
  }
  console.log('check-doc-paths: every repo-relative path in docs/*.md code samples exists.')
}

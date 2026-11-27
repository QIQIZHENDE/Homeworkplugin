/**
 * Keep the module/chapter labels in kb-src/*.json aligned with taxonomy.json.
 * Run after renaming a module or adding a chapter: node tools/sync-meta.mjs
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kbSrc = join(root, 'kb-src')
const taxonomy = JSON.parse(readFileSync(join(kbSrc, 'taxonomy.json'), 'utf8'))

const moduleById = new Map()
for (const subject of taxonomy.subjects) {
  for (const module of subject.modules) {
    moduleById.set(module.id, { subjectId: subject.id, subject: subject.name, module: module.name, chapter: module.chapter })
  }
}

let touched = 0
for (const file of readdirSync(kbSrc).filter((name) => name.endsWith('.json') && name !== 'taxonomy.json')) {
  const path = join(kbSrc, file)
  const entries = JSON.parse(readFileSync(path, 'utf8'))
  let changed = false
  for (const entry of entries) {
    const meta = moduleById.get(entry.moduleId)
    if (!meta) {
      console.error(`${file}#${entry.id}: unknown module ${entry.moduleId}`)
      process.exitCode = 1
      continue
    }
    for (const [key, value] of Object.entries({ subjectId: meta.subjectId, subject: meta.subject, module: meta.module, chapter: meta.chapter })) {
      if (entry[key] !== value) {
        entry[key] = value
        changed = true
      }
    }
  }
  if (changed) {
    writeFileSync(path, `${JSON.stringify(entries, null, 2)}\n`, 'utf8')
    touched += 1
    console.log(`updated ${file}`)
  }
}
console.log(`done, ${touched} file(s) updated`)

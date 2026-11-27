/**
 * Assemble the knowledge base and generate the two runtime artifacts:
 *
 *  - lib/kb.js     Host-side ESM data module (imported by index.js)
 *  - client.js     Browser module with the same data inlined
 *
 * Run with: node tools/build.mjs
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kbSrc = join(root, 'kb-src')
const taxonomy = JSON.parse(readFileSync(join(kbSrc, 'taxonomy.json'), 'utf8'))

const CHECKLIST = [
  '采样率、归一化频率（Nyquist=1）与单位是否写清？',
  '卷积类型（线性/循环）与序列长度是否明确？',
  'DFT 点数、补零与频率分辨率是否对得上？',
  'Z 变换/系统函数的收敛域与稳定性是否说明？',
  '数值是否由计算器得出，并做了时域与频域交叉验证？',
]

const files = readdirSync(kbSrc).filter((name) => name.endsWith('.json') && name !== 'taxonomy.json').sort()
if (files.length === 0) {
  console.error('kb-src 中没有数据文件')
  process.exit(1)
}

const problems = []
const warnings = []
const book = taxonomy.book ?? null
if (book !== null && (typeof book.title !== 'string' || typeof book.authors !== 'string')) {
  problems.push('taxonomy.book 需要 title 与 authors 字段')
}
const subjects = taxonomy.subjects.map((subject) => ({
  id: subject.id,
  name: subject.name,
  modules: subject.modules.map((module) => ({ id: module.id, name: module.name, chapter: module.chapter })),
}))
const subjectById = new Map(subjects.map((subject) => [subject.id, subject]))
const moduleById = new Map()
for (const subject of subjects) {
  for (const module of subject.modules) {
    if (typeof module.chapter !== 'string' || module.chapter.trim() === '') {
      problems.push(`模块 ${module.id} 缺少 chapter（教材章节）`)
    }
    moduleById.set(module.id, { ...module, subjectId: subject.id })
  }
}

const requiredStrings = ['id', 'subjectId', 'subject', 'moduleId', 'module', 'title', 'level', 'brief']
const requiredArrays = ['keywords', 'formulas', 'steps', 'pitfalls', 'examples']

const merged = []
const seenIds = new Set()
for (const file of files) {
  let parsed
  try {
    parsed = JSON.parse(readFileSync(join(kbSrc, file), 'utf8'))
  } catch (error) {
    problems.push(`${file}: 不是合法 JSON（${error.message}）`)
    continue
  }
  if (!Array.isArray(parsed)) {
    problems.push(`${file}: 顶层必须是数组`)
    continue
  }
  for (const entry of parsed) {
    const where = `${file}#${entry && entry.id ? entry.id : '(无 id)'}`
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      problems.push(`${where}: 条目必须是对象`)
      continue
    }
    for (const field of requiredStrings) {
      if (typeof entry[field] !== 'string' || entry[field].trim() === '') problems.push(`${where}: 字段 ${field} 必须是非空字符串`)
    }
    for (const field of requiredArrays) {
      if (!Array.isArray(entry[field])) problems.push(`${where}: 字段 ${field} 必须是数组`)
    }
    if (seenIds.has(entry.id)) problems.push(`${where}: id 重复`)
    seenIds.add(entry.id)

    const subject = subjectById.get(entry.subjectId)
    if (!subject) {
      problems.push(`${where}: 未知 subjectId ${entry.subjectId}`)
      continue
    }
    if (entry.subject !== subject.name) {
      warnings.push(`${where}: subject 由“${entry.subject}”修正为“${subject.name}”`)
      entry.subject = subject.name
    }
    const module = moduleById.get(entry.moduleId)
    if (!module || module.subjectId !== entry.subjectId) {
      problems.push(`${where}: moduleId ${entry.moduleId} 不属于 ${entry.subjectId}`)
      continue
    }
    if (entry.module !== module.name) {
      warnings.push(`${where}: module 由“${entry.module}”修正为“${module.name}”`)
      entry.module = module.name
    }
    if (entry.chapter !== module.chapter) {
      warnings.push(`${where}: chapter 由“${entry.chapter ?? '(空)'}”修正为“${module.chapter}”`)
      entry.chapter = module.chapter
    }

    if (!Array.isArray(entry.keywords) || entry.keywords.length < 1) problems.push(`${where}: keywords 至少 1 个`)
    if (Array.isArray(entry.keywords)) {
      entry.keywords = entry.keywords.map((item) => String(item).trim()).filter(Boolean)
    }
    for (const field of ['formulas', 'steps', 'pitfalls']) {
      if (!Array.isArray(entry[field])) continue
      entry[field] = entry[field].map((item) => String(item).trim()).filter(Boolean)
      if (entry[field].length === 0) problems.push(`${where}: ${field} 不能为空`)
    }
    if (!Array.isArray(entry.examples) || entry.examples.length === 0) {
      problems.push(`${where}: examples 至少 1 个`)
    } else {
      entry.examples = entry.examples.map((example) => ({
        q: String(example && example.q ? example.q : '').trim(),
        a: String(example && example.a ? example.a : '').trim(),
      }))
      if (entry.examples.some((example) => example.q === '' || example.a === '')) {
        problems.push(`${where}: 例题缺少 q 或 a`)
      }
    }

    const allText = JSON.stringify(entry)
    if (/\\[a-zA-Z]+\{/.test(allText) || allText.includes('$')) {
      warnings.push(`${where}: 含疑似 LaTeX 记号（$ 或 \\frac 之类），界面按纯文本显示`)
    }
    if (entry.brief.length > 160) warnings.push(`${where}: brief 偏长（${entry.brief.length} 字）`)
    merged.push(entry)
  }
}

if (problems.length > 0) {
  console.error(`发现 ${problems.length} 个问题：`)
  for (const problem of problems) console.error(`  - ${problem}`)
  process.exit(1)
}

const subjectOrder = new Map(subjects.map((subject, index) => [subject.id, index]))
const moduleOrder = new Map()
subjects.forEach((subject) => subject.modules.forEach((module, index) => moduleOrder.set(module.id, index)))

merged.sort((a, b) => {
  const subjectDelta = subjectOrder.get(a.subjectId) - subjectOrder.get(b.subjectId)
  if (subjectDelta !== 0) return subjectDelta
  const moduleDelta = moduleOrder.get(a.moduleId) - moduleOrder.get(b.moduleId)
  if (moduleDelta !== 0) return moduleDelta
  return a.id.localeCompare(b.id)
})

// Related entries: same module first, then the neighbouring module of the same subject.
const byModule = new Map()
for (const entry of merged) {
  const key = entry.moduleId
  if (!byModule.has(key)) byModule.set(key, [])
  byModule.get(key).push(entry)
}
for (const entry of merged) {
  const siblings = (byModule.get(entry.moduleId) || []).filter((item) => item.id !== entry.id)
  const related = siblings.slice(0, 3).map((item) => item.id)
  if (related.length < 2) {
    const subject = subjectById.get(entry.subjectId)
    const moduleIndex = subject.modules.findIndex((module) => module.id === entry.moduleId)
    for (const offset of [1, -1]) {
      const neighbour = subject.modules[moduleIndex + offset]
      if (!neighbour) continue
      for (const item of byModule.get(neighbour.id) || []) {
        if (item.id !== entry.id && !related.includes(item.id)) related.push(item.id)
        if (related.length >= 3) break
      }
      if (related.length >= 3) break
    }
  }
  entry.related = related
}

const moduleCounts = new Map()
for (const entry of merged) moduleCounts.set(entry.moduleId, (moduleCounts.get(entry.moduleId) ?? 0) + 1)
for (const module of moduleById.values()) {
  const count = moduleCounts.get(module.id) ?? 0
  if (count === 0) warnings.push(`模块 ${module.id} ${module.name} 没有条目`)
}

const stats = {
  subjects: subjects.length,
  modules: moduleById.size,
  entries: merged.length,
}

/* ---------------------------------------------------------------- */
/* host data module                                                 */
/* ---------------------------------------------------------------- */

const hostData = `/**
 * Generated by tools/build.mjs from kb-src/*.json. Do not edit by hand.
 */

export const BOOK = ${JSON.stringify(book, null, 2)}

export const SUBJECTS = ${JSON.stringify(subjects, null, 2)}

export const ENTRIES = ${JSON.stringify(merged, null, 2)}

export const STATS = ${JSON.stringify(stats, null, 2)}
`
writeFileSync(join(root, 'lib', 'kb.js'), hostData, 'utf8')

/* ---------------------------------------------------------------- */
/* client module                                                    */
/* ---------------------------------------------------------------- */

const payload = {
  book,
  subjects,
  entries: merged.map((entry) => ({
    id: entry.id,
    subjectId: entry.subjectId,
    subject: entry.subject,
    moduleId: entry.moduleId,
    module: entry.module,
    chapter: entry.chapter,
    title: entry.title,
    keywords: entry.keywords,
    brief: entry.brief,
    formulas: entry.formulas,
    steps: entry.steps,
    pitfalls: entry.pitfalls,
    examples: entry.examples,
    related: entry.related,
  })),
  stats,
  checklist: CHECKLIST,
}

const template = readFileSync(join(root, 'src', 'client.template.js'), 'utf8')
if (!template.includes('__KB_DATA__')) {
  console.error('src/client.template.js 缺少 __KB_DATA__ 占位符')
  process.exit(1)
}
const client = template.replace('__KB_DATA__', JSON.stringify(payload))
writeFileSync(join(root, 'client.js'), client, 'utf8')

/* ---------------------------------------------------------------- */

console.log(`subjects: ${stats.subjects}`)
console.log(`modules : ${stats.modules}`)
console.log(`entries : ${stats.entries}`)
for (const subject of subjects) {
  const counts = subject.modules.map((module) => moduleCounts.get(module.id) ?? 0)
  console.log(`- ${subject.name}（${subject.id}）：${counts.join(',')}`)
}
if (warnings.length > 0) {
  console.log(`\nwarnings (${warnings.length}):`)
  for (const warning of warnings) console.log(`  - ${warning}`)
}
console.log(`\nwrote lib/kb.js (${(hostData.length / 1024).toFixed(1)} KiB) and client.js (${(client.length / 1024).toFixed(1)} KiB)`)

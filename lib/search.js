/**
 * Keyword retrieval over the bundled engineering knowledge base.
 *
 * The knowledge base is small enough to scan linearly, so retrieval is a
 * weighted substring match over titles, keywords, module names, formulas and
 * steps. Chinese queries are also split into character bigrams so a query like
 * "节点电压法怎么列" still matches "节点电压法".
 */

const CJK = /[\u3400-\u9fff]/

const FIELD_WEIGHTS = [
  ['title', 12],
  ['keywords', 9],
  ['module', 6],
  ['chapter', 5],
  ['subject', 4],
  ['brief', 3],
  ['formulas', 2.5],
  ['steps', 2],
  ['pitfalls', 2],
  ['examples', 1],
]

/** Lowercase and strip punctuation that never carries meaning in a query. */
function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\s,，。.;；:：、!！?？"'“”‘’()（）[\]【】{}<>《》/\\|+*=~`^_—-]+/g, ' ')
    .trim()
}

/** Split one normalized query into searchable terms with specificity weights. */
function weightedTerms(query) {
  const normalized = normalize(query)
  if (normalized === '') return []
  const weights = new Map()
  for (const raw of normalized.split(' ')) {
    const term = raw.trim()
    if (term.length === 0) continue
    weights.set(term, 1)
    if (CJK.test(term) && term.length > 2) {
      for (let index = 0; index + 1 < term.length; index += 1) {
        const bigram = term.slice(index, index + 2)
        if (bigram.trim().length === 2 && !weights.has(bigram)) weights.set(bigram, 0.45)
      }
    }
  }
  return [...weights.entries()].map(([term, weight]) => ({ term, weight }))
}

/** Split one normalized query into searchable term strings. */
export function queryTerms(query) {
  return weightedTerms(query).map(({ term }) => term)
}

/** Flatten the searchable fields of an entry into weighted text blocks. */
function fieldText(entry, field) {
  const value = entry[field]
  if (value === undefined || value === null) return ''
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object') return `${item.q ?? ''} ${item.a ?? ''}`
        return String(item)
      })
      .join(' ')
  }
  return String(value)
}

/** Best matching fragment around the first term hit, for result previews. */
function snippetOf(entry, terms) {
  const blocks = [
    entry.brief ?? '',
    ...(entry.formulas ?? []),
    ...(entry.steps ?? []),
    ...(entry.pitfalls ?? []),
  ]
  for (const block of blocks) {
    const text = String(block)
    const lower = text.toLowerCase()
    if (terms.some((term) => lower.includes(term))) {
      return text.length > 120 ? `${text.slice(0, 118)}…` : text
    }
  }
  const brief = String(entry.brief ?? '')
  return brief.length > 120 ? `${brief.slice(0, 118)}…` : brief
}

/**
 * Score every entry against the query and return the best matches.
 *
 * @param entries flat knowledge-base entries
 * @param query user query; may contain Chinese, English or symbols
 * @param options.subject optional subject id or display name filter
 * @param options.limit maximum number of matches (default 4)
 */
export function searchEntries(entries, query, options = {}) {
  const weighted = weightedTerms(query)
  const terms = weighted.map(({ term }) => term)
  const limit = Math.min(Math.max(Number(options.limit ?? 4) || 4, 1), 12)
  const subject = options.subject ? normalize(options.subject) : ''

  const scored = []
  for (const entry of entries) {
    if (subject !== '') {
      const subjectText = normalize(`${entry.subjectId} ${entry.subject}`)
      if (!subjectText.includes(subject)) continue
    }
    let score = 0
    const matched = new Set()
    for (const { term, weight: termWeight } of weighted) {
      for (const [field, weight] of FIELD_WEIGHTS) {
        const text = fieldText(entry, field).toLowerCase()
        if (text.length === 0 || !text.includes(term)) continue
        // Longer terms are more specific; multi-hit fields score once per term.
        const lengthBonus = 1 + Math.min(term.length, 8) / 10
        score += termWeight * weight * lengthBonus
        matched.add(field)
      }
    }
    if (score <= 0) continue
    if (matched.has('title')) score += 6
    if (matched.has('keywords')) score += 3
    scored.push({ entry, score, matched: [...matched] })
  }

  scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
  return {
    total: scored.length,
    terms,
    hits: scored.slice(0, limit).map(({ entry, score, matched }) => ({
      id: entry.id,
      title: entry.title,
      subject: entry.subject,
      module: entry.module,
      chapter: entry.chapter ?? '',
      brief: entry.brief,
      formulas: (entry.formulas ?? []).slice(0, 3),
      snippet: snippetOf(entry, terms),
      score: Math.round(score * 10) / 10,
      matched,
    })),
  }
}

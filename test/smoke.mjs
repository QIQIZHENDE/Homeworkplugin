/**
 * Smoke tests for the homework assistant bundle. Runs without DSH:
 * node test/smoke.mjs
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { SUBJECTS, ENTRIES, STATS, BOOK } = await import('../lib/kb.js')
const { searchEntries } = await import('../lib/search.js')
const {
  runCompute, evaluateExpression, compareExpressions, polynomialRoots,
  solveLinearSystem, determinant, inverseMatrix, summarize, convertUnit, formatNumber,
} = await import('../lib/compute.js')

let passed = 0
function check(name, fn) {
  try {
    fn()
    passed += 1
    console.log(`ok   ${name}`)
  } catch (error) {
    console.error(`FAIL ${name}: ${error.message}`)
    process.exitCode = 1
  }
}

check('linear and circular convolution', () => {
  const linear = runCompute({ op: 'conv', x: [1, 2, 3], h: [1, 1] })
  assert.ok(linear.result.includes('[1, 3, 5, 3]'), linear.result)
  const circular = runCompute({ op: 'conv', x: [1, 2, 3], h: [1, 1], mode: 'circular', n: 3 })
  assert.ok(circular.result.includes('[4, 3, 5]'), circular.result)
})
check('DFT of two-point sequence', () => {
  const result = runCompute({ op: 'dft', x: [1, 1], n: 4 })
  assert.ok(result.result.includes('X[0] = 2'), result.result)
  assert.ok(result.result.includes('X[1] = 1 - 1j'), result.result)
  assert.ok(result.result.includes('X[2] = 0'), result.result)
})
check('IDFT round trip', () => {
  const result = runCompute({ op: 'dft', x: [2, 0, 0, 0], n: 4, inverse: true })
  assert.ok(result.result.includes('x[0] = 0.5'), result.result)
})

/* data integrity ---------------------------------------------------- */
check('DSP-only knowledge base', () => {
  assert.equal(STATS.subjects, 1)
  assert.equal(SUBJECTS[0].id, 'dsp')
  assert.equal(STATS.modules, 15)
  assert.ok(STATS.entries >= 60, `entries: ${STATS.entries}`)
  assert.ok(BOOK && BOOK.title.includes('数字信号处理'), 'textbook metadata missing')
})
check('every module maps to a textbook chapter', () => {
  for (const subject of SUBJECTS) {
    for (const module of subject.modules) {
      assert.ok(typeof module.chapter === 'string' && module.chapter.length > 0, `${module.id} chapter`)
    }
  }
})
check('every entry is complete', () => {
  for (const entry of ENTRIES) {
    assert.equal(entry.subjectId, 'dsp')
    for (const field of ['id', 'subjectId', 'subject', 'moduleId', 'module', 'chapter', 'title', 'brief']) {
      assert.ok(typeof entry[field] === 'string' && entry[field].length > 0, `${entry.id} ${field}`)
    }
    assert.ok(entry.formulas.length > 0, `${entry.id} formulas`)
    assert.ok(entry.steps.length >= 3, `${entry.id} steps`)
    assert.ok(entry.pitfalls.length >= 2, `${entry.id} pitfalls`)
    assert.ok(entry.examples.length >= 1, `${entry.id} examples`)
    assert.ok(entry.related.length >= 1, `${entry.id} related`)
    assert.ok(!JSON.stringify(entry).includes('$'), `${entry.id} latex`)
  }
})
check('ids are unique', () => {
  assert.equal(new Set(ENTRIES.map((entry) => entry.id)).size, ENTRIES.length)
})
check('every module has at least three entries', () => {
  for (const subject of SUBJECTS) {
    for (const module of subject.modules) {
      const count = ENTRIES.filter((entry) => entry.subjectId === subject.id && entry.moduleId === module.id).length
      assert.ok(count >= 3, `${module.id} ${module.name} has ${count}`)
    }
  }
})

/* retrieval --------------------------------------------------------- */
const queries = [
  ['双线性变换 预畸变', 'dsp-04'],
  ['窗函数 主瓣 旁瓣', 'dsp-03'],
  ['多速率 抽取 混叠', 'dsp-10'],
  ['LMS 步长', 'dsp-12'],
  ['Welch 功率谱', 'dsp-11'],
  ['倒谱', 'dsp-13'],
  ['MATLAB fir1', 'dsp-14'],
  ['DFT 共轭对称', 'dsp-02'],
  ['Z变换 收敛域', 'dsp-08'],
  ['采样定理 混叠', 'dsp-09'],
]
for (const [query, expected] of queries) {
  check(`search "${query}" finds ${expected}`, () => {
    const result = searchEntries(ENTRIES, query, { limit: 6 })
    assert.ok(result.total > 0, 'no hits')
    assert.ok(result.hits.some((hit) => hit.id.startsWith(`${expected}-`)), `hits: ${result.hits.map((hit) => hit.id).join(',')}`)
  })
}
check('search respects subject filter', () => {
  const result = searchEntries(ENTRIES, '滤波器', { subject: 'dsp', limit: 8 })
  assert.ok(result.hits.length > 0)
  assert.ok(result.hits.every((hit) => hit.id.startsWith('dsp-')))
})
check('unknown query returns nothing', () => {
  const result = searchEntries(ENTRIES, 'zzzzqqqq', { limit: 4 })
  assert.equal(result.total, 0)
})

check('search by textbook chapter', () => {
  const result = searchEntries(ENTRIES, '第6章', { limit: 5 })
  assert.ok(result.hits.length > 0)
  assert.ok(result.hits[0].id.startsWith('dsp-04-'), `first hit: ${result.hits[0].id}`)
  assert.ok(result.hits[0].chapter.includes('第6章'))
})

/* compute ----------------------------------------------------------- */
check('eval arithmetic precedence', () => {
  assert.equal(formatNumber(evaluateExpression('2+3*4^2')), '50')
})
check('eval functions and constants', () => {
  assert.ok(Math.abs(evaluateExpression('sin(pi/6)') - 0.5) < 1e-12)
  assert.ok(Math.abs(evaluateExpression('sin(30)', {}, 'deg') - 0.5) < 1e-12)
  assert.ok(Math.abs(evaluateExpression('ln(e^3)') - 3) < 1e-12)
})
check('eval with variables', () => {
  assert.equal(formatNumber(evaluateExpression('U/R', { U: 12, R: 6 })), '2')
})
check('eval rejects invalid input', () => {
  assert.throws(() => evaluateExpression('1/0'))
  assert.throws(() => evaluateExpression('foo(2)'))
  assert.throws(() => evaluateExpression('('))
})
check('compare expressions', () => {
  assert.equal(compareExpressions('2+2', '4').equal, true)
  assert.equal(compareExpressions('1/3', '0.333').equal, false)
})
check('quadratic roots', () => {
  const result = polynomialRoots([1, -3, 2])
  assert.deepEqual(result.real.map((value) => Math.round(value * 1e9) / 1e9), [1, 2])
})
check('complex roots', () => {
  const result = polynomialRoots([1, 0, 1])
  assert.equal(result.real.length, 0)
  assert.equal(result.complex.length, 2)
  assert.ok(Math.abs(result.complex[0].im - 1) < 1e-9)
})
check('cubic roots', () => {
  const result = polynomialRoots([1, -6, 11, -6])
  assert.equal(result.real.length, 3)
  assert.deepEqual(result.real.map((value) => Math.round(value * 1e6) / 1e6), [1, 2, 3])
})
check('linear solve and residual', () => {
  const result = solveLinearSystem([[2, 1], [1, 3]], [3, 5])
  assert.equal(result.singular, false)
  assert.ok(Math.abs(result.solution[0] - 0.8) < 1e-12)
  assert.ok(Math.abs(result.solution[1] - 1.4) < 1e-12)
})
check('singular matrix reported', () => {
  const result = solveLinearSystem([[1, 2], [2, 4]], [1, 2])
  assert.equal(result.singular, true)
})
check('determinant and inverse', () => {
  assert.equal(determinant([[1, 2], [3, 4]]).determinant, -2)
  const inverse = inverseMatrix([[4, 7], [2, 6]])
  assert.ok(Math.abs(inverse[0][0] - 0.6) < 1e-12)
  assert.ok(Math.abs(inverse[0][1] + 0.7) < 1e-12)
})
check('statistics', () => {
  const summary = summarize([1, 2, 3, 4])
  assert.equal(summary.mean, 2.5)
  assert.equal(summary.median, 2.5)
  assert.ok(Math.abs(summary.stdSample - Math.sqrt(5 / 3)) < 1e-12)
})
check('unit conversion', () => {
  assert.equal(convertUnit(1, 'km', 'm').result, 1000)
  assert.equal(convertUnit(25, '°C', 'F').result, 77)
  assert.equal(convertUnit(3, 'kΩ', 'ohm').result, 3000)
  assert.ok(Math.abs(convertUnit(100, 'uF', 'F').result - 1e-4) < 1e-18)
})
check('coulomb is not celsius', () => {
  assert.equal(convertUnit(5, 'C', 'mC').result, 5000)
})
check('incompatible units rejected', () => {
  assert.throws(() => convertUnit(1, 'kg', 'm'))
})

/* compute tool output ----------------------------------------------- */
check('runCompute eval returns checks', () => {
  const result = runCompute({ op: 'eval', expression: '1/3' })
  assert.ok(result.result.includes('0.333333333333'))
  assert.equal(result.checks.length, 1)
})
check('runCompute linsolve includes residual check', () => {
  const result = runCompute({ op: 'linsolve', matrix: [[2, 1], [1, 3]], vector: [3, 5] })
  assert.ok(result.checks[0].includes('残差'))
})
check('runCompute unknown op fails', () => {
  assert.throws(() => runCompute({ op: 'nope' }))
})

/* generated client syntax ------------------------------------------- */
check('client.js parses', () => {
  const source = readFileSync(resolve(root, 'client.js'), 'utf8')
  assert.ok(source.includes('__ModuleLoader__'))
  assert.ok(!source.includes('__KB_DATA__'))
  new Function(source) // syntax check only; the loader global is not executed
})

check('client module registers slots and dictionaries', () => {
  const source = readFileSync(resolve(root, 'client.js'), 'utf8')
  let captured = null
  globalThis.window = {
    __ModuleLoader__: {
      load(spec) { captured = spec },
    },
  }
  new Function(source)()
  assert.ok(captured, 'module loader was not called')
  assert.equal(captured.id, '@local/homework-assistant')

  const ReactStub = {
    createElement: () => null,
    Fragment: {},
    useSyncExternalStore: () => undefined,
    useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
    useCallback: (fn) => fn,
  }
  const face = captured.factory((name) => {
    if (name === 'react') return ReactStub
    throw new Error(`unexpected require(${name})`)
  })
  assert.deepEqual(face.inject, ['slots', 'locale'])

  const slots = []
  const dicts = []
  face.apply({
    locale: {
      register(ns, locale, dict) {
        dicts.push([ns, locale])
        for (const value of Object.values(dict)) assert.equal(typeof value, 'string', `${ns}.${locale} has a non-string value`)
        return () => {}
      },
      subscribe: () => () => {},
      getSnapshot: () => ({ active: 'zh', revision: 1 }),
      bind: () => (key) => key,
    },
    effect: (fn) => fn(),
    slots: {
      inject: (key, callback) => callback(),
      register: (options, component) => {
        slots.push([options.name, options.id, typeof component])
        return () => {}
      },
    },
  })
  assert.deepEqual(dicts.sort(), [['homework-assistant', 'en'], ['homework-assistant', 'zh']])
  assert.ok(slots.some(([name]) => name === 'sidebar.footer.action'), 'footer action not registered')
  assert.ok(slots.some(([name]) => name === 'shell.overlay'), 'overlay panel not registered')
})

console.log(`\n${passed} checks passed${process.exitCode ? ', some failed' : ''}`)

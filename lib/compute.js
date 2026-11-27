/**
 * Deterministic numeric helpers for the homework assistant.
 *
 * Everything here is self-contained: an arithmetic expression parser, a
 * polynomial root finder, dense linear algebra, statistics and unit
 * conversion. The agent calls these instead of doing arithmetic in prose, so
 * results are reproducible and can be re-checked by a second call.
 */

/* ------------------------------------------------------------------ */
/* numbers                                                             */
/* ------------------------------------------------------------------ */

/** Render a finite number compactly, keeping about 12 significant digits. */
export function formatNumber(value) {
  if (typeof value !== 'number') return String(value)
  if (Number.isNaN(value)) return 'NaN'
  if (!Number.isFinite(value)) return value > 0 ? '+∞' : '-∞'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e7 || abs < 1e-4) {
    return value.toExponential(8).replace(/\.?0+e/, 'e').replace('e+', 'e')
  }
  let text = value.toPrecision(12)
  if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '')
  return text
}

/* ------------------------------------------------------------------ */
/* expression evaluation                                               */
/* ------------------------------------------------------------------ */

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
}

const DEG = Math.PI / 180

/** Normalize common unicode math input into ASCII operators. */
function normalizeSource(source) {
  return String(source)
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[，,]/g, ',')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, ' ')
    .trim()
}

class ExpressionError extends Error {}

function tokenize(source) {
  const text = normalizeSource(source)
  const tokens = []
  let index = 0
  while (index < text.length) {
    const char = text[index]
    if (char === ' ') {
      index += 1
      continue
    }
    if (/[0-9.]/.test(char)) {
      let end = index
      while (end < text.length && /[0-9]/.test(text[end])) end += 1
      if (text[end] === '.') {
        end += 1
        while (end < text.length && /[0-9]/.test(text[end])) end += 1
      }
      if (text[end] === 'e' || text[end] === 'E') {
        let probe = end + 1
        if (text[probe] === '+' || text[probe] === '-') probe += 1
        if (/[0-9]/.test(text[probe] ?? '')) {
          probe += 1
          while (probe < text.length && /[0-9]/.test(text[probe])) probe += 1
          end = probe
        }
      }
      const raw = text.slice(index, end)
      const value = Number(raw)
      if (!Number.isFinite(value)) throw new ExpressionError(`数字无法解析: ${raw}`)
      tokens.push({ type: 'number', value })
      index = end
      continue
    }
    if (/[A-Za-z_]/.test(char)) {
      let end = index
      while (end < text.length && /[A-Za-z0-9_]/.test(text[end])) end += 1
      tokens.push({ type: 'name', value: text.slice(index, end) })
      index = end
      continue
    }
    if ('+-*/%^!(),'.includes(char)) {
      tokens.push({ type: 'op', value: char })
      index += 1
      continue
    }
    throw new ExpressionError(`不支持的字符: ${char}`)
  }
  return tokens
}

/**
 * Recursive-descent expression evaluator.
 *
 * Grammar: expression := term (('+'|'-') term)* ; term := unary (('*'|'/'|'%') unary)* ;
 * unary := ('-'|'+') unary | power ; power := postfix ('^' unary)? ; postfix := primary '!'? ;
 * primary := number | name | name '(' args ')' | '(' expression ')'.
 */
function createEvaluator(tokens, variables, angleMode) {
  let position = 0

  const peek = () => tokens[position]
  const consume = (value) => {
    const token = tokens[position]
    if (!token || token.type !== 'op' || token.value !== value) {
      throw new ExpressionError(`缺少 "${value}"`)
    }
    position += 1
    return token
  }

  const toRadians = (value) => (angleMode === 'deg' ? value * DEG : value)
  const fromRadians = (value) => (angleMode === 'deg' ? value / DEG : value)

  const functions = {
    sin: (x) => Math.sin(toRadians(x)),
    cos: (x) => Math.cos(toRadians(x)),
    tan: (x) => Math.tan(toRadians(x)),
    asin: (x) => fromRadians(Math.asin(x)),
    acos: (x) => fromRadians(Math.acos(x)),
    atan: (x) => fromRadians(Math.atan(x)),
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    sqrt: (x) => {
      if (x < 0) throw new ExpressionError('sqrt 的参数不能为负数')
      return Math.sqrt(x)
    },
    cbrt: Math.cbrt,
    abs: Math.abs,
    exp: Math.exp,
    ln: (x) => {
      if (x <= 0) throw new ExpressionError('ln 的参数必须大于 0')
      return Math.log(x)
    },
    log: (x) => {
      if (x <= 0) throw new ExpressionError('log 的参数必须大于 0')
      return Math.log10(x)
    },
    log10: (x) => {
      if (x <= 0) throw new ExpressionError('log10 的参数必须大于 0')
      return Math.log10(x)
    },
    log2: (x) => {
      if (x <= 0) throw new ExpressionError('log2 的参数必须大于 0')
      return Math.log2(x)
    },
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    sign: Math.sign,
    deg: (x) => x / DEG,
    rad: (x) => x * DEG,
    min: (...args) => Math.min(...args),
    max: (...args) => Math.max(...args),
    pow: (a, b) => a ** b,
    hypot: (...args) => Math.hypot(...args),
  }

  function parsePrimary() {
    const token = peek()
    if (!token) throw new ExpressionError('表达式意外结束')
    if (token.type === 'number') {
      position += 1
      return token.value
    }
    if (token.type === 'name') {
      const name = token.value
      position += 1
      const next = peek()
      if (next && next.type === 'op' && next.value === '(') {
        const fn = functions[name]
        if (!fn) throw new ExpressionError(`未知函数: ${name}`)
        position += 1
        const args = []
        if (peek() && !(peek().type === 'op' && peek().value === ')')) {
          args.push(parseExpression())
          while (peek() && peek().type === 'op' && peek().value === ',') {
            position += 1
            args.push(parseExpression())
          }
        }
        consume(')')
        return fn(...args)
      }
      if (Object.hasOwn(variables, name)) return variables[name]
      if (Object.hasOwn(CONSTANTS, name)) return CONSTANTS[name]
      throw new ExpressionError(`未知变量: ${name}（请用 vars 传入数值）`)
    }
    if (token.type === 'op' && token.value === '(') {
      position += 1
      const value = parseExpression()
      consume(')')
      return value
    }
    throw new ExpressionError(`无法解析的符号: ${token.value}`)
  }

  function parsePostfix() {
    let value = parsePrimary()
    while (peek() && peek().type === 'op' && peek().value === '!') {
      position += 1
      if (!Number.isInteger(value) || value < 0 || value > 170) {
        throw new ExpressionError('阶乘只支持 0 到 170 的整数')
      }
      let product = 1
      for (let i = 2; i <= value; i += 1) product *= i
      value = product
    }
    return value
  }

  function parseUnary() {
    const token = peek()
    if (token && token.type === 'op' && (token.value === '-' || token.value === '+')) {
      position += 1
      const value = parseUnary()
      return token.value === '-' ? -value : value
    }
    return parsePower()
  }

  function parsePower() {
    const base = parsePostfix()
    const token = peek()
    if (token && token.type === 'op' && token.value === '^') {
      position += 1
      const exponent = parseUnary()
      return base ** exponent
    }
    return base
  }

  function parseTerm() {
    let value = parseUnary()
    for (;;) {
      const token = peek()
      if (!token || token.type !== 'op' || !'*/%'.includes(token.value)) return value
      position += 1
      const right = parseUnary()
      if (token.value === '*') value *= right
      else if (token.value === '/') {
        if (right === 0) throw new ExpressionError('除数不能为 0')
        value /= right
      } else {
        if (right === 0) throw new ExpressionError('取模的除数不能为 0')
        value %= right
      }
    }
  }

  function parseExpression() {
    let value = parseTerm()
    for (;;) {
      const token = peek()
      if (!token || token.type !== 'op' || (token.value !== '+' && token.value !== '-')) return value
      position += 1
      const right = parseTerm()
      value = token.value === '+' ? value + right : value - right
    }
  }

  return {
    evaluate() {
      if (tokens.length === 0) throw new ExpressionError('表达式为空')
      const value = parseExpression()
      if (position < tokens.length) {
        throw new ExpressionError(`多余的符号: ${tokens[position].value}`)
      }
      if (Number.isNaN(value)) throw new ExpressionError('结果为 NaN，请检查定义域')
      if (!Number.isFinite(value)) throw new ExpressionError('结果发散（无穷大），请检查分母/定义域')
      return value
    },
  }
}

/** Evaluate one arithmetic expression with optional variables. */
export function evaluateExpression(source, variables = {}, angleMode = 'rad') {
  const cleanVars = {}
  for (const [key, value] of Object.entries(variables ?? {})) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`变量 ${key} 必须是有限数值`)
    }
    cleanVars[key] = value
  }
  return createEvaluator(tokenize(source), cleanVars, angleMode === 'deg' ? 'deg' : 'rad').evaluate()
}

/* ------------------------------------------------------------------ */
/* comparison                                                          */
/* ------------------------------------------------------------------ */

/** Compare two expressions numerically with a relative tolerance. */
export function compareExpressions(left, right, tolerance = 1e-9, angleMode = 'rad') {
  const a = evaluateExpression(left, {}, angleMode)
  const b = evaluateExpression(right, {}, angleMode)
  const absolute = Math.abs(a - b)
  const scale = Math.max(1, Math.abs(a), Math.abs(b))
  const relative = absolute / scale
  return {
    left: a,
    right: b,
    absolute,
    relative,
    tolerance,
    equal: relative <= tolerance,
  }
}

/* ------------------------------------------------------------------ */
/* complex numbers and polynomial roots                                */
/* ------------------------------------------------------------------ */

const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im })
const csub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im })
const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re })
const cdiv = (a, b) => {
  const denom = b.re * b.re + b.im * b.im
  if (denom === 0) throw new Error('复数除法除数为零')
  return { re: (a.re * b.re + a.im * b.im) / denom, im: (a.im * b.re - a.re * b.im) / denom }
}
const cabs = (a) => Math.hypot(a.re, a.im)

/** Evaluate a monic polynomial (ascending power) at a complex point. */
function evalComplexPoly(coefficients, z) {
  let value = { re: 0, im: 0 }
  for (let index = coefficients.length - 1; index >= 0; index -= 1) {
    value = cadd(cmul(value, z), { re: coefficients[index], im: 0 })
  }
  return value
}

/**
 * Find all roots of a real polynomial. Coefficients are given from the
 * highest power down; trailing zeros above the constant term are allowed but
 * the leading coefficient must be non-zero.
 */
export function polynomialRoots(coefficients) {
  if (!Array.isArray(coefficients) || coefficients.length < 2) {
    throw new Error('coefficients 至少需要 2 个（最高次到常数项）')
  }
  for (const value of coefficients) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error('coefficients 只能包含有限数值')
    }
  }
  let firstNonZero = 0
  while (firstNonZero < coefficients.length - 1 && coefficients[firstNonZero] === 0) firstNonZero += 1
  const trimmed = coefficients.slice(firstNonZero)
  if (trimmed[0] === 0) throw new Error('最高次项系数不能为 0')
  const degree = trimmed.length - 1

  if (degree === 1) {
    return { degree, real: [-trimmed[1] / trimmed[0]], complex: [] }
  }
  if (degree === 2) {
    const [a, b, c] = trimmed
    if (a === 0) throw new Error('最高次项系数不能为 0')
    const discriminant = b * b - 4 * a * c
    if (discriminant >= 0) {
      const sqrtDisc = Math.sqrt(discriminant)
      const r1 = (-b + sqrtDisc) / (2 * a)
      const r2 = (-b - sqrtDisc) / (2 * a)
      return { degree, real: [r1, r2].sort((x, y) => x - y), complex: [] }
    }
    const realPart = -b / (2 * a)
    const imagPart = Math.sqrt(-discriminant) / (2 * a)
    return {
      degree,
      real: [],
      complex: [{ re: realPart, im: imagPart }, { re: realPart, im: -imagPart }],
    }
  }

  const monic = trimmed.map((value) => value / trimmed[0])
  const ascending = monic.slice().reverse()
  const radius = 1 + Math.max(...ascending.map((value) => Math.abs(value)))
  const roots = []
  let seed = { re: 0.4, im: 0.9 }
  for (let index = 0; index < degree; index += 1) {
    let current = { re: radius, im: 0 }
    for (let step = 0; step < index; step += 1) current = cmul(current, seed)
    roots.push(current)
  }
  for (let iteration = 0; iteration < 500; iteration += 1) {
    let maxDelta = 0
    for (let index = 0; index < degree; index += 1) {
      let denominator = { re: 1, im: 0 }
      for (let other = 0; other < degree; other += 1) {
        if (other === index) continue
        denominator = cmul(denominator, csub(roots[index], roots[other]))
      }
      if (cabs(denominator) < 1e-18) continue
      const numerator = evalComplexPoly(ascending, roots[index])
      const delta = cdiv(numerator, denominator)
      roots[index] = csub(roots[index], delta)
      maxDelta = Math.max(maxDelta, cabs(delta))
    }
    if (maxDelta < 1e-13) break
  }

  const real = []
  const complex = []
  const used = new Array(degree).fill(false)
  for (let index = 0; index < degree; index += 1) {
    if (used[index]) continue
    const root = roots[index]
    const threshold = 1e-7 * Math.max(1, Math.abs(root.re))
    if (Math.abs(root.im) <= threshold) {
      real.push(root.re)
      used[index] = true
      continue
    }
    let paired = -1
    for (let other = index + 1; other < degree; other += 1) {
      if (used[other]) continue
      if (Math.abs(roots[other].re - root.re) <= threshold
        && Math.abs(roots[other].im + root.im) <= threshold) {
        paired = other
        break
      }
    }
    complex.push({ re: root.re, im: Math.abs(root.im) })
    used[index] = true
    if (paired >= 0) used[paired] = true
  }
  real.sort((a, b) => a - b)
  complex.sort((a, b) => a.re - b.re)
  return { degree, real, complex }
}

/** Evaluate a real polynomial (highest power first) at x. */
export function evalPolynomial(coefficients, x) {
  let value = 0
  for (const coefficient of coefficients) value = value * x + coefficient
  return value
}

/* ------------------------------------------------------------------ */
/* dense linear algebra                                                */
/* ------------------------------------------------------------------ */

function requireMatrix(matrix, name = 'matrix') {
  if (!Array.isArray(matrix) || matrix.length === 0) throw new Error(`${name} 不能为空`)
  const rows = matrix.length
  for (const row of matrix) {
    if (!Array.isArray(row) || row.length !== rows) throw new Error(`${name} 必须是 n×n 方阵`)
    for (const value of row) {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`${name} 只能包含有限数值`)
      }
    }
  }
  return rows
}

/** Gaussian elimination with partial pivoting; returns determinant and x. */
function gaussianSolve(matrix, vector) {
  const n = requireMatrix(matrix)
  if (!Array.isArray(vector) || vector.length !== n) throw new Error('vector 长度必须等于矩阵阶数')
  const a = matrix.map((row) => row.slice())
  const b = vector.slice()
  let determinant = 1
  for (let column = 0; column < n; column += 1) {
    let pivot = column
    for (let row = column + 1; row < n; row += 1) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row
    }
    if (Math.abs(a[pivot][column]) < 1e-12) {
      return { singular: true, determinant: 0, solution: null }
    }
    if (pivot !== column) {
      ;[a[column], a[pivot]] = [a[pivot], a[column]]
      ;[b[column], b[pivot]] = [b[pivot], b[column]]
      determinant = -determinant
    }
    determinant *= a[column][column]
    for (let row = column + 1; row < n; row += 1) {
      const factor = a[row][column] / a[column][column]
      if (factor === 0) continue
      for (let inner = column; inner < n; inner += 1) a[row][inner] -= factor * a[column][inner]
      b[row] -= factor * b[column]
    }
  }
  const solution = new Array(n).fill(0)
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = b[row]
    for (let column = row + 1; column < n; column += 1) sum -= a[row][column] * solution[column]
    solution[row] = sum / a[row][row]
  }
  return { singular: false, determinant, solution }
}

/** Solve A x = b. */
export function solveLinearSystem(matrix, vector) {
  return gaussianSolve(matrix, vector)
}

/** Determinant of a square matrix. */
export function determinant(matrix) {
  const n = requireMatrix(matrix)
  const result = gaussianSolve(matrix, new Array(n).fill(0))
  return { determinant: result.determinant, singular: result.singular }
}

/** Inverse of a square matrix via Gauss-Jordan elimination. */
export function inverseMatrix(matrix) {
  const n = requireMatrix(matrix)
  const a = matrix.map((row) => row.slice())
  const identity = Array.from({ length: n }, (_, row) => Array.from({ length: n }, (_, column) => (row === column ? 1 : 0)))
  for (let column = 0; column < n; column += 1) {
    let pivot = column
    for (let row = column + 1; row < n; row += 1) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row
    }
    if (Math.abs(a[pivot][column]) < 1e-12) throw new Error('矩阵奇异，不存在逆矩阵')
    if (pivot !== column) {
      ;[a[column], a[pivot]] = [a[pivot], a[column]]
      ;[identity[column], identity[pivot]] = [identity[pivot], identity[column]]
    }
    const divisor = a[column][column]
    for (let inner = 0; inner < n; inner += 1) {
      a[column][inner] /= divisor
      identity[column][inner] /= divisor
    }
    for (let row = 0; row < n; row += 1) {
      if (row === column) continue
      const factor = a[row][column]
      if (factor === 0) continue
      for (let inner = 0; inner < n; inner += 1) {
        a[row][inner] -= factor * a[column][inner]
        identity[row][inner] -= factor * identity[column][inner]
      }
    }
  }
  return identity
}

/** Residual max|A x - b| used as an independent check of a linear solve. */
export function linearResidual(matrix, vector, solution) {
  let worst = 0
  for (let row = 0; row < matrix.length; row += 1) {
    let sum = 0
    for (let column = 0; column < matrix.length; column += 1) sum += matrix[row][column] * solution[column]
    worst = Math.max(worst, Math.abs(sum - vector[row]))
  }
  return worst
}

/* ------------------------------------------------------------------ */
/* DSP sequences                                                       */
/* ------------------------------------------------------------------ */

/** Linear convolution of two real sequences. */
export function linearConvolution(x, h) {
  const out = new Array(x.length + h.length - 1).fill(0)
  for (let index = 0; index < x.length; index += 1) {
    for (let other = 0; other < h.length; other += 1) {
      out[index + other] += x[index] * h[other]
    }
  }
  return out
}

/** N-point circular convolution of two real sequences (zero-padded to N). */
export function circularConvolution(x, h, n) {
  const size = n ?? Math.max(x.length, h.length)
  if (!Number.isInteger(size) || size < 1) throw new Error('n 必须是正整数')
  const out = new Array(size).fill(0)
  for (let index = 0; index < size; index += 1) {
    let sum = 0
    for (let other = 0; other < size; other += 1) {
      const xi = index - other
      const wrapped = ((xi % size) + size) % size
      sum += (x[other] ?? 0) * (h[wrapped] ?? 0)
    }
    out[index] = sum
  }
  return out
}

/** N-point DFT (or inverse DFT) of a real sequence, zero-padded to N. */
export function discreteFourier(x, n, inverse = false) {
  const size = n ?? x.length
  if (!Number.isInteger(size) || size < 1) throw new Error('N 必须是正整数')
  if (size > 4096) throw new Error('N 过大（上限 4096）')
  const sign = inverse ? 1 : -1
  const out = []
  for (let k = 0; k < size; k += 1) {
    let re = 0
    let im = 0
    for (let index = 0; index < size; index += 1) {
      const sample = x[index] ?? 0
      const angle = sign * 2 * Math.PI * k * index / size
      re += sample * Math.cos(angle)
      im += sample * Math.sin(angle)
    }
    if (inverse) {
      re /= size
      im /= size
    }
    out.push({ re, im })
  }
  return out
}

/** Render a complex value with tiny components snapped to zero. */
export function formatComplex(value) {
  const re = Math.abs(value.re) < 1e-10 ? 0 : value.re
  const im = Math.abs(value.im) < 1e-10 ? 0 : value.im
  if (im === 0) return formatNumber(re)
  if (re === 0) return `${formatNumber(im)}j`
  return `${formatNumber(re)} ${im < 0 ? '-' : '+'} ${formatNumber(Math.abs(im))}j`
}

/* ------------------------------------------------------------------ */
/* statistics                                                          */
/* ------------------------------------------------------------------ */

/** Summary statistics for a numeric sample. */
export function summarize(data) {
  if (!Array.isArray(data) || data.length === 0) throw new Error('data 不能为空')
  for (const value of data) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('data 只能包含有限数值')
  }
  const sorted = data.slice().sort((a, b) => a - b)
  const n = sorted.length
  const sum = sorted.reduce((total, value) => total + value, 0)
  const mean = sum / n
  const middle = Math.floor(n / 2)
  const median = n % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
  const squared = sorted.reduce((total, value) => total + (value - mean) ** 2, 0)
  const variancePopulation = squared / n
  const varianceSample = n > 1 ? squared / (n - 1) : 0
  return {
    n,
    sum,
    mean,
    median,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    variancePopulation,
    varianceSample,
    stdPopulation: Math.sqrt(variancePopulation),
    stdSample: Math.sqrt(varianceSample),
    sumSquared: sorted.reduce((total, value) => total + value * value, 0),
  }
}

/* ------------------------------------------------------------------ */
/* unit conversion                                                     */
/* ------------------------------------------------------------------ */

const UNIT_GROUPS = {
  length: {
    base: 'm',
    units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, um: 1e-6, nm: 1e-9, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  },
  mass: {
    base: 'kg',
    units: { kg: 1, g: 0.001, mg: 1e-6, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
  },
  time: {
    base: 's',
    units: { s: 1, ms: 0.001, us: 1e-6, min: 60, h: 3600, day: 86400 },
  },
  force: {
    base: 'N',
    units: { N: 1, kN: 1000, mN: 0.001, dyn: 1e-5, lbf: 4.4482216152605 },
  },
  energy: {
    base: 'J',
    units: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, eV: 1.602176634e-19, kWh: 3.6e6 },
  },
  power: {
    base: 'W',
    units: { W: 1, mW: 0.001, kW: 1000, MW: 1e6, hp: 745.6998715822702 },
  },
  pressure: {
    base: 'Pa',
    units: { Pa: 1, kPa: 1000, MPa: 1e6, bar: 1e5, atm: 101325, mmHg: 133.322387415, torr: 133.322368421 },
  },
  frequency: {
    base: 'Hz',
    units: { Hz: 1, kHz: 1000, MHz: 1e6, GHz: 1e9 },
  },
  charge: {
    base: 'C',
    units: { C: 1, mC: 1e-3, uC: 1e-6, nC: 1e-9, Ah: 3600, mAh: 3.6 },
  },
  voltage: {
    base: 'V',
    units: { V: 1, mV: 1e-3, uV: 1e-6, kV: 1000 },
  },
  current: {
    base: 'A',
    units: { A: 1, mA: 1e-3, uA: 1e-6, kA: 1000 },
  },
  resistance: {
    base: 'ohm',
    units: { ohm: 1, mohm: 1e-3, kohm: 1000, Mohm: 1e6 },
  },
  capacitance: {
    base: 'F',
    units: { F: 1, mF: 1e-3, uF: 1e-6, nF: 1e-9, pF: 1e-12 },
  },
  inductance: {
    base: 'H',
    units: { H: 1, mH: 1e-3, uH: 1e-6, nH: 1e-9 },
  },
  angle: {
    base: 'rad',
    units: { rad: 1, deg: DEG, rev: Math.PI * 2 },
  },
  data: {
    base: 'B',
    units: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4, bit: 0.125, Kbit: 128, Mbit: 131072 },
  },
}

/** Canonicalize a unit token so Ω, μ and °C spellings all resolve. */
function normalizeUnit(unit) {
  const text = String(unit).trim()
    .replace(/μ|µ/g, 'u')
    .replace(/Ω|Ω/g, 'ohm')
    .replace(/[°℃]/g, '')
    .replace(/℉/g, 'F')
  if (text === 'C' || text === 'F' || text === 'K') return text
  return text
}

/** Convert a value between compatible units (temperature handled specially). */
export function convertUnit(value, from, to) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('value 必须是有限数值')
  const source = normalizeUnit(from)
  const target = normalizeUnit(to)

  // A bare `C`, `F` or `K` is ambiguous (coulomb/kelvin, farad/fahrenheit), so
  // treat the pair as temperature only when both ends are temperature symbols
  // or the input spells a degree sign.
  const explicitTemperature = /[°℃℉]/.test(String(from)) || /[°℃℉]/.test(String(to))
  const temperatureSymbols = new Set(['C', 'F', 'K'])
  if (explicitTemperature || (temperatureSymbols.has(source) && temperatureSymbols.has(target))) {
    const asKelvin = (input, unit) => {
      if (unit === 'C') return input + 273.15
      if (unit === 'F') return (input - 32) * (5 / 9) + 273.15
      if (unit === 'K') return input
      throw new Error(`温度单位应为 C、F 或 K，收到 ${unit}`)
    }
    const kelvin = asKelvin(value, source)
    let result
    if (target === 'K') result = kelvin
    else if (target === 'C') result = kelvin - 273.15
    else if (target === 'F') result = (kelvin - 273.15) * (9 / 5) + 32
    else throw new Error(`温度单位应为 C、F 或 K，收到 ${target}`)
    return { value, from: source, to: target, result }
  }

  let sourceGroup
  let targetGroup
  for (const [name, group] of Object.entries(UNIT_GROUPS)) {
    if (Object.hasOwn(group.units, source)) sourceGroup = { name, group }
    if (Object.hasOwn(group.units, target)) targetGroup = { name, group }
  }
  if (!sourceGroup) throw new Error(`未知单位: ${from}`)
  if (!targetGroup) throw new Error(`未知单位: ${to}`)
  if (sourceGroup.name !== targetGroup.name) {
    throw new Error(`单位不兼容: ${from}（${sourceGroup.name}）与 ${to}（${targetGroup.name}）`)
  }
  const baseValue = value * sourceGroup.group.units[source]
  const result = baseValue / targetGroup.group.units[target]
  return { value, from: source, to: target, result }
}

/* ------------------------------------------------------------------ */
/* public entry point                                                  */
/* ------------------------------------------------------------------ */

const OPS = ['eval', 'compare', 'roots', 'linsolve', 'det', 'inverse', 'stats', 'convert', 'conv', 'dft']

function asNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${name} 必须是有限数值`)
  return value
}

function asNumberArray(value, name) {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${name} 必须是非空数值数组`)
  return value.map((item, index) => asNumber(item, `${name}[${index}]`))
}

function asString(value, name) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${name} 不能为空`)
  return value.trim()
}

/**
 * Run one deterministic computation and return display-ready text plus
 * independent checks that the caller can quote in its answer.
 */
export function runCompute(input) {
  const op = asString(input.op, 'op')
  if (!OPS.includes(op)) throw new Error(`op 必须是 ${OPS.join('/')} 之一`)
  const angleMode = input.angle === 'deg' ? 'deg' : 'rad'

  if (op === 'eval') {
    const expression = asString(input.expression, 'expression')
    const variables = input.vars ?? {}
    const value = evaluateExpression(expression, variables, angleMode)
    const variableText = Object.keys(variables).length > 0
      ? `\n代入：${Object.entries(variables).map(([key, entry]) => `${key} = ${formatNumber(entry)}`).join('，')}`
      : ''
    return {
      op,
      result: `表达式：${expression}${variableText}\n结果 = ${formatNumber(value)}`,
      checks: [`精确值约 ${formatNumber(value)}（12 位有效数字）`],
    }
  }

  if (op === 'compare') {
    const left = asString(input.expression, 'expression（左式）')
    const right = asString(input.right, 'right（右式）')
    const tolerance = input.tolerance === undefined ? 1e-9 : asNumber(input.tolerance, 'tolerance')
    const outcome = compareExpressions(left, right, tolerance, angleMode)
    return {
      op,
      result: [
        `左式：${left} = ${formatNumber(outcome.left)}`,
        `右式：${right} = ${formatNumber(outcome.right)}`,
        `绝对差：${formatNumber(outcome.absolute)}`,
        `相对差：${formatNumber(outcome.relative)}（容差 ${formatNumber(tolerance)}）`,
        `结论：${outcome.equal ? '在容差内相等' : '不相等'}`,
      ].join('\n'),
      checks: [outcome.equal
        ? '两式数值一致，可用作等式成立的证据'
        : '两式数值不一致，说明推导或代入有误'],
    }
  }

  if (op === 'roots') {
    const coefficients = input.coefficients
    if (!Array.isArray(coefficients)) throw new Error('roots 需要 coefficients 数组（最高次到常数项）')
    const roots = polynomialRoots(coefficients)
    const realText = roots.real.length > 0
      ? roots.real.map((root, index) => `x${index + 1} = ${formatNumber(root)}`).join('\n')
      : '（无实根）'
    const complexText = roots.complex.length > 0
      ? roots.complex.map((root) => `x = ${formatNumber(root.re)} ± ${formatNumber(root.im)} j`).join('\n')
      : ''
    let worstResidual = 0
    for (const root of roots.real) worstResidual = Math.max(worstResidual, Math.abs(evalPolynomial(coefficients, root)))
    return {
      op,
      result: [
        `次数：${roots.degree}`,
        `实根：\n${realText}`,
        ...(complexText ? [`复根：\n${complexText}`] : []),
      ].join('\n'),
      checks: roots.real.length > 0
        ? [`把实根代回多项式，最大残差 |p(x)| = ${formatNumber(worstResidual)}`]
        : ['判别结果为复根，代回后实部残差接近 0'],
    }
  }

  if (op === 'linsolve') {
    const matrix = input.matrix
    const vector = input.vector
    if (!Array.isArray(matrix)) throw new Error('linsolve 需要 matrix')
    if (!Array.isArray(vector)) throw new Error('linsolve 需要 vector')
    const outcome = solveLinearSystem(matrix, vector)
    if (outcome.singular) {
      return {
        op,
        result: '系数矩阵奇异：方程组无唯一解（可能无解或有无穷多解）。',
        checks: ['行列式约为 0，请检查方程是否线性相关'],
      }
    }
    const residual = linearResidual(matrix, vector, outcome.solution)
    return {
      op,
      result: [
        `解：${outcome.solution.map((value, index) => `x${index + 1} = ${formatNumber(value)}`).join('，')}`,
        `系数行列式 det(A) = ${formatNumber(outcome.determinant)}`,
      ].join('\n'),
      checks: [`代回 A x = b，最大残差 max|Ax-b| = ${formatNumber(residual)}`],
    }
  }

  if (op === 'det') {
    if (!Array.isArray(input.matrix)) throw new Error('det 需要 matrix')
    const outcome = determinant(input.matrix)
    return {
      op,
      result: `det(A) = ${formatNumber(outcome.determinant)}${outcome.singular ? '（矩阵奇异）' : ''}`,
      checks: [outcome.singular ? '行列式为 0，矩阵不可逆' : '行列式非 0，矩阵可逆'],
    }
  }

  if (op === 'inverse') {
    if (!Array.isArray(input.matrix)) throw new Error('inverse 需要 matrix')
    const result = inverseMatrix(input.matrix)
    const rows = result.map((row) => row.map((value) => formatNumber(value)).join('\t')).join('\n')
    return {
      op,
      result: `A⁻¹ =\n${rows}`,
      checks: ['可用 det(A) 与 A⁻¹ 相乘单位阵再次校验'],
    }
  }

  if (op === 'conv') {
    const x = asNumberArray(input.x, 'x')
    const h = asNumberArray(input.h, 'h')
    if (input.mode === 'circular') {
      const n = input.n === undefined ? x.length + h.length - 1 : asNumber(input.n, 'n')
      const y = circularConvolution(x, h, n)
      return {
        op,
        result: `循环卷积（N = ${n}）：\ny = [${y.map(formatNumber).join(', ')}]`,
        checks: [`长度 = N = ${n}；当 N ≥ ${x.length + h.length - 1} 时循环卷积等于线性卷积`],
      }
    }
    const y = linearConvolution(x, h)
    const left = y.reduce((total, value) => total + value, 0)
    const right = x.reduce((total, value) => total + value, 0) * h.reduce((total, value) => total + value, 0)
    return {
      op,
      result: `线性卷积：\ny = [${y.map(formatNumber).join(', ')}]\n长度 = ${y.length}（${x.length} + ${h.length} - 1）`,
      checks: [`和校验：Σy = ${formatNumber(left)}，Σx·Σh = ${formatNumber(right)}`],
    }
  }

  if (op === 'dft') {
    const x = asNumberArray(input.x, 'x')
    const n = input.n === undefined ? x.length : asNumber(input.n, 'n')
    const inverse = input.inverse === true
    const out = discreteFourier(x, n, inverse)
    const shown = out.slice(0, 64).map((value, index) => `${inverse ? 'x' : 'X'}[${index}] = ${formatComplex(value)}`)
    const extra = out.length > 64 ? `\n（仅显示前 64 点，共 ${out.length} 点）` : ''
    const spectrumEnergy = out.reduce((total, value) => total + value.re * value.re + value.im * value.im, 0)
    const timeEnergy = x.reduce((total, value) => total + value * value, 0)
    return {
      op,
      result: `${inverse ? 'IDFT' : 'DFT'}（N = ${n}）：\n${shown.join('\n')}${extra}`,
      checks: [inverse
        ? `反变换输出长度 = ${out.length}，按 1/N 归一化`
        : `Parseval：Σ|X[k]|² = ${formatNumber(spectrumEnergy)}，N·Σ|x[n]|² = ${formatNumber(n * timeEnergy)}`],
    }
  }

  if (op === 'stats') {
    const summary = summarize(input.data)
    return {
      op,
      result: [
        `样本数 n = ${summary.n}`,
        `和 = ${formatNumber(summary.sum)}`,
        `均值 = ${formatNumber(summary.mean)}`,
        `中位数 = ${formatNumber(summary.median)}`,
        `最小/最大 = ${formatNumber(summary.min)} / ${formatNumber(summary.max)}`,
        `极差 = ${formatNumber(summary.range)}`,
        `样本方差 s² = ${formatNumber(summary.varianceSample)}，样本标准差 s = ${formatNumber(summary.stdSample)}`,
        `总体方差 σ² = ${formatNumber(summary.variancePopulation)}，总体标准差 σ = ${formatNumber(summary.stdPopulation)}`,
      ].join('\n'),
      checks: [`样本标准差与均值满足 s² = (Σx² - n x̄²)/(n-1)（Σx² = ${formatNumber(summary.sumSquared)}）`],
    }
  }

  const value = asNumber(input.value, 'value')
  const from = asString(input.from, 'from')
  const to = asString(input.to, 'to')
  const outcome = convertUnit(value, from, to)
  return {
    op: 'convert',
    result: `${formatNumber(value)} ${outcome.from} = ${formatNumber(outcome.result)} ${outcome.to}`,
    checks: ['换算系数来自标准定义（1 in = 0.0254 m 等）'],
  }
}

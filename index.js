/**
 * Homework assistant: a university-engineering knowledge base, four
 * deterministic lookup/compute tools, and a solving protocol section that the
 * agent follows before answering.
 *
 * The plugin is self-contained: it imports only its own data and helpers, so
 * it works from a linked local bundle without extra dependencies.
 *
 * @module @local/homework-assistant
 */

import { BOOK, ENTRIES, STATS, SUBJECTS } from './lib/kb.js'
import { searchEntries } from './lib/search.js'
import { runCompute } from './lib/compute.js'

export const name = 'homework-assistant'
export const inject = ['tools', 'systemPrompt']

const PROTOCOL = `## 数字信号处理作业助手

用户教材：${BOOK ? `${BOOK.authors}《${BOOK.title}》` : '数字信号处理教材'}，${BOOK ? BOOK.publisher : ''}。知识库每条都标注了对应章节，回答时优先按教材章节与记号组织。

当用户要求做 DSP 作业、讲解题目、检查答案或写实验报告时，按以下流程执行：

0. 看图：用户发来题目照片、截图或图片路径时（给的是路径就先用 read_image 读取），先逐字转写题目——序列定义、下标、N 值、采样率、指标（通带/阻带/波纹）、单位与坐标刻度都要写出，并先复述给用户确认。看不清的数字或符号要明确指出并请用户补拍/补充，绝不猜测补全；如果当前模型看不到图片内容，直接说明并请用户改用文字或提供本地图片路径。
1. 判定题型：卷积与差分方程、DFT/FFT、Z 变换与系统函数、IIR/FIR 滤波器设计、网络结构、有限字长、多速率、谱估计、实现与实验。
2. 查知识库：调用 homework_kb_search 检索公式与方法（可加模块或章节关键词，如“第6章”“双线性变换”），必要时用 homework_kb_read 读全文；知识库没覆盖时说明，并改用标准教材方法，不要编造公式。
3. 建模：列出已知量、未知量与假设；写清采样率与归一化频率（Nyquist=1）、序列长度、收敛域或单位圆；明确是线性卷积还是循环卷积。
4. 求解：分步推导，每步注明依据（定理/公式名）。记号跟随教材：序列写 x(n)、h(n)、y(n)，系统函数 H(z)，频率响应 H(e^{jω})，DFT 写 X(k)。数值运算（卷积和、DFT 样点、频率、阶数、系数、信噪比）必须调用 homework_compute，不要心算。
5. 校验：至少两项——时域与频域交叉验证（卷积↔乘积、DFT 共轭对称、Z 变换收敛域）；代回差分方程或频率响应；检查采样率、单位与数量级。
6. 作答格式：【题目转写】（图片题必写）→【对应章节】（用知识库条目的 chapter）→【答案】→【步骤】→【易错点/考察点】。
7. 不确定时写明假设与置信度；不编造公式、指标或数据，查不到就说查不到。

可用工具：
- homework_kb_outline：DSP 知识库的模块（含教材章节）与知识点目录
- homework_kb_search：按关键词检索知识点，返回公式、方法、易错点、章节与条目 id
- homework_kb_read：按 id 读取完整条目（含例题）
- homework_compute：确定性数值计算，op 为 eval / compare / roots / linsolve / det / inverse / stats / convert / conv / dft（卷积与 DFT 用它算，不要手算）

知识库：${SUBJECTS.map(subject => subject.name).join('、')}，共 ${STATS.modules} 个模块、${STATS.entries} 条知识点，覆盖第1–9章与上机实验。`

/* ------------------------------------------------------------------ */
/* knowledge base tools                                                */
/* ------------------------------------------------------------------ */

function entryDetail(entry) {
  return {
    id: entry.id,
    title: entry.title,
    subject: entry.subject,
    module: entry.module,
    chapter: entry.chapter,
    brief: entry.brief,
    formulas: entry.formulas ?? [],
    steps: entry.steps ?? [],
    pitfalls: entry.pitfalls ?? [],
    examples: (entry.examples ?? []).map(example => ({ q: example.q, a: example.a })),
    related: entry.related ?? [],
  }
}

function renderEntry(entry) {
  const lines = [
    `[${entry.id}] ${entry.title}`,
    `学科：${entry.subject} · 模块：${entry.module}`,
    `教材章节：${entry.chapter}`,
    `要点：${entry.brief}`,
  ]
  if (entry.formulas?.length) {
    lines.push('公式：')
    for (const formula of entry.formulas) lines.push(`- ${formula}`)
  }
  if (entry.steps?.length) {
    lines.push('方法步骤：')
    entry.steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`))
  }
  if (entry.pitfalls?.length) {
    lines.push('易错点：')
    for (const pitfall of entry.pitfalls) lines.push(`- ${pitfall}`)
  }
  for (const example of entry.examples ?? []) {
    lines.push(`例题：${example.q}`)
    lines.push(`解答：${example.a}`)
  }
  if (entry.related?.length) lines.push(`相关条目：${entry.related.join('、')}`)
  return lines.join('\n')
}

const searchTool = {
  name: 'homework_kb_search',
  description: '检索数字信号处理（DSP）知识库：按关键词返回最相关的知识点（核心要点、公式、方法步骤、易错点与例题摘录），并给出条目 id 供 homework_kb_read 读取全文。做题前先用它定位公式和方法。',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: '检索关键词或题目要点，例如“双线性变换 预畸变”“窗函数 主瓣宽度”“多速率 抽取 混叠”“LMS 步长”。',
      },
      subject: {
        type: 'string',
        description: '可选过滤：学科 id（如 dsp）或模块关键词（如 滤波器、FFT）。',
      },
      limit: {
        type: 'integer',
        description: '返回条数，1-12，默认 4。',
      },
    },
    required: ['query'],
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        total: { type: 'integer' },
        query: { type: 'string' },
        terms: { type: 'array', items: { type: 'string' } },
        hits: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              subject: { type: 'string' },
              module: { type: 'string' },
              chapter: { type: 'string' },
              brief: { type: 'string' },
              formulas: { type: 'array', items: { type: 'string' } },
              snippet: { type: 'string' },
            },
            required: ['id', 'title', 'subject', 'module', 'chapter', 'brief', 'formulas', 'snippet'],
          },
        },
      },
      required: ['total', 'query', 'terms', 'hits'],
    },
    render(args, value) {
      if (value.hits.length === 0) {
        return [{
          type: 'text',
          text: `知识库中没有找到与“${value.query}”相关的内容（共 ${STATS.entries} 条知识点）。可以换更具体的术语，或直接用标准教材方法作答。`,
        }]
      }
      const header = `共 ${value.total} 条匹配，显示前 ${value.hits.length} 条（查询：${value.query}；切词：${value.terms.join(' ')}）`
      const body = value.hits.map((hit, index) => {
        const formulas = hit.formulas.length > 0 ? `\n   公式：${hit.formulas.join('；')}` : ''
        return `${index + 1}. [${hit.id}] ${hit.title} — ${hit.subject} · ${hit.module}\n   章节：${hit.chapter}\n   要点：${hit.brief}${formulas}\n   片段：${hit.snippet}`
      })
      return [{ type: 'text', text: `${header}\n${body.join('\n')}\n需要完整步骤与例题时调用 homework_kb_read（ids 传上面的方括号 id）。` }]
    },
  },
  async execute(args) {
    const result = searchEntries(ENTRIES, args.query, { subject: args.subject, limit: args.limit })
    return {
      total: result.total,
      query: args.query,
      terms: result.terms,
      hits: result.hits.map(hit => ({
        id: hit.id,
        title: hit.title,
        subject: hit.subject,
        module: hit.module,
        chapter: hit.chapter,
        brief: hit.brief,
        formulas: hit.formulas,
        snippet: hit.snippet,
      })),
    }
  },
}

const readTool = {
  name: 'homework_kb_read',
  description: '按 id 读取数字信号处理知识库条目的完整内容：核心要点、公式、方法步骤、易错点、例题与相关条目。一次最多读取 6 条。',
  parameters: {
    type: 'object',
    properties: {
      ids: {
        type: 'array',
        items: { type: 'string' },
        description: '条目 id 数组，来自 homework_kb_search 或 homework_kb_outline 的结果，例如 ["dsp-04-2","dsp-05-2"]。',
      },
    },
    required: ['ids'],
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        entries: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              subject: { type: 'string' },
              module: { type: 'string' },
              chapter: { type: 'string' },
              brief: { type: 'string' },
              formulas: { type: 'array', items: { type: 'string' } },
              steps: { type: 'array', items: { type: 'string' } },
              pitfalls: { type: 'array', items: { type: 'string' } },
              examples: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: { q: { type: 'string' }, a: { type: 'string' } },
                  required: ['q', 'a'],
                },
              },
              related: { type: 'array', items: { type: 'string' } },
            },
            required: ['id', 'title', 'subject', 'module', 'chapter', 'brief', 'formulas', 'steps', 'pitfalls', 'examples', 'related'],
          },
        },
        missing: { type: 'array', items: { type: 'string' } },
      },
      required: ['entries', 'missing'],
    },
    render(args, value) {
      const blocks = value.entries.map(renderEntry)
      if (value.missing.length > 0) blocks.push(`未找到的 id：${value.missing.join('、')}`)
      return [{ type: 'text', text: blocks.join('\n\n') }]
    },
  },
  async execute(args) {
    const wanted = (args.ids ?? []).slice(0, 6)
    const byId = new Map(ENTRIES.map(entry => [entry.id, entry]))
    const entries = []
    const missing = []
    for (const id of wanted) {
      const entry = byId.get(String(id).trim())
      if (entry) entries.push(entryDetail(entry))
      else missing.push(String(id))
    }
    return { entries, missing }
  },
}

const outlineTool = {
  name: 'homework_kb_outline',
  description: '列出数字信号处理知识库的模块目录；传入 subject 或模块关键词时列出该学科/模块下所有知识点 id 与标题，便于挑选要读取的条目。',
  parameters: {
    type: 'object',
    properties: {
      subject: {
        type: 'string',
        description: '可选：学科 id（dsp）、模块关键词（如 滤波器、DFT）或教材章节（如 第6章）。',
      },
    },
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        scope: { type: 'string' },
        subjects: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              moduleCount: { type: 'integer' },
              entryCount: { type: 'integer' },
            },
            required: ['id', 'name', 'moduleCount', 'entryCount'],
          },
        },
        modules: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              name: { type: 'string' },
              chapter: { type: 'string' },
              entryCount: { type: 'integer' },
            },
            required: ['id', 'name', 'chapter', 'entryCount'],
          },
        },
        entries: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              module: { type: 'string' },
            },
            required: ['id', 'title', 'module'],
          },
        },
        note: { type: 'string' },
      },
      required: ['scope', 'subjects', 'modules', 'entries', 'note'],
    },
    render(args, value) {
      if (value.scope === 'missing') {
        return [{ type: 'text', text: value.note }]
      }
      if (value.scope === 'subjects') {
        if (value.subjects.length === 1) {
          const only = value.subjects[0]
          return [{
            type: 'text',
            text: `${only.name}（${only.id}）：${only.moduleCount} 个模块 / ${only.entryCount} 条知识点\n传入 subject（学科名或模块关键词，如“滤波器”“FFT”）查看模块与知识点清单。`,
          }]
        }
        const lines = [`共 ${STATS.subjects} 个学科、${STATS.modules} 个模块、${STATS.entries} 条知识点：`]
        for (const subject of value.subjects) {
          lines.push(`- ${subject.name}（${subject.id}）：${subject.moduleCount} 个模块 / ${subject.entryCount} 条`)
        }
        lines.push('传入 subject 可查看该学科的模块与知识点清单。')
        return [{ type: 'text', text: lines.join('\n') }]
      }
      const subject = value.subjects[0]
      const lines = [`${subject.name}（${subject.id}）：${subject.moduleCount} 个模块 / ${subject.entryCount} 条`]
      for (const module of value.modules) {
        const children = value.entries.filter(entry => entry.module === module.name)
        lines.push(`- ${module.name}（${module.id}，${module.entryCount} 条）｜${module.chapter}`)
        for (const child of children) lines.push(`    · ${child.id} ${child.title}`)
      }
      return [{ type: 'text', text: lines.join('\n') }]
    },
  },
  async execute(args) {
    const scope = args.subject ? 'modules' : 'subjects'
    if (!args.subject) {
      return {
        scope,
        subjects: SUBJECTS.map(subject => ({
          id: subject.id,
          name: subject.name,
          moduleCount: subject.modules.length,
          entryCount: ENTRIES.filter(entry => entry.subjectId === subject.id).length,
        })),
        modules: [],
        entries: [],
        note: '传入 subject 查看模块与知识点清单。',
      }
    }
    const wanted = String(args.subject).trim().toLowerCase()
    const subject = SUBJECTS.find(item => item.id.toLowerCase() === wanted || item.name.toLowerCase() === wanted)
    if (!subject) {
      // Fall back to a module keyword such as "滤波器", "FFT" or "dsp-05".
      const matched = SUBJECTS.flatMap(item => item.modules
        .filter(module => module.id.toLowerCase().includes(wanted)
          || module.name.toLowerCase().includes(wanted)
          || String(module.chapter ?? '').toLowerCase().includes(wanted))
        .map(module => ({ subject: item, module })))
      if (matched.length === 0) {
        return {
          scope: 'missing',
          subjects: [],
          modules: [],
          entries: [],
          note: `未找到“${args.subject}”。可用学科：${SUBJECTS.map(item => `${item.name}(${item.id})`).join('、')}；也可用模块关键词，如“滤波器”“FFT”“多速率”。`,
        }
      }
      const first = matched[0].subject
      const modules = matched.filter(item => item.subject.id === first.id).map(item => item.module)
      const entries = ENTRIES.filter(entry => modules.some(module => module.id === entry.moduleId))
      return {
        scope: 'modules',
        subjects: [{
          id: first.id,
          name: first.name,
          moduleCount: modules.length,
          entryCount: entries.length,
        }],
        modules: modules.map(module => ({
          id: module.id,
          name: module.name,
          chapter: module.chapter,
          entryCount: entries.filter(entry => entry.moduleId === module.id).length,
        })),
        entries: entries.map(entry => ({ id: entry.id, title: entry.title, module: entry.module })),
        note: '用 homework_kb_read 读取选中条目的完整内容。',
      }
    }
    const subjectEntries = ENTRIES.filter(entry => entry.subjectId === subject.id)
    return {
      scope,
      subjects: [{
        id: subject.id,
        name: subject.name,
        moduleCount: subject.modules.length,
        entryCount: subjectEntries.length,
      }],
      modules: subject.modules.map(module => ({
        id: module.id,
        name: module.name,
        chapter: module.chapter,
        entryCount: subjectEntries.filter(entry => entry.moduleId === module.id).length,
      })),
      entries: subjectEntries.map(entry => ({ id: entry.id, title: entry.title, module: entry.module })),
      note: '用 homework_kb_read 读取选中条目的完整内容。',
    }
  },
}

/* ------------------------------------------------------------------ */
/* compute tool                                                        */
/* ------------------------------------------------------------------ */

const OPS = ['eval', 'compare', 'roots', 'linsolve', 'det', 'inverse', 'stats', 'convert', 'conv', 'dft']

const computeTool = {
  name: 'homework_compute',
  description: '确定性的数值计算与校验器，避免口算出错。支持：eval（求值，可带变量）、compare（两式数值比较，验证等式）、roots（多项式全部实/复根）、linsolve（解线性方程组）、det（行列式）、inverse（逆矩阵）、stats（均值/方差/标准差等）、convert（单位换算）、conv（线性/循环卷积）、dft（DFT/IDFT 样点）。计算后返回结果与独立校验信息，可直接写进答案。',
  parameters: {
    type: 'object',
    properties: {
      op: {
        type: 'string',
        enum: OPS,
        description: '运算类型：eval/compare/roots/linsolve/det/inverse/stats/convert/conv/dft。',
      },
      expression: {
        type: 'string',
        description: 'eval：要计算的表达式，如 "(1-cos(0.1))/0.1^2"；compare：左式。支持 + - * / % ^ ! 与 sin/cos/tan/sqrt/ln/log/exp/abs 等函数，常量 pi、e。',
      },
      right: { type: 'string', description: 'compare：右式。' },
      vars: {
        type: 'object',
        description: 'eval：变量表，如 {"R":10,"U":12}；只能传数值。',
      },
      tolerance: { type: 'number', description: 'compare：相对容差，默认 1e-9。' },
      angle: {
        type: 'string',
        enum: ['rad', 'deg'],
        description: '三角函数角度单位，默认 rad。',
      },
      coefficients: {
        type: 'array',
        items: { type: 'number' },
        description: 'roots：多项式系数，从最高次到常数项，如 [1,-3,2] 表示 x²-3x+2。',
      },
      matrix: {
        type: 'array',
        items: { type: 'array', items: { type: 'number' } },
        description: 'linsolve/det/inverse：n×n 系数矩阵，按行给出。',
      },
      vector: {
        type: 'array',
        items: { type: 'number' },
        description: 'linsolve：右端向量 b。',
      },
      data: {
        type: 'array',
        items: { type: 'number' },
        description: 'stats：样本数据。',
      },
      x: { type: 'array', items: { type: 'number' }, description: 'conv/dft：输入序列 x[n]。' },
      h: { type: 'array', items: { type: 'number' }, description: 'conv：卷积核序列 h[n]。' },
      n: { type: 'integer', description: 'conv：循环卷积点数；dft：变换点数 N。省略时分别取 N+M-1 和序列长度。' },
      mode: { type: 'string', enum: ['linear', 'circular'], description: 'conv：线性卷积（默认）或循环卷积。' },
      inverse: { type: 'boolean', description: 'dft：true 时计算 IDFT。' },
      value: { type: 'number', description: 'convert：待换算的数值。' },
      from: { type: 'string', description: 'convert：原单位，如 km、uF、MPa、C（摄氏请写 °C）。' },
      to: { type: 'string', description: 'convert：目标单位。' },
    },
    required: ['op'],
  },
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        op: { type: 'string' },
        result: { type: 'string' },
        checks: { type: 'array', items: { type: 'string' } },
      },
      required: ['op', 'result', 'checks'],
    },
    render(args, value) {
      const checks = value.checks.length > 0 ? `\n校验：${value.checks.join('；')}` : ''
      return [{ type: 'text', text: `${value.result}${checks}` }]
    },
  },
  async execute(args) {
    return runCompute(args)
  },
}

/* ------------------------------------------------------------------ */
/* plugin                                                              */
/* ------------------------------------------------------------------ */

const TOOLS = [searchTool, readTool, outlineTool, computeTool]

/** Register the knowledge base tools and the solving protocol section. */
export function apply(ctx) {
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'homework-assistant',
    order: 42,
    text: PROTOCOL,
  }))
  for (const tool of TOOLS) {
    ctx.effect(() => ctx.tools.register(tool))
  }
}

window.__ModuleLoader__.load({
  id: '@local/homework-assistant',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const DATA = __KB_DATA__
    const NS = 'homework-assistant'

    const DICT = {
      zh: {
        launcher: 'DSP 助手',
        launcherShort: 'DSP',
        launcherHint: '打开数字信号处理作业助手：查公式、方法、易错点，支持拍照解题',
        title: '数字信号处理作业助手',
        subtitle: 'DSP 知识库',
        close: '关闭',
        home: '首页',
        searchPlaceholder: '搜索知识点、公式或题型…',
        subjectsUnit: '个学科',
        entriesUnit: '条知识点',
        modulesUnit: '个模块',
        allSubjects: '全部学科',
        welcomeTitle: '查 DSP 公式，也能拍照解题',
        welcomeBody: '这个面板是 DSP 知识库：按模块浏览或搜索公式、方法、易错点和例题。要拍题求解，先关闭面板，回到对话输入框上传题目照片或粘贴截图，再发一句「做这道题」——我会先转写题目里的序列、指标与单位给你确认，再解题并校验数值。',
        usageTitle: '怎么用',
        usage1: '拍照：按 Esc 关闭本面板，在对话输入框拖入/粘贴照片（或点附件按钮），再发「做这道题」',
        usage2: '文字：直接发题目，例如「x[n]={1,2,1} 与 h[n]={1,1} 求线性卷积」',
        usage3: '解题：先转写题目 → 查知识库 → 计算校验 → 答案与易错点',
        photoBtn: '关闭面板，去上传照片',
        checklistTitle: 'DSP 答案自检',
        check1: '采样率、归一化频率（Nyquist=1）与单位是否写清？',
        check2: '卷积类型（线性/循环）与序列长度是否明确？',
        check3: 'DFT 点数、补零与频率分辨率是否对得上？',
        check4: 'Z 变换/系统函数的收敛域与稳定性是否说明？',
        check5: '数值是否由计算器得出，并做了时域与频域交叉验证？',
        hotTitle: '试试这些关键词',
        hot1: '预畸变',
        hot2: '窗函数',
        hot3: '多速率',
        subjectsTitle: '模块目录',
        formulas: '公式',
        steps: '方法步骤',
        pitfalls: '易错点',
        examples: '例题',
        related: '相关知识点',
        copy: '复制要点',
        copied: '已复制',
        answer: '解答',
        question: '题目',
        noResults: '没有匹配的知识点，换个关键词试试。',
        emptyEntry: '从左侧选择一个知识点查看公式与方法。',
        countLabel: '命中',
        tip: '提示：按 Esc 关闭',
      },
      en: {
        launcher: 'DSP helper',
        launcherShort: 'DSP',
        launcherHint: 'Open the DSP homework assistant: formulas, methods, pitfalls, photo solving',
        title: 'DSP homework assistant',
        subtitle: 'DSP knowledge base',
        close: 'Close',
        home: 'Home',
        searchPlaceholder: 'Search concepts, formulas or problem types…',
        subjectsUnit: 'subject(s)',
        entriesUnit: 'entries',
        modulesUnit: 'modules',
        allSubjects: 'All subjects',
        welcomeTitle: 'Look up DSP formulas, or solve from a photo',
        welcomeBody: 'This panel is the DSP knowledge base: browse or search formulas, methods, pitfalls and worked examples. To solve a photo, close the panel first, then upload or paste the problem photo into the chat composer and ask "solve this". The agent transcribes the sequences, specifications and units for confirmation before solving. Entry text is in Chinese.',
        usageTitle: 'How it works',
        usage1: 'Photo: press Esc to close this panel, drag or paste the photo into the composer (or use the attachment button), then ask "solve this"',
        usage2: 'Text: type the problem, e.g. "linear convolution of x[n]={1,2,1} and h[n]={1,1}"',
        usage3: 'Flow: transcribe → look up → verify numbers → answer and pitfalls',
        photoBtn: 'Close panel and upload a photo',
        checklistTitle: 'DSP answer checklist',
        check1: 'Are sample rate, normalized frequency (Nyquist=1) and units explicit?',
        check2: 'Is the convolution type (linear vs circular) and sequence length clear?',
        check3: 'Do DFT length, zero padding and frequency resolution agree?',
        check4: 'Are the ROC and stability stated for a Z-transform or system function?',
        check5: 'Were numbers computed and cross-checked in time and frequency domains?',
        hotTitle: 'Try these keywords',
        hot1: 'prewarping',
        hot2: 'window',
        hot3: 'multirate',
        subjectsTitle: 'Modules',
        formulas: 'Formulas',
        steps: 'Method',
        pitfalls: 'Common mistakes',
        examples: 'Worked example',
        related: 'Related entries',
        copy: 'Copy summary',
        copied: 'Copied',
        answer: 'Answer',
        question: 'Problem',
        noResults: 'No matching entry. Try another keyword.',
        emptyEntry: 'Pick an entry on the left to see formulas and methods.',
        countLabel: 'matches',
        tip: 'Press Esc to close',
      },
    }

    const CSS = [
      '.hwa-launch{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 5px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1;cursor:pointer;max-width:100%}',
      '.hwa-launch:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.hwa-launch[aria-expanded="true"]{color:var(--dsw-alias-brand-primary)}',
      '.hwa-launch-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.hwa-scrim{position:fixed;inset:0;background:var(--dsw-alias-bg-base);opacity:.6;pointer-events:auto}',
      '.hwa-wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:28px;pointer-events:none}',
      '.hwa-panel{pointer-events:auto;display:flex;flex-direction:column;width:min(1040px,100%);height:min(760px,calc(100dvh - 56px));background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);border:1px solid var(--dsw-alias-border-l1);border-radius:16px;overflow:hidden;box-shadow:0 18px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent)}',
      '.hwa-head{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.hwa-head-icon{display:flex;color:var(--dsw-alias-brand-primary)}',
      '.hwa-head-text{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.hwa-head-actions{margin-left:auto;display:flex;align-items:center;gap:6px}',
      '.hwa-title{font-size:15px;font-weight:600;letter-spacing:.2px}',
      '.hwa-sub{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hwa-chapter{font-size:12px;color:var(--dsw-alias-label-secondary);margin:-8px 0 12px}',
      '.hwa-close{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}',
      '.hwa-close:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}',
      '.hwa-body{flex:1;display:grid;grid-template-columns:288px minmax(0,1fr);min-height:0}',
      '.hwa-side{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}',
      '.hwa-search{padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.hwa-input{width:100%;box-sizing:border-box;padding:7px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}',
      '.hwa-input::placeholder{color:var(--dsw-alias-label-secondary)}',
      '.hwa-input:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.hwa-list{flex:1;overflow:auto;padding:6px 6px 14px}',
      '.hwa-subject{display:flex;align-items:center;gap:6px;width:100%;padding:7px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:left}',
      '.hwa-subject:hover{background:var(--dsw-alias-bg-layer-2)}',
      '.hwa-chevron{display:inline-flex;flex:0 0 auto;color:var(--dsw-alias-label-secondary);transition:transform .12s ease}',
      '.hwa-chevron-open{transform:rotate(90deg)}',
      '.hwa-count{margin-left:auto;font-size:11px;font-weight:400;color:var(--dsw-alias-label-secondary)}',
      '.hwa-module{margin:8px 8px 2px;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-entry{display:block;width:100%;padding:6px 8px 6px 22px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1.45;text-align:left;cursor:pointer}',
      '.hwa-entry:hover{background:var(--dsw-alias-bg-layer-2)}',
      '.hwa-entry[aria-current="true"]{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-brand-primary)}',
      '.hwa-entry-meta{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hwa-hot{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.hwa-hot-title{font-size:11px;color:var(--dsw-alias-label-secondary);margin:8px 0 2px;width:100%}',
      '.hwa-side-foot{padding:9px 12px;border-top:1px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-main{overflow:auto;padding:22px 26px 36px;min-height:0}',
      '.hwa-doc-title{font-size:19px;font-weight:650;line-height:1.35;margin:0 0 6px}',
      '.hwa-doc-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:14px}',
      '.hwa-tag{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-lead{font-size:13.5px;line-height:1.75;color:var(--dsw-alias-label-primary);margin:0 0 18px}',
      '.hwa-section{margin:0 0 20px}',
      '.hwa-section h3{display:flex;align-items:center;gap:7px;margin:0 0 9px;font-size:12px;font-weight:600;letter-spacing:.4px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-section h3::before{content:"";display:block;width:3px;height:12px;border-radius:2px;background:var(--dsw-alias-brand-primary)}',
      '.hwa-formulas{display:flex;flex-direction:column;gap:7px}',
      '.hwa-formula{padding:8px 11px;border-radius:8px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word}',
      '.hwa-ol,.hwa-ul{margin:0;padding-left:20px;font-size:13px;line-height:1.75}',
      '.hwa-ol li,.hwa-ul li{margin:3px 0}',
      '.hwa-ul-warn li::marker{color:var(--dsw-alias-state-warn-primary)}',
      '.hwa-example{border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:11px 13px;margin-bottom:9px;background:var(--dsw-alias-bg-layer-1)}',
      '.hwa-example-q{font-size:12.5px;line-height:1.7;color:var(--dsw-alias-label-primary);margin:0 0 6px}',
      '.hwa-example-a{font-size:12.5px;line-height:1.75;color:var(--dsw-alias-label-secondary);margin:0;white-space:pre-wrap}',
      '.hwa-example-label{font-size:11px;font-weight:600;color:var(--dsw-alias-brand-primary);margin-right:6px}',
      '.hwa-actions{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 18px}',
      '.hwa-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}',
      '.hwa-btn:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}',
      '.hwa-rel{display:flex;flex-wrap:wrap;gap:6px}',
      '.hwa-rel-btn{display:inline-flex;align-items:center;padding:4px 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}',
      '.hwa-rel-btn:hover{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}',
      '.hwa-hero{padding:6px 0 4px;max-width:640px}',
      '.hwa-hero h2{font-size:22px;font-weight:650;margin:0 0 10px}',
      '.hwa-hero p{font-size:13.5px;line-height:1.8;color:var(--dsw-alias-label-secondary);margin:0 0 18px}',
      '.hwa-stats{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}',
      '.hwa-stat{display:flex;flex-direction:column;gap:1px;padding:9px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);min-width:88px}',
      '.hwa-stat b{font-size:18px;line-height:1.2;font-weight:650}',
      '.hwa-stat span{font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-check{display:flex;flex-direction:column;gap:7px;margin:0 0 22px}',
      '.hwa-check-row{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-primary)}',
      '.hwa-check-row i{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:center;width:16px;height:16px;margin-top:2px;border-radius:50%;background:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-bg-base);font-style:normal;font-size:10px;font-weight:700}',
      '.hwa-subject-grid{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 20px}',
      '.hwa-chip{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}',
      '.hwa-chip:hover{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}',
      '.hwa-empty{padding:24px 4px;font-size:13px;color:var(--dsw-alias-label-secondary)}',
      '.hwa-tip{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:14px}',
      '.hwa-hit-head{display:flex;align-items:center;gap:8px;padding:4px 8px;font-size:11px;color:var(--dsw-alias-label-secondary)}',
      '@media (max-width:760px){.hwa-body{grid-template-columns:1fr;grid-template-rows:minmax(0,45%) minmax(0,1fr)}.hwa-side{border-right:0;border-bottom:1px solid var(--dsw-alias-border-l1)}.hwa-wrap{padding:10px}.hwa-panel{height:calc(100dvh - 20px)}}',
    ].join('')

    /* --------------------------------------------------------------- */
    /* small store                                                     */
    /* --------------------------------------------------------------- */

    let isOpen = false
    const openListeners = new Set()
    const subscribeOpen = (listener) => {
      openListeners.add(listener)
      return () => { openListeners.delete(listener) }
    }
    const getOpen = () => isOpen
    const setOpen = (next) => {
      if (isOpen === next) return
      isOpen = next
      for (const listener of openListeners) listener()
    }
    const useOpen = () => React.useSyncExternalStore(subscribeOpen, getOpen)

    let t = (key) => key
    let localeCtx = null
    const subscribeLocale = (listener) => (localeCtx ? localeCtx.subscribe(listener) : () => {})
    const getLocaleSnapshot = () => (localeCtx ? localeCtx.getSnapshot() : null)
    const useT = () => {
      React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
      return t
    }

    /* --------------------------------------------------------------- */
    /* data helpers                                                    */
    /* --------------------------------------------------------------- */

    const SUBJECTS = Array.isArray(DATA.subjects) ? DATA.subjects : []
    const ENTRIES = Array.isArray(DATA.entries) ? DATA.entries : []
    const BY_ID = new Map(ENTRIES.map((entry) => [entry.id, entry]))
    const COUNT_BY_SUBJECT = new Map()
    for (const subject of SUBJECTS) COUNT_BY_SUBJECT.set(subject.id, 0)
    for (const entry of ENTRIES) COUNT_BY_SUBJECT.set(entry.subjectId, (COUNT_BY_SUBJECT.get(entry.subjectId) ?? 0) + 1)

    function chapterShort(chapter) {
      const text = String(chapter || '')
      if (text.startsWith('第')) {
        const match = text.match(/^第[0-9、,，\-–—]+章/)
        return match ? match[0] : text.slice(0, 6)
      }
      if (text.startsWith('拓展')) return '拓展'
      return text
    }

    function weightedQuery(query) {
      const text = String(query || '').toLowerCase().trim()
      if (text === '') return []
      const weights = new Map()
      for (const raw of text.split(/\s+/)) {
        if (raw === '') continue
        weights.set(raw, 1)
        if (/[\u3400-\u9fff]/.test(raw) && raw.length > 2) {
          for (let index = 0; index + 1 < raw.length; index += 1) {
            const bigram = raw.slice(index, index + 2)
            if (!weights.has(bigram)) weights.set(bigram, 0.4)
          }
        }
      }
      return [...weights.entries()].map(([term, weight]) => ({ term, weight }))
    }

    function localSearch(query) {
      const terms = weightedQuery(query)
      if (terms.length === 0) return []
      const scored = []
      for (const entry of ENTRIES) {
        const fields = [
          [String(entry.title || '').toLowerCase(), 12],
          [(entry.keywords || []).join(' ').toLowerCase(), 8],
          [String(entry.module || '').toLowerCase(), 5],
          [String(entry.chapter || '').toLowerCase(), 4],
          [String(entry.subject || '').toLowerCase(), 4],
          [String(entry.brief || '').toLowerCase(), 3],
          [(entry.formulas || []).join(' ').toLowerCase(), 2],
          [(entry.steps || []).join(' ').toLowerCase(), 2],
          [(entry.pitfalls || []).join(' ').toLowerCase(), 2],
          [(entry.examples || []).map((example) => `${example.q} ${example.a}`).join(' ').toLowerCase(), 1.5],
        ]
        let score = 0
        for (const { term, weight } of terms) {
          const lengthBonus = 1 + Math.min(term.length, 8) / 10
          for (const [text, fieldWeight] of fields) {
            if (text.includes(term)) score += weight * fieldWeight * lengthBonus
          }
        }
        if (score >= 2.5) scored.push({ entry, score })
      }
      scored.sort((a, b) => b.score - a.score || a.entry.id.localeCompare(b.entry.id))
      return scored.slice(0, 60).map((item) => item.entry)
    }

    function entryToText(entry, tr) {
      const label = (key) => {
        const text = tr(key)
        return `${text}${/[\u4e00-\u9fff]/.test(text) ? '：' : ':'}`
      }
      const lines = [`[${entry.id}] ${entry.title}`, `${entry.subject} · ${entry.module}`]
      if (entry.chapter) lines.push(`教材：${entry.chapter}`)
      lines.push(entry.brief)
      if (entry.formulas && entry.formulas.length) lines.push('', label('formulas'), ...entry.formulas.map((item) => `- ${item}`))
      if (entry.steps && entry.steps.length) lines.push('', label('steps'), ...entry.steps.map((item, index) => `${index + 1}. ${item}`))
      if (entry.pitfalls && entry.pitfalls.length) lines.push('', label('pitfalls'), ...entry.pitfalls.map((item) => `- ${item}`))
      for (const example of entry.examples || []) lines.push('', `${tr('question')}: ${example.q}`, `${tr('answer')}: ${example.a}`)
      return lines.join('\n')
    }

    /* --------------------------------------------------------------- */
    /* components                                                      */
    /* --------------------------------------------------------------- */

    function BookIcon(props) {
      const size = props && props.size ? props.size : 18
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: 'M4 5.4C6.4 4 9.4 4 12 5.4 14.6 4 17.6 4 20 5.4V19c-2.4-1.4-5.4-1.4-8 0-2.6-1.4-5.6-1.4-8 0z' }),
      h('path', { d: 'M12 5.4V19' }),
      h('path', { d: 'M15.2 11.6l1.5 1.5 2.6-2.8', stroke: 'currentColor' }))
    }

    function Chevron(props) {
      return h('svg', {
        width: 12,
        height: 12,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        className: props && props.open ? 'hwa-chevron hwa-chevron-open' : 'hwa-chevron',
      }, h('path', { d: 'M9 5l7 7-7 7' }))
    }

    function CloseIcon() {
      return h('svg', {
        width: 16,
        height: 16,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        'aria-hidden': true,
      }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))
    }

    function Launcher(props) {
      const wide = !!(props && props.wide)
      const open = useOpen()
      const tr = useT()
      return h(React.Fragment, null,
        h('style', { key: 'css', dangerouslySetInnerHTML: { __html: CSS } }),
        h('button', {
          type: 'button',
          className: 'hwa-launch',
          title: tr('launcherHint'),
          'aria-label': tr('launcher'),
          'aria-expanded': open ? 'true' : 'false',
          onClick: () => setOpen(!open),
        },
        h(BookIcon, { size: 17 }),
        h('span', { className: 'hwa-launch-label' }, wide ? tr('launcher') : tr('launcherShort'))))
    }

    function Section(props) {
      return h('section', { className: 'hwa-section' },
        h('h3', null, props.title),
        props.children)
    }

    function EntryView(props) {
      const entry = props.entry
      const tr = useT()
      const [copied, setCopied] = React.useState(false)
      const mainRef = React.useRef(null)
      React.useEffect(() => {
        setCopied(false)
        if (mainRef.current) mainRef.current.scrollTop = 0
      }, [entry.id])

      const copy = () => {
        const text = entryToText(entry, tr)
        const done = () => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        }
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done)
          } else {
            done()
          }
        } catch (error) {
          done()
        }
      }

      const related = (entry.related || []).filter((id) => BY_ID.has(id)).slice(0, 5)

      return h('div', { className: 'hwa-main', ref: mainRef, tabIndex: -1 },
        h('h2', { className: 'hwa-doc-title' }, entry.title),
        h('div', { className: 'hwa-doc-meta' },
          h('span', { className: 'hwa-tag' }, entry.subject),
          h('span', null, entry.module),
          h('span', { className: 'hwa-tag' }, entry.id)),
        entry.chapter ? h('div', { className: 'hwa-chapter' }, `教材：${entry.chapter}`) : null,
        h('p', { className: 'hwa-lead' }, entry.brief),
        h('div', { className: 'hwa-actions' },
          h('button', { type: 'button', className: 'hwa-btn', onClick: copy }, copied ? tr('copied') : tr('copy'))),
        entry.formulas && entry.formulas.length
          ? h(Section, { title: tr('formulas') },
            h('div', { className: 'hwa-formulas' }, entry.formulas.map((formula, index) => h('div', { className: 'hwa-formula', key: index }, formula))))
          : null,
        entry.steps && entry.steps.length
          ? h(Section, { title: tr('steps') },
            h('ol', { className: 'hwa-ol' }, entry.steps.map((step, index) => h('li', { key: index }, step))))
          : null,
        entry.pitfalls && entry.pitfalls.length
          ? h(Section, { title: tr('pitfalls') },
            h('ul', { className: 'hwa-ul hwa-ul-warn' }, entry.pitfalls.map((pitfall, index) => h('li', { key: index }, pitfall))))
          : null,
        entry.examples && entry.examples.length
          ? h(Section, { title: tr('examples') },
            entry.examples.map((example, index) => h('div', { className: 'hwa-example', key: index },
              h('p', { className: 'hwa-example-q' }, h('span', { className: 'hwa-example-label' }, tr('question')), example.q),
              h('p', { className: 'hwa-example-a' }, h('span', { className: 'hwa-example-label' }, tr('answer')), example.a))))
          : null,
        related.length > 0
          ? h(Section, { title: tr('related') },
            h('div', { className: 'hwa-rel' }, related.map((id) => {
              const target = BY_ID.get(id)
              return h('button', {
                type: 'button',
                className: 'hwa-rel-btn',
                key: id,
                onClick: () => props.onSelect(id),
              }, target.title)
            })))
          : null)
    }

    function Welcome(props) {
      const tr = useT()
      return h('div', { className: 'hwa-main' },
        h('div', { className: 'hwa-hero' },
          h('h2', null, tr('welcomeTitle')),
          h('p', null, tr('welcomeBody')),
          h('div', { className: 'hwa-actions' },
            h('button', { type: 'button', className: 'hwa-btn', onClick: () => props.onClose() }, tr('photoBtn'))),
          h('div', { className: 'hwa-stats' },
            h('div', { className: 'hwa-stat' }, h('b', null, String(DATA.stats.subjects)), h('span', null, tr('subjectsUnit'))),
            h('div', { className: 'hwa-stat' }, h('b', null, String(DATA.stats.modules)), h('span', null, tr('modulesUnit'))),
            h('div', { className: 'hwa-stat' }, h('b', null, String(DATA.stats.entries)), h('span', null, tr('entriesUnit')))),
          h(Section, { title: tr('usageTitle') },
            h('ol', { className: 'hwa-ol' },
              h('li', null, tr('usage1')),
              h('li', null, tr('usage2')),
              h('li', null, tr('usage3')))),
          h(Section, { title: tr('checklistTitle') },
            h('div', { className: 'hwa-check' },
              ['check1', 'check2', 'check3', 'check4', 'check5'].map((key) => h('div', { className: 'hwa-check-row', key },
                h('i', null, '✓'),
                h('span', null, tr(key)))))),
          h(Section, { title: tr('subjectsTitle') },
            h('div', { className: 'hwa-subject-grid' },
              SUBJECTS.length === 1
                ? SUBJECTS[0].modules.map((module) => h('button', {
                  type: 'button',
                  className: 'hwa-chip',
                  key: module.id,
                  onClick: () => props.onOpenModule(module.id),
                }, module.name))
                : SUBJECTS.map((subject) => h('button', {
                  type: 'button',
                  className: 'hwa-chip',
                  key: subject.id,
                  onClick: () => props.onOpenSubject(subject.id),
                }, subject.name))))))
    }

    function Panel() {
      const open = useOpen()
      const tr = useT()
      const [query, setQuery] = React.useState('')
      const [expanded, setExpanded] = React.useState(() => {
        const next = new Set()
        if (SUBJECTS.length > 0) next.add(SUBJECTS[0].id)
        return next
      })
      const [activeId, setActiveId] = React.useState(null)
      const inputRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const listRef = React.useRef(null)
      const previousFocus = React.useRef(null)

      const closePanel = () => setOpen(false)

      React.useEffect(() => {
        if (!open) return undefined
        previousFocus.current = document.activeElement
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            setOpen(false)
          }
        }
        window.addEventListener('keydown', onKeyDown)
        const timer = window.setTimeout(() => {
          if (inputRef.current) inputRef.current.focus()
        }, 30)
        return () => {
          window.removeEventListener('keydown', onKeyDown)
          window.clearTimeout(timer)
          const previous = previousFocus.current
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
            previous.focus()
          }
        }
      }, [open])

      React.useEffect(() => {
        if (!activeId) return undefined
        const entry = BY_ID.get(activeId)
        if (!entry) return undefined
        setExpanded((current) => {
          if (current.has(entry.subjectId)) return current
          const next = new Set(current)
          next.add(entry.subjectId)
          return next
        })
        const timer = window.setTimeout(() => {
          const node = listRef.current && listRef.current.querySelector(`[data-entry-id="${activeId}"]`)
          if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ block: 'nearest' })
        }, 40)
        return () => window.clearTimeout(timer)
      }, [activeId])

      if (!open) return null

      const trapFocus = (event) => {
        if (event.key !== 'Tab' || !panelRef.current) return
        const focusables = panelRef.current.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }

      const results = query.trim() === '' ? null : localSearch(query)
      const activeEntry = activeId ? BY_ID.get(activeId) : null

      const selectEntry = (id) => {
        setActiveId(id)
      }

      const openSubject = (id) => {
        setQuery('')
        setExpanded((current) => {
          const next = new Set(current)
          next.add(id)
          return next
        })
      }

      const openModule = (moduleId) => {
        const first = ENTRIES.find((entry) => entry.moduleId === moduleId)
        if (first) setActiveId(first.id)
      }

      const toggleSubject = (id) => {
        setExpanded((current) => {
          const next = new Set(current)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }

      const rows = []
      if (results === null) {
        for (const subject of SUBJECTS) {
          const count = COUNT_BY_SUBJECT.get(subject.id) || 0
          const isExpanded = expanded.has(subject.id)
          rows.push(h('button', {
            type: 'button',
            className: 'hwa-subject',
            key: `s-${subject.id}`,
            onClick: () => toggleSubject(subject.id),
            'aria-expanded': isExpanded ? 'true' : 'false',
          },
          h(Chevron, { open: isExpanded }),
          h('span', null, subject.name),
          h('span', { className: 'hwa-count' }, String(count))))
          if (!isExpanded) continue
          for (const module of subject.modules) {
            const moduleEntries = ENTRIES.filter((entry) => entry.subjectId === subject.id && entry.moduleId === module.id)
            if (moduleEntries.length === 0) continue
            rows.push(h('div', { className: 'hwa-module', key: `m-${module.id}` },
              `${chapterShort(module.chapter)} · ${module.name}`))
            for (const entry of moduleEntries) {
              rows.push(h('button', {
                type: 'button',
                className: 'hwa-entry',
                key: entry.id,
                'data-entry-id': entry.id,
                'aria-current': activeId === entry.id ? 'true' : 'false',
                onClick: () => selectEntry(entry.id),
              }, entry.title))
            }
          }
        }
      } else if (results.length === 0) {
        rows.push(h('div', { className: 'hwa-empty', key: 'empty', 'aria-live': 'polite' }, tr('noResults')))
        rows.push(h('div', { className: 'hwa-hot', key: 'hot' },
          h('div', { className: 'hwa-hot-title' }, tr('hotTitle')),
          [tr('hot1'), tr('hot2'), tr('hot3')].map((word) => h('button', {
            type: 'button',
            className: 'hwa-chip',
            key: word,
            onClick: () => setQuery(word),
          }, word))))
      } else {
        rows.push(h('div', { className: 'hwa-hit-head', key: 'head', 'aria-live': 'polite' },
          `${results.length} ${tr('countLabel')}`))
        for (const entry of results) {
          rows.push(h('button', {
            type: 'button',
            className: 'hwa-entry',
            key: entry.id,
            'data-entry-id': entry.id,
            'aria-current': activeId === entry.id ? 'true' : 'false',
            onClick: () => selectEntry(entry.id),
          },
          entry.title,
          h('span', { className: 'hwa-entry-meta' }, `${entry.module} · ${entry.brief}`)))
        }
      }

      return h(React.Fragment, null,
        h('style', { key: 'css', dangerouslySetInnerHTML: { __html: CSS } }),
        h('div', {
          className: 'hwa-scrim',
          onClick: closePanel,
          onDragOver: (event) => event.preventDefault(),
          onDrop: (event) => event.preventDefault(),
        }),
        h('div', { className: 'hwa-wrap' },
          h('div', {
            className: 'hwa-panel',
            ref: panelRef,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': tr('title'),
            onKeyDown: trapFocus,
            onDragOver: (event) => event.preventDefault(),
            onDrop: (event) => event.preventDefault(),
          },
          h('header', { className: 'hwa-head' },
            h('span', { className: 'hwa-head-icon' }, h(BookIcon, { size: 20 })),
            h('div', { className: 'hwa-head-text' },
              h('span', { className: 'hwa-title' }, tr('title')),
              h('span', { className: 'hwa-sub' }, `${DATA.book ? `教材：${DATA.book.authors}《${DATA.book.title}》 · ` : ''}${DATA.stats.modules} ${tr('modulesUnit')} · ${DATA.stats.entries} ${tr('entriesUnit')}`)),
            h('div', { className: 'hwa-head-actions' },
              h('button', {
                type: 'button',
                className: 'hwa-btn',
                onClick: () => {
                  setActiveId(null)
                  setQuery('')
                },
              }, tr('home')),
              h('button', { type: 'button', className: 'hwa-close', 'aria-label': tr('close'), title: tr('close'), onClick: closePanel }, h(CloseIcon)))),
          h('div', { className: 'hwa-body' },
            h('aside', { className: 'hwa-side' },
              h('div', { className: 'hwa-search' },
                h('input', {
                  className: 'hwa-input',
                  ref: inputRef,
                  type: 'search',
                  value: query,
                  placeholder: tr('searchPlaceholder'),
                  'aria-label': tr('searchPlaceholder'),
                  onChange: (event) => setQuery(event.target.value),
                })),
              h('div', { className: 'hwa-list', ref: listRef }, rows),
              h('div', { className: 'hwa-side-foot' }, tr('tip'))),
            activeEntry
              ? h(EntryView, { entry: activeEntry, onSelect: selectEntry })
              : h(Welcome, { onOpenSubject: openSubject, onOpenModule: openModule, onClose: closePanel })),
          )))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        localeCtx = ctx.locale
        ctx.effect(() => ctx.locale.register(NS, 'zh', DICT.zh))
        ctx.effect(() => ctx.locale.register(NS, 'en', DICT.en))
        t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'homework-assistant',
          order: 20,
          label: () => t('launcher'),
        }, Launcher))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'homework-assistant',
          order: 30,
          label: () => t('title'),
        }, Panel))
      },
    }
  },
})

# 数字信号处理作业助手

面向大学「数字信号处理（DSP）」课程的作业助手插件，安装在 DeepSeek Harness 的 `desktop` profile 中。

**对应教材**：高西全、丁玉美《数字信号处理》（第五版），西安电子科技大学出版社。知识库模块按教材章节标注（第1–9章、上机实验），作答使用教材记号（序列 `x(n)`、系统函数 `H(z)`、DFT `X(k)`）。

## 安装（DeepSeek Harness）

1. 打开 **设置 → 插件**（Plugins）→ **Add plugin**，选择本目录。
2. 安装并启用后，左侧栏底部出现「DSP」图书按钮；Host 工具 `homework_kb_*` 与 `homework_compute` 立即可用。
3. 修改 `kb-src/` 后运行 `tools/build.mjs` 重新生成 `lib/kb.js` 与 `client.js`，刷新页面即可看到面板更新。

## 功能

- **DSP 知识库**：15 个模块、67 条知识点，覆盖离散信号与系统、频域分析（序列 FT / Z 变换）、DFT/FFT、网络结构、IIR/FIR 设计、多速率、有限字长、实现与实验，并含谱估计、自适应、变换域等拓展；每条都标注教材章节。
- **四个工具**：`homework_kb_outline`、`homework_kb_search`、`homework_kb_read`、`homework_compute`（eval / compare / roots / linsolve / det / inverse / stats / convert / conv / dft）。
- **解题协议**：每次做题前先查库，再分步推导；所有数值运算交给计算器并做时域/频域交叉校验，最后给出答案、步骤与易错点。
- **拍照解题**：把题目照片拖入输入框（或粘贴截图），说一句「做这道题」。助手会先转写照片里的序列、N 值、采样率、通带/阻带指标与单位，复述给你确认，再解题；看不清的地方会明确要求补拍，而不是猜测。
- **知识库面板**：点击左侧栏 Settings 旁的图书图标（「DSP 助手」），可搜索/浏览知识点，查看公式、方法步骤、易错点与例题。

## 使用

1. 打开面板：左侧栏底部的图书图标。
2. 做题：直接在对话里发题目文字，或拖入题目照片后说「做这道题」。
3. 需要检查某一步时，把该步连同原题发出来，助手会按知识库复核并给出验证方式。

## 结构

| 路径 | 作用 |
|---|---|
| `index.js` | Host 插件：注册 4 个工具与解题协议提示词 |
| `lib/kb.js` | 生成的知识库数据（勿手改） |
| `lib/search.js` | 关键词检索（中文二元切分 + 字段加权） |
| `lib/compute.js` | 无依赖的表达式求值、多项式求根、线性代数、统计、单位换算 |
| `client.js` | 生成的浏览器模块：侧边栏按钮 + 知识库面板（勿手改） |
| `src/client.template.js` | 面板源码模板 |
| `kb-src/` | 知识库源文件（`taxonomy.json` + 条目 JSON） |
| `kb-src/archive/` | 早期全学科知识库备份，未参与构建 |
| `tools/build.mjs` | 校验并生成 `lib/kb.js` 与 `client.js` |
| `tools/sync-meta.mjs` | 按 `taxonomy.json` 同步条目的模块名与教材章节 |
| `test/smoke.mjs` | 数据完整性、章节映射、检索、计算与客户端模块注册测试 |

## 重新构建

```powershell
& 'C:\Users\29221\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' tools/build.mjs
& 'C:\Users\29221\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe' test/smoke.mjs
```

## 限制

- 拍照解题依赖所用模型的多模态能力；模型不能看图时只能处理文字题目。
- 知识库是应试向的精选条目（每模块 3~6 条），不是教材全文；未覆盖内容会说明并改用标准方法。
- 有限字长、谱估计等条目给的是标准结论与常用公式，具体工程实现仍需结合器件手册与仿真验证。

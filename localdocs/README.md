# Uniswap 中文本地化工作区

本目录保存 Uniswap 文档的中文译文、术语和维护工具。官方英文源仍位于仓库根目录的 `content/`；本地化工作只维护中文覆盖内容，不复制完整英文站，也不改动上游页面。

- 中文译文和导航：`translations/zh-CN/`，沿用英文源文件的相对路径。这里只存放实际翻译内容。
- 源基线：`source-manifest.json` 记录来源仓库、基线 Git 提交和每个源文件的 SHA-256。旧版原文通过源仓库 Git 历史读取，不另存整份英文快照。若某个来源没有可用历史，再为该来源保留必要快照。
- 术语建议：`glossary/zh-CN.json`，仍需人工审核。
- 翻译状态：`translation-status.json` 记录试点页的源版本、模型和审核状态。
- 本地预览：`preview/`，使用 Docusaurus。它只预览中文译文，不替代官网的生产构建或发布流程。

## 本地预览

在 `preview/` 目录运行：

```sh
npm ci
npm start
```

生产构建使用 `npm run build`。Docusaurus 构建前会把当前译文和所需资源放进被忽略的 `preview/docs/` 生成目录。这是可重建的构建输入，不是第二份需要维护的文档源；请在 `translations/zh-CN/` 修改译文。

预览使用本地实现的选项卡和提示框，外观及行为不保证与官网完全一致。尚未翻译的内部文档链接指向官网。帮助表单的真实目标尚未确认，因此预览不提供该链接。翻译标题产生的锚点也需要在发布前核对。

## 检查源文件变化

```sh
node scripts/check-source.mjs /path/to/uniswap
```

命令将当前 `content/` 与 `source-manifest.json` 中的基线哈希比较，报告新增、变更、缺失和未变化的文件。命令不会修改译文、推进基线、自动翻译或发布。

需要查看基线版本的原文时，使用清单中的 `source_commit` 从源仓库 Git 历史读取。例如：

```sh
git -C /path/to/uniswap show <source-commit>:content/<relative-path>
```

可运行 `node scripts/report-coverage.mjs` 查看译文文件覆盖率；此数字不代表内容已完成或审核通过。翻译工作结束后，可运行 `node scripts/verify-translations.mjs` 检查页面覆盖和部分结构性问题。检查无法证明译文忠实或取代人工审核。

## 审核状态

译文和术语尚需人工审核。翻译任务请求了 `haiku`，但试点子代理的运行记录显示实际模型为 `group/openai-easy`。该模型是否符合小模型要求尚未确认。术语如“代理程序”“头寸”和 `hooks` 需结合站点语境确认。当前没有完整站点的自动化增量翻译或审核系统。

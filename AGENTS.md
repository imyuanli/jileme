# AGENTS.md

> 本文件用于约束 AI（及人类协作者）在 `jileme` 仓库内的开发行为。
> 任何代码改动前必须先阅读本文件，并优先遵守本文件中更具体的项目规则。

## 1. 项目定位

- `jileme` 是一个生活记录系统，当前阶段先完成登录、工作台和记账入口。
- 后续模块会逐步扩展到日记、目标、笔记、打卡、日程等生活记录场景。
- 代码演进要服务于长期可维护性：页面负责交互，API 负责业务入口，服务端工具负责后端能力。

## 2. 技术栈与基础约定

- 框架：Next.js 16 App Router。
- 运行时：React 19、TypeScript strict mode。
- 样式：Tailwind CSS v4、shadcn/ui、CSS 变量主题。
- 后端与认证：Supabase 通过服务端封装访问，不在前端组件中散落直连。
- 路径别名：`@/*` 指向项目根；新增导入优先使用 `@/...`，避免多层 `../../` 回溯。
- 包管理：npm；不要随意新增依赖，确需新增时先说明必要性和影响。

## 3. `/api/**` 后端入口规则

- 前端业务请求必须统一通过 `/api/**` 触发。
- `app/api/**/route.ts` 是 Web 和未来 App 共用的后端入口，不为 App 另起一套重复后端逻辑。
- 页面、组件、hooks 不应直接调用 Supabase、数据库或第三方后端业务接口。
- Supabase 登录、退出、当前用户、记账等能力应收口到 API Route Handler，再由前端调用。
- API 请求参数和返回结构必须有清晰的业务类型契约，避免每个接口各自定义成功和失败格式。
- `app/api/**/route.ts` 的实际返回必须匹配前端约定的类型契约。
- Route Handler 中不要把 Supabase 原始错误、token、cookie、密钥或隐私数据直接返回给客户端。

## 4. 前端请求、SWR 与接口契约规则

- 通用请求基础设施统一放在 `lib/request.ts`，封装 fetch、headers、JSON 解析、错误处理和鉴权失败处理。
- 查询类数据默认使用 `useSWR`，不要在组件里裸写 `fetch("/api/...")`。
- 写入、登录、删除、更新等 mutation 默认也通过 `/api/**`，可使用 `useSWRMutation` 或基于 `lib/request.ts` 的业务封装。
- 新增业务 hooks 可按模块放在 `hooks/**` 或对应业务目录内，但底层请求必须复用 `lib/request.ts`。
- 前后端必须定义业务请求参数和返回类型，推荐放在 `lib/api/**`，也可按业务域拆分为 `lib/api/auth.ts`、`lib/api/accounting.ts` 等。
- 组件只处理 loading、错误提示、成功跳转和渲染状态，不承载底层 fetch、错误解析、鉴权跳转等通用逻辑。

## 5. 组件复用规则

- UI 优先复用 `components/ui/**` 中已有 shadcn 组件。
- 缺少基础组件时，优先通过 shadcn 组件体系补齐，不要手写重复基础组件。
- 使用 `components/ui/**`、shadcn 或业务基础组件时，默认不得通过 `className` 覆盖组件已有视觉规格；无明确产品或布局原因，不要改高度、内边距、字号、圆角、阴影、边框、背景、颜色、focus/hover 状态等基础样式。
- `Input`、`Select`、`Textarea`、`Button` 等表单和交互组件必须保持统一规格，不得让同类组件在不同页面出现不同高度、阴影、字号和内边距。
- 确需样式差异时，优先扩展基础组件、增加 variant 或抽业务组件；仅允许在调用处补充外层间距、宽度、定位、响应式容器适配等布局类样式，复杂覆盖必须说明原因。
- 业务组件优先按模块沉淀，避免把复杂 JSX 全堆在 page 文件里。
- 图标统一优先使用 `lucide-react`。
- 合并或条件拼接 `className` 时使用 `cn()`（来自 `@/lib/utils`），不要手动拼接复杂字符串。

## 6. 主题色与样式规则

- 新 UI 必须尽量使用主题变量和语义化 Tailwind 类，例如：
  - `bg-background`
  - `text-foreground`
  - `bg-card`
  - `text-card-foreground`
  - `text-muted-foreground`
  - `border-border`
  - `bg-primary`
  - `text-primary-foreground`
- 尽量不要单独开新颜色，不要在组件里散落十六进制颜色或临时色板。
- 如果确实需要新增产品色，应先沉淀到 `app/globals.css` 的 CSS 变量，再通过语义类或变量使用。
- 保留 `jileme` 当前温暖、纸张、生活记录的视觉气质，但实现上要走主题系统。
- 圆角、阴影、边框优先沿用主题变量和现有组件风格，避免每个页面单独发明一套视觉规则。

## 7. 文案与产品表达

- 当前阶段不强制引入 i18n；除非用户明确要求，不要为了规范额外引入 `next-intl`。
- 用户可见文案要保持简洁、温暖、生活化，符合 `jileme` 记录类产品定位。
- 大量重复文案或跨页面复用文案，应优先抽成常量或配置，避免散落难维护。

## 8. 服务端与安全规则

- 服务端 Supabase helper 应放在 `lib/supabase/**` 或 `lib/server/**`。
- 敏感环境变量只能在服务端读取；只有 `NEXT_PUBLIC_` 前缀变量可以暴露给客户端。
- 认证和权限判断优先在 API Route Handler 或服务端 helper 中统一处理。
- 不要在客户端组件中暴露 service role key、访问 token、cookie 详情或数据库内部结构。
- 服务端错误返回给客户端时要脱敏，只返回可展示的错误信息和稳定错误码。

## 9. 代码风格

- 遵守 `.prettierrc`：不写分号、双引号、2 空格缩进、行宽 100、`trailingComma: "es5"`。
- 文件名优先使用 kebab-case。
- TypeScript 优先写明确类型，避免无意义的宽泛类型。
- 注释只解释为什么、约束和权衡，不逐行复述代码做了什么。
- 不做与当前任务无关的重构、格式化或目录调整。

## 10. 验证与协作

- 修改代码前先检查相关文件和当前 git 状态，尊重用户已有改动。
- 不回退、不覆盖、不清理与当前任务无关的变更。
- 未经用户明确要求，不执行 `git commit`、`git push`、创建或合并 PR。
- 修改完成后，优先只对本次改动文件运行目标格式检查、ESLint 和 TypeScript 检查。
- 未经用户明确要求，不默认启动开发服务器、不默认运行全仓 build。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---
name: weaver-e10-builder
display_name: 泛微E10智能搭建Skill
display_name_en: E10 Builder
description: 泛微E10智能搭建skill v2（通用版），辅助编写泛微Ebuilder自定义应用，对应CLI版本1.8.24
description_zh: 泛微Ebuilder低代码应用智能搭建工具 v2（通用版），辅助编写自定义应用（表单/流程/列表/动作流/权限/分组/编号等），与 e10-cli 配套使用，当前对应 CLI 版本 1.8.24。
description_en: E10 Ebuilder low-code app builder skill v2 (general) — helps build Weaver E10 custom apps (forms/workflows/lists/actionflows/permissions/groups/numbering) via e10-cli, currently paired with CLI 1.8.24.
category: coding
version: 1.8.24
author: 泛微网络科技股份有限公司
auto: true
---

# Ebuilder 智能搭建 Skill

## 使用前提

- **版本必须匹配**：`e10-cli --version` 应与 frontmatter 的 `version` 一致；不一致时命令/选项/文档可能对不上。
- **鉴权**：仅在即将远程查询或写入前运行 `e10-cli auth status`；同一连续阶段不重复检查，切换系统地址、profile 或凭证后必须重新确认。
- **首次安装（还没装 CLI、本目录没有 `references/`）**：先读本 skill 根目录的 `INSTALL.md`（不需要 CLI），按它安装 CLI —— 在线 `npm install -g weaver-e10-builder`，离线用 `npm install -g ./weaver-e10-builder-<版本>.tgz`。装好 CLI 后运行 `e10-cli auth status`，完整文档（含 `references/common/guide-install.md`）会自动同步进本目录。
- **文档随 CLI 分发**：CLI 已装、但读 `references/...` 提示文件不存在时，跑 `e10-cli skill sync` 或重跑 `e10-cli auth status` 补齐。
- 安装/升级、skill 重装、WorkBuddy 注意事项 → `references/common/guide-install.md`（CLI 安装后才会同步；还没装 CLI 时先看根目录 `INSTALL.md`）。

## 核心理念

> **默认一份完整业务方案落在一个主应用。** 需求明确指定已有应用、跨应用资源或独立业务边界时，按实际范围处理，并在 `plan.md` 中标明每项资源的所属应用和跨应用关系。

```
一份完整业务方案 → 一个主应用（默认）
 └→ 应用下的资源: 表单 → 流程 → 菜单 → 页面
跨应用/已有应用增强 → 按实际边界规划并明确资源归属
```

接到需求不要一上来就写页面代码。先想清楚这一个应用下需要哪些表单、字段怎么设计、流程怎么走。

**能力范围**：应用与资源、表单与字段、视图与按钮、流程与动作流、设计器报表、权限、页面、数据操作，以及从接口文档批量创建 ESB 系统接口。具体能力、命令与限制以本页决策树路由到的 `_catalog.md` 和 `references/` 为准；规划时应一次覆盖需求中已明确的配置项，不因主文档未枚举某条命令而遗漏。

---

## 流程类型与默认路径

默认使用 **EB 表单**及应用内流程。只有需求明确要求原生流程表单、工作流程或流程中心建流程时，才切换到 `wf-form` / `workflow create-workflow`；不确定且选择会改变资源归属时，先向用户确认。EB 流程与原生工作流程的表单、资源 ID、接口不可混用；公文流程是原生工作流程的特殊类型。详见 `references/workflow/guide-workflow.md`。

---

## 执行流程

面向非编程用户：主动把模糊需求翻译成精确的资源设计。

0. **环境**：仅在即将远程查询/写入前跑 `e10-cli auth status`；切已有环境用 `auth profile use <name>`，新环境用 `auth set --eteamsid "<ETEAMSID>" --base-url <url>`（ETEAMSID 从浏览器 Cookies 复制，不走 `auth login`）。
1. **判断复杂度**：涉及 2+ 模块（应用/表单/流程/页面）→ 进入规划；单步改字段、查数据 → 直接执行。
2. **规划**（复杂需求必经）：
   - 先写 **0.1 方案澄清与可行性预检**：需求理解、待确认项（问题/选项/建议/影响/决策）、可做/部分可做/做不到及证据等级、验收判据；按 `references/common/capability-boundaries.md` 判定，不得把「CLI 没暴露」写成「平台不支持」。
   - 每张表单建表前确认初始布局类型 **FLOW / EXCEL**（该初始类型建后不可切换；已有表单可另建不同类型的视图布局）；出现布局样表时按 `references/form/layout/planning.md` 解析。
   - 按 `references/common/map.md` 识别资源与依赖，按 `references/common/guide-plan-template.md` 写 `plan.md`；每条要求有归属和来源，布局样表逐行保留，禁止预勾。
   - 写完打开 `plan.md` 与用户**一次集中确认**（此时所有 `[ ]` 保持未勾；只有新的实质业务选择才再次询问）。
3. **执行**：最多三段，每段结束停下确认。
   - 段① 应用、角色、表单与视图；段② 流程与自动化；段③ 报表、菜单与页面。
   - **批量走 `spec`，单条走命令**：跨 ≥2 个关联资源的搭建（新建应用并按需求搭建、从零搭建、一次建多张表、批量建流程）→ 把 plan.md 转成 `app.spec.json`，用 `spec plan` → `spec apply` 一次建完，不要退化成逐条 `app create` / `form create` / `workflow`。只建一个空应用 / 一张表 / 一个视图，或改一个已有字段、视图、流程节点 → 直接用对应单条命令。plan.md 仍是进度清单，spec 是执行载体；菜单、页面、发布和高级设置不在 spec 内，用单条命令补。
   - **一份业务方案默认「表单 spec + 流程 spec」两份，不按业务域拆**：schema 对 `workflows/节点/出口` 不设上限，但 `forms[]` **单份最多 50 张**；≤50 张就全部放进同一个 `forms[]` 一次 validate → plan → apply，超过 50 张时按「前置/基础表 → 业务表」拆两份并显式引用 `objId`。plan.md 的功能批次/阶段只用于勾选进度，不是拆分理由。大 spec 用 `--summary`、`--concurrency`、`@文件`。
   - 以 plan 为唯一清单，按功能批次执行，逐项销号并回填真实 ID；无法完成的保留 `[ ]` 并注明原因。
   - 0.1 中 P0/阻断项未解决、或用户未确认前不进入写入；执行中出现新的实质业务选择才再次确认。
   - 布局样表按交付物选择[表单布局路径](references/form/layout/layout-overview.md)。直接还原到一张表单时，由 CLI 创建字段与初始布局，观察原图并确认样式后再编译、应用。

**关键约束**
- **系统语言开关是租户级设置**：`form field-lang language enable|disable` 会影响该租户所有用户。启用任何语言前，必须先向用户确认语言代码与影响范围，未经确认不得执行。
- 配置必须通过当前 `e10-cli` 支持的命令完成；没有对应命令就如实告知，不得写临时 `.mjs` 脚本或让用户操作浏览器代做。能力边界见 `references/common/capability-boundaries.md`；结论必须带证据等级（平台回执/回读字段/命令表/未证实）。
- **spec 是执行载体，不是能力边界**：spec 白名单外的权限主体（全员/人员/部门/分部/岗位/矩阵/导入导出/归档）、菜单、页面、发布、流程高级设置等，必须由 Agent 在 `spec apply` 后用对应单条命令补齐并回读；**不得把「请到页面手工配置」写进 plan 或交付说明**。确实没有 CLI 能力的，才说明证据等级和平台路径交用户决策。
- Windows 环境，注意命令行兼容性；少说废话，直接干活。
- 写代码按模板直接出完整代码，写完用 `e10-cli check` 验证。
- 解析 Word 用 `e10-cli docx read`，禁止自写 python-docx；必须逐张 Read `_images/` 图片并写回 md，布局表格保留空白、同排与合并关系。

---

## 决策树

> **根据用户需求自动加载对应子文档，不要一次性读取全部 reference。**
>
> **动作流两种用法**：动作流「生成」一律走 native `e10-cli actionflow generate`（语义 plan → 编译 → preflight → 保存并启用 → 正式回读，event 节点自带流程节点触发绑定，**推荐**）；`e10-cli workflow action` 仅作动作流管理（`list-node`/`clear-node` 查清节点绑定、`delete`/`disable`/`batch-delete` 禁用删除动作流 app）。本表字段赋值/节点附加操作（actionType=0）用 `e10-cli workflow save-action`。
> ```bash
> e10-cli actionflow component-list                          # 列已登记组件
> e10-cli actionflow component-describe <type>               # 读组件契约
> e10-cli actionflow generate '{"planFile":"@plan.json","appName":"AI-名称"}'  # 生成+保存并启用+正式回读；planFile 必须以 @ 引用文件（@plan.json 或 @绝对路径），CLI 强制要求 @ 前缀
> e10-cli workflow action list-node <wf> <node>             # 查节点绑定；clear-node 清；delete/disable 删动作流
> ```

| 用户关键词 | 加载文档 |
|-----------|---------|
| 表单布局源码、表单级 ecode、表单 JS 代码块、JSSDK、代码校验、明细代码汇总、字段事件脚本、表单组件复写 | 先读 `references/form/layout/code-block/code-block-guide.md` 选代码层级和 CLI 写入命令，再按效果读取该目录对应 JSSDK 专题；**布局源码 ecode 由 CLI 编码，不要手改 `sourceCode.ecode`；手工调接口必须用 `encodeURI`，不能用 `encodeURIComponent`（设计器用 `decodeURI` 读取）** |
| 写plan、搭建计划、plan.md、资源梳理、搭建模板、必做项清单、完整实施方案、需求映射、能力地图、跨资源依赖、**方案澄清、可行性预检、哪些做不到**、平台架构、Ecode、Ebuilder应用、默认台账与菜单 | 先读 `references/common/map.md` 识别资源、配置与依赖；做 0.1 方案澄清与可行性预检时同时读 `references/common/capability-boundaries.md`；再按 `references/common/guide-plan-template.md` 写资源清单与功能批次 plan |
| **批量搭建**：新建应用并按需求搭建、从零搭建、按需求搭建、严格按照需求搭建、一次建多张表、批量建表、批量建流程、表单 spec、流程 spec、spec 分两份、流程引用已有表单、应用+表单+流程、完整业务方案落地、一次创建多个资源、app.spec.json、spec、spec plan/apply、幂等、重复执行不重复建、断点续跑、apply 并发、不按业务域拆分、plan 语义预检、条件类型算子、选项值不存在、出口完备性、EXIT_AMBIGUOUS、图连通、孤立节点、不可达、到不了结束、--strict、未解析组织引用、plan --reset、EBuilder 自关联、上级单位、sformId 指向自身、form:本表 key、归档节点、archive、结束节点 end、confirm 是确认会签、spec plan --state 文件不存在、固定列预检、dataKey 保留字、所有人可查看、全员查看、普通员工可查看、allowEveryone、默认收权、spec 外补全、请到页面手工配置、单条命令补齐、节点菜单设置、menuSettings、menu-setting、意见征询、转办、抄送、表单日志、修改意见、modifyOpinion、自定义菜单、customMenus、custom-menu、创建流程菜单、短信菜单、自定义按钮、文档比对、节点校验、node validate、提交校验 | `references/common/guide-app-spec.md`（**批量/成套搭建默认走 spec**：≥2 个关联资源一次 plan → apply；**一份业务方案默认「表单 spec + 流程 spec」两份；forms 单份最多 50，超了按前置→业务拆**；**表单 spec 与流程 spec 必须分开，混写直接拒绝**；流程 spec 只引用外部表单 `obj:<objId>`；**EBuilder 自关联用 `sformId:"form:<本表key>"`，支持，不会判环**；**归档=平台自动创建的结束节点，links 写 `to:"end"`，不要声明 archive 节点**） |
| 安装、升级、装不上、skill remove、skill sync、references 文档缺失、WorkBuddy | `references/common/guide-install.md` |
| 支不支持、能不能做、能力边界、不支持的能力、**证据等级、CLI 没暴露** | `references/common/capability-boundaries.md`（结论必须带证据等级，命令表不能当平台不支持） |
| **单条/局部**：只建一个空应用、只建一张表或一个视图、改一个已有字段/视图/流程节点、app 列表/详情/改名/删除 | 用对应单条命令；应用增删改查见 `references/common/ref-cli-commands.md`，改字段/视图/节点见各自的 form、workflow 文档。**要成套搭出应用下的表单/流程 → 走上一行 spec** |
| 启用应用、停用应用、发布到前台、发布应用、取消发布、应用发布信息、前台入口、应用名多语言、应用英文名、app enable/disable/publish/unpublish/publish-info、app lang | `references/app/guide-app-publish.md`（启用→发布→改发布信息→取消发布的先后关系 + 停用会收回发布态 + 多语言整份写回） |
| 应用设置、菜单设置、电脑端显示/隐藏/不显示、多级菜单全部收起/展开、移动端显示、默认首页、字段权限启用/禁用、app setting get/set | `references/app/guide-app-settings.md`（publishInfo 层；与前台发布配置 / app range 区分） |
| 门户、portal、门户页面、门户目录、指定URL、移动端门户、门户使用范围、门户默认首页、portal page、新建门户、删除门户、系统门户、登录首页、门户和页面的区别、门户多页签、选项卡、页签管理、portal page tab | `references/portal/guide-portal.md`（**门户=全系统级、登录后直接看到的入口，按使用范围/禁用/默认首页控制可见；Ebuilder 页面=单个应用内资源**；门户树 mainpage，PC/移动端两棵；新建/修改/删除、四类权限、多页签 `tab add/rename/hide/show/order/delete`） |
| 应用管理权限、管理对象、应用管理员、添加/移除管理权限、内联权限分组、权限分组、分组成员、app manager、app manager group | `references/app/guide-app-manager.md`（管理对象 + publishInfo.rightGroupList；区别于独立「权限组」页） |
| 应用访问权限、PC／移动端允许或禁用、内联分组功能、应用资源统一授权 | `references/app/guide-app-permission.md` |
| 应用设置「权限组」的成员、资源功能权限和表单数据范围 | `references/app/guide-app-usage-group.md` |
| 应用权限调整：按主体查询并批量复制、转移、删除资源权限 | `references/app/guide-app-permission-batch.md` |
| 字段联动、字段值带出、HRM 属性带出、relateFrom、form relate、跨表带出赋值、FormDataLinkage、多跳带出、关联客户带出客户类型、field-linkage、Text字段赋值名称、SQL联动、field-linkage add-sql、SQL查询赋值、SQL可视化配置、add-visual、可视化配表 | `references/form/guide-field-linkage.md`（按来源选择直接带出、HRM 带出、动作流联动、SQL 联动或 SQL可视化配置；**SQL 联动不依赖台账/数据列表接口**；含单跳/多跳、--hops、add-sql 与 add-visual spec 写法） |
| 函数联动、本表字段间公式赋值、赋值式公式、EXCEL 公式联动、字段自动计算、form formula-linkage、wf-form formula-linkage、流程表单函数联动、触发事件、模块字段不能作目标 | `references/form/guide-formula-linkage.md`（四套联动对比 + 赋值式语法 + 触发事件表 + 模块字段 + 流程表单那条路由 + 常见报错） |
| 鉴权、登录、ETEAMSID、多环境、profile、切换环境 | `references/auth/guide-auth.md` |
| 表单数据读写、formClient、list/get/save/update/remove、values/display/items、options、optionId、optionIds、optionMap、detailRows、subFormId、回读校验、字段类型 | `references/coding/guide-form-crud.md`（前端代码；一个表单一个 client） |
| form data add、form data list、form data delete、写入数据、查询数据、删除数据 | `references/form/guide-form-data.md` |
| 编辑回显、handleEdit、row.values、row.display、row.items、Browser/Upload 回填、数据回填 | `references/coding/guide-edit-backfill.md`（前端代码） |
| 显示属性联动、显隐联动、条件显示、form linkage、为空/不为空条件、NULL 算子 | `references/form/guide-form-linkage.md` |
| 新建表单、form create、EB表单创建流程、fields.json、固定列名、数据库保留字、dataKey 冲突 | `references/form/guide-create-form.md`；确定具体字段参数时再读 `references/form/ref-form-fields.md` |
| 虚拟表、虚拟表单、绑定数据源、业务表展示、数据加工结果 | `references/form/guide-virtual-form.md`；字段类型按来源映射，不按普通字段重新猜测 |
| 表单布局、从样图制作模板、套用模板、微调已有布局、直接还原图片或 Excel | [表单布局总览](references/form/layout/layout-overview.md) |
| PC 表格式高级模板、模板复制新建、表格版／淡蓝水晶／公文样式 | [PC 高级模板指南](references/form/layout/template/advanced.md)（复制、新建、编辑及 PC 样例） |
| 移动表格式高级模板、标准版／蓝色商务／青蓝冰水、移动模板复制新建与 CSS、移动布局模板应用 | [移动端高级模板指南](references/form/layout/template/advanced-mobile.md)（独立的查询、创建、编辑及样例；区分模板 ID 与 EB／流程布局 ID） |
| 高级模板占位符、重复区域、网格、布局样式、结构编辑和保存规则 | [高级模板公共规则](references/form/layout/template/advanced-common.md)（PC／移动共用参数；具体操作从对应终端指南进入） |
| 明细表整体读写、明细必填行数、允许新增／复制／修改／删除明细、根据操作者过滤 | `references/form/layout/detail-settings.md`（布局容器设置，区别于子字段属性与 JSSDK） |
| 明细合计、过滤已选数据、批量添加、合并字段、分组、操作按钮、排序、快捷搜索 | `references/form/layout/detail-advanced.md`（字段候选、码表、增量修改与关闭方式） |
| 流程表单多套布局、节点独立布局、布局绑定和回落默认 | `references/form/layout/workflow-layout.md`（表单布局与节点引用的关系；具体节点操作继续读流程指南） |
| Excel样式、表格式布局、布局样表、布局蓝图、标签字段交替、合并单元格 | `references/form/layout/planning.md` |
| 完整布局 JSON、布局文档导出、整体编辑差异预览、formLayout 大范围调整 | `references/form/layout/document.md`（导出底稿、预览完整差异、单次应用并回读） |
| 还原图片样式、还原Excel样式、XLSX布局、源网格、pageLayouts、layout extract/compile/apply/verify/style-audit、已有字段位置匹配 | `references/form/layout/source-restoration.md`（图片 imageStyles 三层投影与样式诊断；已有字段复用，纯布局编译、单次保存和独立回读） |
| 流程、审批、workflow、提交流程、预填、流程字段必填、发起时必填、节点字段权限、流程另存为、复制流程、save-as、复制表单、仅复制表单、自由流程 | `references/workflow/guide-workflow.md`（流程必填/编辑默认放节点字段权限；布局层必填会覆盖节点取消必填） |
| EB 表单卡片打印、表单打印模板、批量合并打印、打印适用范围和附件 | `references/form/guide-form-print-template.md`（仅表单卡片生效；流程流转另配流程打印模板） |
| 工作流打印模板、网页／Excel／Word 模板、打印附件、引用节点、打印意见 | `references/workflow/guide-workflow-print-template.md` |
| 流程绑了哪张表、流程对应表单、workflow info、从流程找表单 | 命令速查 `references/common/ref-cli-commands.md` 的 `workflow info` 一行（**流程列表接口不含这个信息**；拿到的是 formId，不是 objId） |
| 权责表、权责矩阵、权责表方式流程、分支场景、变量映射 | `references/workflow/guide-workflow-auth-resp.md`（操作者和条件同时遵循流程基础指南） |
| 公文流程、公文审批、收文、发文 | `references/workflow/guide-workflow-odoc.md`（基础节点/出口/操作者同时遵循 `guide-workflow.md`） |
| 公文设置、正文设置、痕迹、套红、排版、文号、附件区、归档、智能助手 | `references/workflow/guide-workflow-odoc-setting.md` |
| 流程节点、操作者、审批人、连线、添加节点、删除连线、删除节点、delete-node、节点操作者、set-operator、出口名称、link-rename、节点字段权限、field-permission、节点批量设置、批量字段权限、多节点配置、workflow node batch、矩阵取人、matrix-rules、矩阵条件列、targetField 类型、人员字段取部门 | `references/workflow/guide-workflow.md`（**矩阵条件列类型决定 targetField 类型：部门列要 Department、分部列要 SubCompany；人员字段不能直接反推部门**） |
| 节点独立布局、节点换布局、node layout、节点用哪套布局、流程布局、流式/表格式布局、引用节点、updateQuoteNode | `references/workflow/guide-workflow-node-layout.md` |
| 分支条件、出口条件、条件JSON、save-condition、连线条件 | `references/workflow/guide-workflow-condition.md` |
| 监控、运维设置、动作流执行失败/异常/超时提醒、实例最大存储时间、实例日志清理 | `actionflows/references/opt-setting.md`（当前租户的提醒和清理规则；与单个动作流的执行设置区分） |
| 动作流活动版本、组件重命名、组件备注、组件异常处理、重试或跳过、分支重命名 | `actionflows/references/designer-operations.md`（查询真实版本和节点后切换或修改，区分新版与覆盖） |
| 动作流、跨表单、写入台账、ActionEbAdd/ActionEbUpdate/ActionEbDelete、提交事件、数据来源、requestId、按流程定位、回写数据ID、HTTP/HTTPS、DML/数仓、自定义事件、内置 MQ | `references/workflow/guide-workflow-action.md`（动作流生成走 `e10-cli actionflow generate`；`workflow action` 仅查/清/删/禁用；本表字段赋值走 `save-action`；复杂组件契约按需读取 `actionflows/SKILL.md` 及其 `references/components/`） |
| 数据同步、批量同步数据、定时同步、同步三方接口数据、大数据量同步、分页同步、同步超时、数据太多同步失败、内置MQ查询、页数记录表、无总数分页查询、ROUNDUP页数、偏移量、upsert同步 | `actionflows/references/patterns/data-sync.md`（写入策略与三种分页方案选型；动作流生成、组件契约等通用入口同时遵循 `references/workflow/guide-workflow-action.md` 与 `actionflows/SKILL.md`） |
| fieldName、fieldValue、表单转JSON、流程表单组装JSON、键值对数组、E9接口传参、接口报文组装、数组参数赋值、循环生成JSON | `actionflows/references/patterns/form-to-json.md` |
| 明细校验、明细拦截、明细查重、流程提交校验、金额校验、日期交叉、出差日期重叠、日期区间校验、提交拦截、拦截提示、逐行校验、明细不能重复、校验所有违规行、终止拦截 | `actionflows/references/patterns/detail-validation.md`（四类校验方案选型：逐行规则 / 行间跨单查重 / 日期交叉 / 主表区间；分支内终止拦截，终止提醒需设计器人工补配） |
| 菜单、导航、左侧菜单、系统页面、待办、已办、流程监控、菜单改名、重命名菜单、菜单排序、菜单顺序、放第一个、menu order、showOrder、--first、菜单批量、整树导入、menu import、菜单 JSON | `references/menu/system-menus.md` |
| 菜单链接、目录转换、显隐、默认启用、默认选中、图标、功能描述、显示条件、menu configure | `references/menu/guide-menu-config.md` |
| 菜单可见范围、范围内禁用、职级/分部/角色/岗位/群组/外部联系人权限、menu permission | `references/menu/guide-menu-permission.md` |
| 新页面、导出、路由、entry.js、asyncImport、${appId} 固定写法、appId 填数字 | `references/coding/guide-page-export.md`（前端代码） |
| 写页面、页面代码、React编码、组件、entry.js模板、formClient、字段常量 | `references/coding/guide-page-code.md`（前端代码） |
| HTML 原型还原、HTML 转 React、原型 CSS、复用样式、不写 CSS、class/className、内联 style、浮层、Portal、CSS 作用域 | `references/coding/guide-html-to-react.md`（前端代码） |
| CLI命令、打包、build、import、创建应用/表单/菜单 | `references/common/ref-cli-commands.md` |
| 编译报错、语法不支持、babel | `references/coding/ref-compile-rules.md`（前端代码） |
| Word文档、docx、需求文档、解析文档 | `e10-cli docx read` 一键转换，禁止自己写脚本 |
| 连接器或接口的只读分享、编辑分享权限 | `references/esb-interface/permissions.md`；先查询再预览并保存 |
| 接口文档、Postman、系统接口、批量导入接口、创建连接器接口 | `references/esb-interface/guide-import.md`；使用 `e10-cli interface import` |
| 表单视图创建、管理与配置，台账、多维、卡片、日历、思维导图、看板、占用、甘特及其他表单视图 | `references/form/guide-form-view.md` |
| 显示转换、showTrans、行样式、rowStyle、条件类型、simple/advanceTwo、其他字段值(高级版)、跨字段条件、行背景色 | `references/form/guide-display-conversion.md` |
| 视图权限、查看布局、修改共享权限、view permission | `references/form/guide-form-view-permission.md` |
| EBuilder关联、关联表单、数据过滤设置、ebuilder-filter、EBuilder显示列、ebuilder-columns、去掉系统字段、只留业务字段 | `references/form/guide-ebuilder-filter.md` |
| 浏览数据定义、浏览弹窗高级搜索、浏览 Tab、可配置浏览字段 | 先读 `references/form/guide-browser-definition.md` 确认表单级／流程级配置归属；高级搜索和 Tab 也在此说明 |
| 浏览数据范围、人员／部门／分部可选范围、关联 EBuilder 条件、自定义浏览框条件 | 先按上条确认配置归属，再读 `references/form/guide-browser-scope.md` 的来源适配、码表与读写方式 |
| 字段分组、分组容器、字段分段、基本信息/合同信息分段、Collapse、Fold、字段归组 | `references/form/layout/planning.md`（**按需**：用户明确要求字段分组才在 fields.json 写 `group`，默认不加分组） |
| 独占一行、整行显示、字段换行、singleRow、--single-row | `references/form/layout/planning.md`（fields.json 字段写 `"singleRow":true`；add-field 用 `--single-row`） |
| 布局样式模板分类、公共规则、layout init、style-template | [布局模板总览](references/form/layout/template/template-guide.md)（简易表格式、高级表格式、流式） |
| 给已有表单加字段、改必填/只读、表单不是自己建的、--reinit、布局被重建、字段在布局里对不上、字段标题显示不出来、布局级分组、add-group、groupId=-1 的 Collapse、只加布局分组不建字段分组、系统日志分组、系统字段进布局、标题/创建者/创建时间/最后更新时间/数据ID/最后更新人/数据状态、--all-system-fields、SysField、多列容器换一行两列、MultiColumn 转换、ColumnTwo、ColumnThree、container list/add/remove、move-field、字段移进移出容器 | `references/form/layout/incremental.md`（**⚠ 不是自己建的表不要用 `--reinit`**；设必填是改布局组件，字段定义里没有 `required`；布局级分组仅 FLOW，流程布局用 --view-id / --module workflow；系统字段不在业务字段清单里，用 add-group 的 --fields 或 --all-system-fields，不要手工拼组件） |
| 字段类型、字段码表、日期区间、关联浏览、关联订单、关联合同、Order、Contract、字段多选、multiple、--multiple、选项 valueKey 前导零、编码规则转选项、编码值导入选项、from-code-category | `references/form/ref-form-fields.md` |
| 表单复杂编号、serial-mark、流水号、年份编号、代字 | `references/form/guide-form-serial-mark.md` |
| 函数公式、字段公式、formula、DAYS、日期差、expressId、公式绑定 | `references/form/guide-form-formula-functions.md`（219 个函数速查矩阵，写 `fields.json` 的 `formula` 或 `form formula set --expression` 时查函数格式/示例；**日期差用 `DAYS(开始,结束)`**） |
| 显示列批量设置、批量加列、列宽、列顺序、list-columns --set | `references/form/guide-list-columns.md` |
| 顶部统计、明细统计、付款记录数、list-stats、子表计数 | `references/form/guide-list-stats.md` |
| 关联 EB 字段选数、关联视图、浏览框列表式、移动端显示列、ebBrowserList | `references/form/guide-eb-browser-view.md` |
| 关联页签、association、页签显示布局、关联数据筛选、set-filter | `references/form/guide-form-association.md` |
| 表单按钮、button、自定义按钮、视图按钮、行上、行末下拉、右上、打开视图、打开布局、发起流程、按钮预填、按钮字段映射、action-set | `references/form/guide-form-button.md`；`references/common/ref-cli-commands.md` |
| 表单消息提醒、消息提醒、表单数据提醒、数据变动提醒、新增数据提醒、form message、提醒对象、推送渠道、IM提醒、云桥、短信提醒 | `references/form/guide-form-message.md`（表单数据新建/修改/删除时提醒人；列表是应用级、`--obj-id` 本地收口；提醒对象四类写法与同名歧义处理） |
| 角色设置、角色功能权限、角色成员、分权范围、成员有效期 | `references/hrm/guide-role.md` |
| 流程消息、编号规则、超时处理、退回设置、指定流转、投票、机器人节点、公用流转片段、子流程、人员范围、节点菜单、流程设置、流程存档、节点校验、提交校验 | `references/common/ref-cli-commands.md` |
| 签署顺序、会签、非会签、竞签、或签、依次处理、抄送、operator-sign | `references/workflow/guide-workflow.md`；命令速查 `references/common/ref-cli-commands.md` |
| 分类搜索、表单权限、编译/build/compile/check、skill 文档/skill sync/copy/root、CLI 命令速查 | `references/common/ref-cli-commands.md`（分类搜索四类字段：选项 / 浏览框 / 日期 / 系统字段） |
| 页面设计器、配置式页面、仪表盘、看板页、designer、page create、comp-add、复制组件、克隆组件、复用已有页面组件、工厂模板、factory、组件模板、页面布局、designer layout/save、layout --out、布局导出文件、布局离线编辑、页面版本、version revert、发布页面菜单、publish-menu、**自定义CSS、组件样式、改样式、选择器、DOM结构、样式不生效、designer css、designer dom** | `references/ebuilder-designer/guide-designer.md`（布局层）；组件配置见 `guide-designer-components.md`，**自定义 CSS 与 DOM 结构索引见 `guide-designer-css.md`**，工厂模板见 `guide-designer-factory.md`，版本见 `guide-designer-version.md`，命令速查见 `references/common/ref-cli-commands.md`「页面 & 设计器」节 |
| HRM、矩阵、条件矩阵、部门矩阵、分部矩阵、matrix、映射表、行 id、rowId | `references/hrm/guide-matrix.md` |
| 报表、设计器报表、EDC 报表、report build、新建报表、数据集、报表列、报表查询条件、报表权限、报表快照、report | `references/report/guide-report-build.md`（建表主干）；改已有报表见 `guide-report-modify.md`，查询条件见 `guide-report-query.md`，命令速查见 `ref-report-commands.md`；注意事项先扫 `ref-report-pitfalls.md` |
| 报表多数据源、跨数据集、跨表关联、主从报表、两个表单合成一张报表、父格筛选、subordination、leftFilterField、render 渲染回读 | `references/report/guide-report-multisource.md`（spec 写法 + 区域/入口格 + 双保存与关预聚合 + 验证） |
| 报表单元格、父格、扩展方向、合并、冻结、隐藏行、条件格式、数据条、图标集、tableName、字段三件套 | `references/report/ref-report-pitfalls.md` + `report-data-model.md`（枚举）· `layout-showlocation-freeze-guide.md`（冻结/居左）· `hidden-row-and-header-merge-guide.md`（空白行与表头合并） |

> 组件文档（Button/Table/Input/Upload 等）在 `references/` 中按文件名查找。完整索引见 `_catalog.md`。

> **表单自带默认台账** — 普通列表需求先查询并复用已有默认台账，记录实际名称/listId；“客户信息表／客户信息”这类简称差异不构成新建理由，默认保留原名，不统一去掉“表”字。仅名称需对齐时应改名而非另建。用户明确要求额外表格视图时，用 `form table-view create` 原子完成 `nListView` 创建、显示列配置和回读；禁止用 `form view create --type tableView` 创建空壳。`formView` 使用 `form view create` 后必须执行 `form view populate`。

---

## 能力边界

> 不支持的能力、以及「CLI 没有命令时怎么办」的判定方式 → `references/common/capability-boundaries.md`。预检结论写进 `plan.md` 0.1，证据不足时标「待环境核查/未证实」；不得把「CLI 没暴露」写成「平台不支持」。禁止声称平台/CLI 支持实际不支持的能力，禁止用临时脚本或浏览器操作绕行。

---

## 页面编码

页面是搭建的最后一步，动手前确保应用、表单、流程已建好。默认情况优先用设计器配置式页面（`page create` → `designer comp-add --template` → 绑数据 → `designer save` → `page publish-menu`），详见 `references/ebuilder-designer/guide-designer.md`；只有设计器无法满足的深度定制才用 Ecode React。

**用户明确要求 Ecode、还原 HTML 原型，或说明不要设计器时，直接走 Ecode，不要再建议改用设计器。** 编码主路径见 `references/coding/guide-page-code.md`，完整样例在 `assets/sample/`；HTML 原型还原另读 `references/coding/guide-html-to-react.md`。注意 `entry.js` 里 `asyncImport('${appId}', ...)` 的第一个参数是固定字符串，不是 Ebuilder 应用 ID 或任何数字。

`page permission`：页面使用范围、禁用范围、矩阵相关权限及码表见 [页面权限指南](references/ebuilder-designer/guide-page-permission.md)。

组合页面及页签目标、参数、可见/禁用范围、复制：阅读 [组合页面指南](references/ebuilder-designer/guide-page-combination.md)。

表单外部分发、单条数据外部分享、允许编辑字段范围、免登录查询数据及有效期：阅读[表单外部协作](references/form/guide-external-collaboration.md)，使用 `form external`；与免登录页面创建、普通页面匿名身份设置分开。

普通页面设计器源码 JS/CSS、页面 SDK、页面/组件加载事件、组件实例、列表勾选和插件、图表 option、页面内表单组件：阅读 [页面源码指南](references/ebuilder-designer/page-source/page-source-guide.md)，按 [SDK 索引](references/ebuilder-designer/page-source/sdk-index.md) 查接口。使用 `designer source read/check/set/sdk`；与表单 JSSDK、组件自由 CSS、独立 ecode 工程分开。

页面/组件的单击与加载完成动作配置：阅读 [事件指南](references/ebuilder-designer/events/guide-events.md)，使用 `designer event get/set/enable/remove/schema/lookup`。同一触发支持有序多动作和递归 IF/ELSEIF/ELSE 分支，使用 action/branch 按 ID 编辑；set {actions:[...]} 明确整体替换。 页面跳转、条件、组件显隐、菜单、刷新和集成动作按该入口自己的参数与码表配置。

页面内单个组件的使用范围、禁用范围、矩阵或EB表单相关人员授权：阅读 [组件权限指南](references/ebuilder-designer/component-permission.md)，使用 `designer permission`。与页面整体权限、列表数据权限分别配置。

移动端标签栏、TabBar、首页、默认菜单、记忆菜单、最多显示数量、菜单排序与菜单事件：阅读 [标签栏指南](references/ebuilder-designer/guide-tabbar.md)，使用 `designer tabbar` 和 `designer event --collection items`。

列表显示、查询分组统计、聚合、自定义计算、数据扩展和 CLICKDATA：阅读 [列表高级配置](references/ebuilder-designer/guide-list.md)，使用 `designer list advanced`。

列表固定过滤、多字段排序、普通/快捷/分类搜索、系统与自定义操作按钮：阅读 [列表搜索与按钮指南](references/ebuilder-designer/guide-list.md)，使用 `designer list controls`；按钮动作使用 `designer event --collection listButtons`。

列表表头快捷操作、隐藏表头、勾选框禁用、展示分组与上下级：阅读 [列表展示指南](references/ebuilder-designer/guide-list.md)，使用 `designer list advanced presentation`。

列表列显示格式（系统模块 `LOGIC` / 数据加工 `ETEAMS` 返回的主键 ID 按关联浏览转换为部门/人员等名称，或清空/写入列级 `showTrans`）：阅读 [列显示格式](references/ebuilder-designer/guide-list.md#列显示格式主键-id-转名称display-format)，使用 `designer list advanced display-format`。

自定义页面组件、嵌入页面/链接、条件切换内容、组件显示条件、标题与刷新/全屏/帮助按钮：阅读 [自定义页面组件指南](references/ebuilder-designer/guide-custom-page.md)，使用 `designer custom-page`；帮助动作使用 `designer event --collection customPageButtons`。

页面搭建、组件目录、CRM 或报表数据源、列表显示列、柱状图维度指标、指定数字卡换源：阅读[页面和组件目录](references/ebuilder-designer/components/index.md)或直接[查询数据源](references/ebuilder-designer/common/data-source.md)。

创建时开启免登录访问（开启后不能关闭）、已有页面的匿名访问设置（可开关）、普通页面重命名、复制、转移、删除、页面分组及可转移应用查询：阅读 [普通页面管理](references/ebuilder-designer/guide-page-management.md)，使用 `page create`、`page anonymous get/set` 或 `page rename/copy/transfer/groups/transfer-targets/delete`。

页面按钮文字、悬浮提示、鼠标悬停说明：阅读 [按钮指南](references/ebuilder-designer/components/button.md)，使用 `designer eb-button get/set-text/set-hover`；仅单按钮，事件另用 `designer event`。

---
name: generating-actionflows
description: "将业务需求编译为 Weaver ESB 动作流，或读取已有动作流后按原 ID 保留式修改：查询真实对象、正式保存、回读校验并返回设计器链接。运行能力来自 e10-cli 的 actionflow 命令组（复用 e10-cli 登录态）。新建默认保存并启用；仅当用户明确要求暂存时传 mode:stash。已有动作流修改走 update。"
---

# Weaver 动作流生成

将需求编译为「触发器 → 动作链 → 结束」的 ESB 动作流。先发现真实平台数据，再生成；不根据名称、历史场景或示例猜测任何平台对象。

运行能力来自 `e10-cli actionflow` 命令组（已合并进 e10-cli 本体，复用其登录态，无需单独导出环境变量）。默认**保存并启用**（saveDesign saveAndStart=true）；仅当用户明确要求暂存时传 `mode:"stash"` 走暂存（saveStashSnapshot）。

## 运行与维护边界

- **运行模式（默认）**：只运行 `e10-cli actionflow <命令>`、本 Skill 自带的脚本（`actionflows/scripts/`）、读取本 Skill 的当前阶段/当前组件说明；不得读取或修改 e10-cli 源码（`packages/cli/src/services/actionflow/`）。
- 执行前完整阅读当前业务场景、所选组件的说明和所用命令帮助；查询当前环境时只使用 Skill 指引的发现命令，不检索无关已有动作流来推测规则。执行失败后先根据回执定位原因，可能已写入时先核实结果，避免重复创建；在确认可安全重试后，同一操作最多重试一次，仍失败则停止并向用户说明原因和已尝试的处理，不得继续重试或通过多轮写入试错。无法确认原因或重试安全性时直接停止说明。用户明确要求检查已有动作流或维护 CLI 时按其要求处理。
- **维护模式**：仅在用户明确要求修复、审计或新增组件时编辑实现；修改后必须跑类型检查、测试、构建和本 Skill 校验。校验目标固定为 `skill/actionflows`：不要把上层 `skill` 或发布目录 `skill-docs` 当作这个动作流 Skill 的标准目录校验。上层入口包含 E10 包的自定义元数据（如 `author`、`category`、`version`、`display_name`），不因通用校验器不认识这些扩展字段而改写、删除或迁移它们。
- 参数、默认值、动态必填、真实对象结构的唯一权威是 `e10-cli actionflow component-describe <type>`，参考文件不重复属性表。
- 动态赋值必须按“组件 × 属性”判断，不能因为属性类型写着 `Browser` 或 `platform_reference` 就一律当成固定值。先读取 [`references/dynamic_capability_matrix.md`](references/dynamic_capability_matrix.md)，再以当前租户 `component-describe` 和上下文元数据为准；矩阵没有明确标记为已支持的属性不得臆造动态 DTO。

## 生成 SOP

生成动作流最多允许 15 个组件：计入触发器、自动添加的终止节点，以及所有条件分支和循环体内的组件；分支容器本身不计数。超过时 CLI 在访问平台或创建应用前停止并提示通过二次开发实现，可按 [serverless/Action 指南](references/components/serverless/ServerlessAction.md) 收集接入所需信息；不擅自编造二开接口。该限制适用于 `generate` 和其 `--dry-run` 预检。

复用表单设置协议的组件（包括 e-builder、人员、文档、会议和日程等）统一遵循选项赋值规则：普通动态赋值可指定 `assignType: "name"` 或 `"id"`；依据值下级通过 `fieldSet.matchMode` 指定 `"optionName"` 或 `"optionId"`，并保持 `switchType: "sub"`。名称匹配应引用实时上下文返回的名称字段；不支持或取不到对应字段时不得伪造。组件是否提供该设置及可选字段仍以当前组件契约和实时元数据为准。

业务需求涉及跨表单写入下拉选项时，先按[跨表单写入选项字段](references/patterns/cross-form-options.md)判断选项模板、来源值和匹配方式，再选择组件和真实字段。

业务需求涉及数据同步时，先按[数据同步场景](references/patterns/data-sync.md)选定写入策略与分页方案，再进入组件选择和计划组装。

业务需求涉及把流程/表单数据组装成指定 JSON 报文（如 `fieldName`/`fieldValue` 键值对数组）提交第三方或 E9 接口时，先按[流程表单转 JSON 报文](references/patterns/form-to-json.md)确认字段映射与数组参数赋值方式。

业务需求涉及校验流程明细表数据并拦截提交/流转（逐行规则、行间或跨单查重、日期交叉、明细与主表区间比较）时，先按[流程明细数据校验拦截](references/patterns/detail-validation.md)选择校验方案与拦截结构。

按顺序推进；只读取当前步骤需要的信息。每个场景是独立事务。

### 1. 识别与选择

1. 拆出触发器、动作顺序、条件、固定资源与动态来源。
2. 运行 `e10-cli actionflow component-list`，选择已登记组件。
3. 对每一个选中的组件运行 `e10-cli actionflow component-describe <type>`，再只读取下方目录中该组件的 Markdown。
4. 若存在多个业务选择会改变结果，或用户明确指定的资源找不到，暂停说明差异并询问；其余可查询的信息直接查询。

### 2. 发现真实数据

按 `component-describe` 的 `propertySources` 查询本次租户数据：

- 循环组件支持指定次数、条件、逐条数据和分批数据四种方式；循环体与参数结构见 `references/components/logic/MultipleExecution.md`。
- 获取字段元数据时，按接口需要传组件、表单或数据源等定位参数，先获取该范围的完整字段列表，再在本地按字段名称或路径匹配；不要把目标字段名称作为字段接口的查询条件，也不要逐个字段调用接口。若接口分页则取全各页；名称匹配不唯一时使用完整路径或真实字段 ID 消歧。下方上下文字段命令的 `query` 只用于本地筛选返回结果。
- 流程定义：`e10-cli actionflow workflow-browser-list` / `workflow-search` / `workflow-nodes`。流程实例（固定 `requestId`）：`e10-cli actionflow workflow-request-search '{"searchValue":"<流程标题>"}'`，使用 `wfcRequest`；该接口只支持按名称联想，纯 ID 不能反查。人员、流程实例、日程类型、会议室、文档、目录和借阅记录等固定 Browser 值统一按名称查询；若同时提供 id，则用于唯一性校验。只有 id、没有名称时必须停止，不能拼造 `originValue`。动态 `requestId` 从实时上下文字段赋值。
- 流程动态字段：`e10-cli actionflow workflow-context-fields`。默认每页 20 条；按需求字段名先传 `query`（例如 `{"workflowId":"<id>","query":"数据ID"}`），使用本次返回的 `fields[].referenceKey`（有分组时）或 `fields[].paramKey`。完整响应过大时用 `--out context.json` 落盘，禁止依赖终端截断后的片段。流程公共触发的创建人与操作人选择见 [`ApproveTrigger`](references/components/workflow/ApproveTrigger.md)。
- 其他组件动态字段：`e10-cli actionflow component-context-fields '{"componentType":"<组件类型>","currentApplication":"<当前动作流ID；新建传0>","eventNodeId":"<上游节点ID>","params":{...},"query":"<字段名或关键词>"}'`。该命令会先解析数据源 Browser，再查询 `showDataSourceFields` 匹配实际可选输出字段，随后编译组件上下文并调用 `getComponentContext`。`EnquiryForm`、`TimeBatchTrigger`、`DateTrigger` 都适用；HTTP 响应按设计器读取实时接口详情，参见 `references/components/http/Http.md`。**必须在写入任何动态赋值前查询来源组件**；从结果选择 `fields[].referenceKey`（有分组时）或 `fields[].paramKey`，接口未返回的字段必须先查明该组件是否有受支持的依据值语义，否则停止该映射，不得凭字段名、约定根节点或历史经验补造。
- 数据源名称通过 Browser 模糊搜索：只有一个候选时使用该候选；多个候选时展示名称、所属应用和 ID，让用户选择。拿到选择的 ID 后重新解析；数据源 ID 和 `type/sourceType` 均使用接口返回值。
- 计划按执行顺序构造时，先查询触发器，再逐个查询会提供动态数据的上游动作；每一步都用该组件本次真实参数（尤其数据源、目标表和选中的字段）查询。下游映射只能选择已查询来源返回的字段。`generate` 的预检是最后一道校验，不可代替生成前的字段发现。
- 动态字段的来源可能是触发器或当前节点之前可见的上游组件。使用各组件接口返回的完整上下文，在本地按名称或完整路径匹配：用户已明确指定来源时使用该来源；没有指定但仅有一个可靠候选时直接使用。若存在多个符合条件的来源，必须使用 `AskUserQuestion` 工具向用户确认；当前环境没有该工具时，使用该环境提供的用户提问工具。选项应列出真实组件名称、字段名称及区分所需的完整 `paramKey`，并在必要时列出节点 `ref` 或字段 ID；等待用户选择后才生成对应动态赋值。字段来源为流程触发器时使用 `source:"event"`，来源为其他组件时使用其真实语义 `ref`，字段路径和 ID 以本次接口返回为准。找不到候选时说明已查询的来源并向用户澄清，不得猜测。已指定来源却在预检或编译中丢失时，应排查 CLI 的来源传递逻辑，不要让用户重复选择。
- e-builder（**已知表名时首选**）：`e10-cli actionflow form-search '{"keyword":"<表名>"}'` 一次拿到表单 `objId` 与它所属的业务应用 `appId`。服务端是**子串模糊匹配**，同名表跨多个应用很常见（返回体里的 `完全同名` 即同名条数）—— **多于一条时必须按 `appName` 收窄再取**，不得自行挑一个：`'{"keyword":"<表名>","appName":"<应用名>"}'`。`keyword` 传 `objId` 则是精确命中，可用来由 id 反查所属应用。
  - **`appName` 走服务端过滤**（不是本地二次筛）：应用名精确唯一才用；**同名多命中或查无此名会直接报错并列出候选**，此时改用 `appId` 指定，不要换个近似名重试。
  - **返回体 `total` 是服务端在该筛选下的命中总数，`hits` 可能只是其中一部分。** 默认最多返回 100 条，超出时 `truncated: true` 并给出 `omitted`（未返回条数）。**`truncated` 为真时绝不能判定「表单不存在」** —— 先按 `appName` 收窄，确需全部再传 `{"max":0}`（条数大时用 `--out <file>` 落盘）。判断是否唯一命中以 `唯一命中` 字段为准，不要自己数 `hits` 长度。
- e-builder（**只知道应用、要浏览全表**）：`e10-cli actionflow form-applications` → `form-list` → `form-fields`。`form-applications` 返回的业务应用 `id` 用于下一步：`e10-cli actionflow form-list '{"groupId":"<业务应用ID>"}'`；这里必须是 `groupId`，不能传 `appId`。表单字段查询才使用 `{"tableId":"<表单ID>","appId":"<业务应用ID>"}`。
- 人员：`e10-cli actionflow recipient-search '{"searchValue":"<姓名>"}'`；必须提供 `searchValue`，不接受 `keyword`。
- 人员入职/更新字段：`e10-cli actionflow hrm-onboarding-fields`。
- 文档状态：`e10-cli actionflow document-statuses`。

查不到真实对象、字段或前端 DTO 时，不猜测 ID 或对象结构，说明未支持字段并停止该字段的生成。

### 3. 组装语义计划

1. 写入 `event`、`actions`，条件作为动作拓扑的一部分。
2. 只传 `component-describe` 声明的参数；固定值与动态值根据业务需求选择，不能为了动态而动态。
3. 语义 plan 的节点配置统一放在 `params`：`event.params`、`actions[*].params` 以及条件内部节点的 `params`。`data` 仅属于平台回读/更新 DTO，不能出现在 `generate` 语义计划中；CLI 会在调用任何平台接口前拒绝该结构，并提示具体路径。
4. 中文 plan 写入当前工作区 `.actionflow-plans/`，以 `planFile` 传给 CLI；不在 Skill 目录写临时文件。CLI 不会自动删除 plan；确认 `valid=true`、`saved=true`、`readBackVerified=true` 后才允许手工清理。
4.1. 命名遵循“展示中文、机器字段 code 化”：动作流名称、节点显示名称、参数 `showName`/`label`、说明文字等面向用户的展示字段可以使用中文；`paramName`、`paramKey`、变量/常量引用名、请求编码、Topic/队列名、字段路径、公式引用键以及其他机器可读标识默认使用英文字母、数字和下划线，优先 lowerCamelCase 或 snake_case，不使用中文、空格或特殊字符。`type`、`kind`、`paramType`、枚举值等必须沿用组件契约中的 code；已从平台真实对象取得的 ID、名称、原生 DTO 字段和固定资源值不得擅自改写，只对 AI 新建的语义标识执行该规则。
5. 不把 `Output` 写入 `actions`。需要配置终止状态、提示或页面动作时使用顶层 `finalOutput.params`；提醒内容使用前端富文本组件对应的 `reminderContent`（`ContestSettingDTO`，动态片段放在 `formulaBeans`），不要使用旧的 `reminderMsgFormula`。流程触发（`ApproveTrigger`）只支持提醒，不支持页面交互、页面动作或跳转地址；页面动作仅可用于 `EventButton`。平台内部 FormulaBean 由 CLI 生成，只有组件契约明确要求前端原对象时才传原生 DTO。
5.1. 动态上下文字段的 `frontId` 必须使用来源组件实时接口返回的字段 ID，保留接口原值；缺失时停止生成并提示查询上下文。禁止从字段名、目标字段、paramKey 尾段或 `field_` 前缀转换得到字段 ID。原生 FormulaBean 保留其原始 `frontId`；默认记录详情链接等前端明确使用公式实例 ID 的场景按对应协议处理；手动选择的富文本动态字段仍使用参数行 ID。
6. 定时组件优先使用平台原生频率：`rate=1` 一次、`2` 按小时、`3` 按日、`4` 按周、`5` 按月，并按需提供 `cycle`、`hour`、`day`、`week`、`atWeek`、`atWeekDetail` 或 `lastWeek`；只有明确选择 `rate=6` 时才传 `cornString`。图形化频率必须提供 `startTime`。
7. `EnquiryForm`、`TimeBatchTrigger`、`DateTrigger` 的 `queryFields` 会裁剪 `getComponentContext` 返回的动态上下文。字段必须来自当前租户的 `showDataSourceFields` 完整字段对象；若后续动态赋值引用了其中字段，预检会按真实字段 ID 匹配并把它并入 `queryFields`，匹配不到就报错，不能按名称或路径尾段造字段。未明确限制输出字段时不传 `queryFields`（或传空数组），CLI 默认全选。查询节点还必须使用自身真实节点 ID 作为 `dataSource.enquiryId`，否则平台可能静默丢弃业务字段。正式回读必须确认每个声明的 `queryFields` 仍存在；缺失即生成失败，不能仅凭接口 `code=200`、`saved=true` 判定成功。e-builder 数据触发后发送消息且未显式给链接时，CLI 自动补 PC/移动端当前记录详情链接；不手写 `{formId}` / `{dataId}` 的 FormulaBean。查询结果字段动态赋值必须使用 `getComponentContext` 返回的真实 `paramKey` 和字段实例 ID；字段名称缺失或匹配不唯一时停止，不按数字 ID 拼接前缀。禁止使用 `FormData.<表单ID>[临时位置]...`，也禁止把临时公式 ID 当作 `frontId`。
8. `ActionEbAdd` 批量新增以 `basisValue` 为明细行上下文：来源于该行的字段都用 `mapping`，编译为“依据值下级”（`switchType:"sub"`），下拉字段也同样处理。只有已核实来源/目标选项 ID 不同且语义需要转换时，才使用 `SWITCH`。关联 e-builder 字段应引用查询结果的 `数据ID`，固定格式为 `{target,kind:"query_result",source:"<EnquiryForm ref>",formId,fieldId:"id",index:0}`；`kind:"enquiry"`、`sourceId` 等旧写法会直接报错，绝不降级为空固定值。
8.1. 批量新增配置明细表时，优先用目标明细表名称匹配主表依据值下的同名来源明细。依据值和字段必须来自实时上下文；明确指定特殊来源时保留用户选择，匹配缺失或重名时停止并提示。
9. 动态赋值可使用或新建动作流变量、租户常量：已有资源必须用真实 ID；计划新建变量写顶层 `variables[]`，新建常量写 `constantDefinitions[]`，常量分组可传 `groupPk` 或 `groupName`。变量按当前 `applicationId + sceneId` 隔离，常量按分组跨动作流复用。生成时先调用真实接口创建/解析资源，再编译为变量 `type:"7"` 或常量 `type:"5"` FormulaBean；详细格式见 `references/dynamic_resources.md`。消息 `SendMessage.msgTitlev/msgContentv/picLink/msgPcLink/msgMobileLink` 的 `parts` 支持 `variable`/`constant` 动态片段，并统一保存为 `ContestSettingDTO`。
9.1. 每个参数先分为“动态公式属性”“动态人员属性”“固定平台资源属性”三类：上下文、系统变量、变量、常量、函数/公式必须保留为 FormulaBean；动态人员必须使用真实人员字段上下文或系统变量，不得把引用里的 `id` 当人员 Browser ID 查询；工作流、文档目录、按钮、规则等平台资源只有在其组件契约明确提供动态引用时才允许动态化。生成前必须记录本次组件/属性的判定，生成后按属性检查回读结果；具体映射和验证状态见 `references/dynamic_capability_matrix.md`。
10. 自定义事件和内置 MQ 的参数必须按对应平台组件说明提供原生参数对象；`CustomTrigger.customData`、`InnerMQListener.receiveParams`、`InnerMQSend.sendParams` 不能用猜测的字段替代。若验证要求“输入参数里有字段”，必须在生成前提供至少一行真实原生参数；`tables:[]`、`tableList:[]` 或省略 `receiveParams` 只能表示无输入参数，不能作为有参数的占位。`InnerMQListener` 与 `InnerMQSend` 是动作流级互斥组件，同一计划（包括条件嵌套）同时出现时，CLI 在任何平台写接口前直接报错。
11. 根触发节点的 `event.attr.icon` 必须使用平台真实图标：`CustomTrigger` 为 `Icon-N-Triggerrul`，`InnerMQListener` 为 `Icon-built-in-mq-listening-mcolor`；组件目录里的动作图标不能覆盖根触发器图标。保存后回读必须同时检查触发器图标、已声明输入参数的数量和查询字段，不能仅凭 `valid=true` / `saved=true` 判定配置正确。
12. 仅在生成 `ParamMappingBean`、`ParamSettingBean`（及其同形态的参数分组 DTO）的 `tableData[].paramType` 时，按后端 `com.weaver.esb.base.enums.ParamType` 归一化：无法匹配枚举值回退为文本 `string`；数字类型统一为整数 `int`；长整型统一为文本 `string`。这条规则不适用于普通 `FormulaBean`、表单字段上下文或 `CustSetFormDto`。`paramType=json` 或 `arrs=true` 时 `dataType` 强制为节点 `node`，不能保留/生成属性 `attribute`；其他普通标量默认使用属性，结构化参数的下级用 `parentId` 表达，并保留父子约束。具体规则见 `references/components/message/InnerMQSend.md`。
参数 ID：新建参数设置或映射 DTO（含分组）时，在 DTO 根对象设置 `idPolicy: "new"`；CLI 在首次获取组件上下文前生成雪花 ID，并同步参数父子关系、展开行和依据参数行引用，提交后端时移除此标记。新建字段可省略 ID；存在父子关系时用唯一的临时 ID 及 `parentId` 关联，不能把从 1 开始的临时编号当作平台 ID。对于接口返回的已有参数 DTO，保留其真实 ID，不设置此标记。普通动态赋值的 `source` 和 `frontId` 仍取来源组件真实上下文，不随目标参数 ID 重生成。

12.1. 所有组件的动态字段最终都必须生成合法的 `FormulaBean`，统一按以下四类来源处理：①普通组件上下文使用该组件 `getComponentContext` 返回的字段元数据；HTTP 请求和响应例外，按 HTTP 设计器从实时接口详情的 request、response 转换上下文，查询方法见 `references/components/http/Http.md`；②`EsbFormDataDto` 的依据值下级按表单设置组件的 `basisValue`、`parentName`、`paramName` 和数组层级规则生成；③`ParamMappingBean`/`ParamSettingBean` 的依据值下级按参数设置组件的相对 `paramKey` 和 `basisParamKey` 规则生成；④`CustSetFormDto` 的依据值下级沿用表单设置组件规则。不能按字段名、paramKey 尾段、组件默认根或临时 ID 凭空补造 `frontId`、`parentName`、`paramKey`、`newParentName`；缺少真实上下文时应在预检阶段报错。

### 4. 生成与逐场景反馈

1. 一次只运行一个 `generate`。
2. 成功保存并启用后立即返回名称、状态与 `workflowUrl`，再处理下一个场景。
3. 批量任务完成后再给汇总表；一个场景失败不阻断其他场景。

### 4.1 修改已有动作流

已有动作流必须走独立的 `update` 命令，不得把已有 `appId` 塞进 `generate`，也不得按名称猜测目标。只有在没有精确 ID 时，先用 `application-list` 查询动作流应用（不是 `form-applications` 的业务应用列表），按名称和所属业务应用核对；结果必须唯一，查不到或有歧义就请求精确 `appId`，不能自行挑一个：

```bash
e10-cli actionflow update '@update-plan.json' --out update-result.json
```

修改计划必须使用以下结构：

```json
{
  "appId": "已有动作流的精确 ID",
  "saveMode": "newVersion",
  "operations": [
    {"op":"edit-node", "nodeId":"原节点 ID", "patch":{"data":{"...":"..."}}},
    {"op":"delete-node", "nodeId":"要删除的原节点 ID"},
    {"op":"add-node", "parentPath":"/actions", "index":1, "node":{"type":"平台节点类型","data":{}}},
    {"op":"add-condition-branch", "conditionNodeId":"已有分支节点 ID", "branchName":"新增分支", "conditionDetail":{"conditionDataJson":"平台条件树 JSON"}, "branchActions":[]},
    {"op":"replace", "path":"/actions/0/data/...", "value":"新值"},
    {"op":"remove", "path":"/actions/0/data/..."}
  ]
}
```

操作必须显式声明；`edit-node` 深合并 `patch`，原节点 `id/wId` 不允许修改；`delete-node` 会从设计树移除节点并填充 `deleteActions`；`add-node` 使用 `read-design --out` 得到的平台原生节点结构，可用 `index` 插入指定位置，自动补雪花 ID 并填充 `addIds`。`add-condition-branch` 专门新增 `otherConditionBranch`，必须提供已有 Condition 节点 ID 和包含 `conditionDataJson` 的完整条件详情；CLI 会先调用条件服务保存规则，使用返回的真实 `conditionId/mapId/conditionKey`，再保存动作流，不能手工伪造条件 ID。分支内动作可通过 `branchActions` 提供，缺少节点 ID 时 CLI 自动补 ID 并从当前租户组件目录补齐节点壳。新增执行节点必须插在终止节点之前；CLI 对可确认的相邻节点自动调整 `sources`，无法确认连接关系时停止。回读对象中的平台展示字段会先转换为 `saveDesign` 接受的写入 DTO（例如 EventButton 的 `eventButtonId` 和按钮对象），不能把回读 JSON 原样作为接口体。更新计划中的节点 ID 必须来自本次正式 `read-design`，不能复用更早版本的 ID。保存新版时平台可能为动作/出口重新分配内部 ID；回读校验优先按 ID，ID 变化时按动作树路径和类型匹配，不能因版本复制产生新 ID 就误判失败。`sources[].id` 由平台保存时动态分配/回读时可能省略，必须通过稳定的 `sources[].wId` 校验。未操作的节点和属性从正式回读原样作为保存基线，不会被新建编译器重建；新建动作流的 `assistLayer` 只写平台空骨架 `{"nodes":[],"layout":{}}`，更新已有动作流保留原生 X6 画布节点，不得伪造扁平 `{id,type,layout}` 节点，也不能把旧版本悬空节点带入新版。更新前自动备份完整正式设计到 `.actionflow-plans/backups/`；也可以传 `backupFile` 指定路径。

删除组件前，CLI 检查其他组件的动态赋值是否引用被删除的组件；若有，展示受影响组件和公式位置，使用 AskUserQuestion 或可用的用户提问工具，让用户选择清空或从实际组件上下文重新赋值。用户确认前禁止执行删除；确认后逐项更新完整平台 FormulaBean，并设置 `deletedReferenceResolution` 为 `clear` 或 `reselect`，CLI 再校验不存在残留引用。重新选择来源须读取对应组件的 getComponentContext 全量上下文并匹配，不得猜测字段 ID；必填值被清空时继续提示用户补齐。

更新前必须向用户说明并确认 `saveMode`：`newVersion`（存为新版，原版本保留，可通过版本切换回修改前）；`overwrite`（直接更新当前活动版本，不产生修改前的版本，不能通过版本切换回退此次修改）。如果用户未明确选择，使用 AskUserQuestion 或当前环境可用的用户提问工具询问；不得自行选择。CLI 强制要求显式传入该字段，且直接更新只允许当前活动版本。两种模式都会备份原设计，备份文件本身不是平台版本回退。更新默认保持原启用状态，只有显式传 `saveAndStart` 才改变；触发器名称及备注可用 `trigger-display` 修改；自定义触发输入参数可用 `custom-trigger-add-fields` 追加，见 `references/components/trigger/CustomTrigger.md`。其他触发器配置不可修改。存为新版时设置并确认新版为活动版本，直接更新时保留当前活动版本。保存成功后回读校验；已保存后发生错误时不得自动重复保存或回滚。

设计器组件右上角的重命名、备注和异常处理，以及指定活动版本的切换，按 [设计器操作指南](references/designer-operations.md) 先查询目标再执行。`update` 支持修改触发器名称和备注，及追加自定义触发输入参数；单流程的流程触发时机另用 [流程触发指南](references/components/workflow/ApproveTrigger.md) 中的 `approve-trigger-update`，其他触发配置不支持调整。

### 5. 回读与异常分流

`read-design` 的 `sceneId`（或 `versionId`）是动作流版本 ID，不是流程 ID 或 flowId。先使用 `design-versions` 查询该动作流的 `activeVersion`，再将该版本 ID 传给 `read-design`；需要其他版本时从版本列表选择真实版本 ID。

- 预检/编译失败：修正计划或报告缺失真实对象；不会创建动作流。
- 保存并启用成功但正式回读不一致：不得宣称验证通过；根据回读定位计划或组件问题，修复后重试，旧测试流由 CLI 回收。
- 保存并启用成功且正式回读通过：返回链接。
- 保存失败：返回平台错误原因；不自动退回暂存。
- 平台接口或前端编辑器不可用：明确区分「JSON/readBack 已验证」和「UI 待确认」。

## 流程节点触发绑定

`generate` 的 event 节点（`ApproveTrigger`）支持单流程及流程公共触发（`triggerType:multiApprove`）；公共触发每个流程和触发规则放在 `approveList`。单流程的单条规则用 `workflowPath`（流程 id）+ `triggerTiming`；多个触发时机使用 `triggerRules`。多版本共用动作流时先用 `workflow-trigger-options` 查询版本候选，每条规则用 `versionWorkflowId` 指定对应流程版本，并分别查询该版本的节点/出口。规则支持 `interfaceName` 和 `async`；触发规则执行条件当前尚不支持，不能静默忽略。多规则需要不同后续动作时，先按触发器上下文 `triggerType` / `executeTime` / `triggerNodeOrLinkId` 放 `Condition` 分支。完整联动表见 `references/components/workflow/ApproveTrigger.md`。

系统应用中的业务表单上报、任务等事件使用 `GeneralEvent`。先运行 `system-event-list` 查询当前环境的系统事件与触发时机，再使用 `system-event-browser` 查询事件需要的业务对象；选择方式、计划示例和上下文查询见 [系统应用事件触发](references/components/system/GeneralEvent.md)。

需要在动作流中生成冻结费用、生成已发生费用、冻结预算、释放预算、扣除预算、录入预算、更新预算释放、生成借款、释放待付款、生成待付款、更新预算、预算期初填报、释放借款、释放冻结（冲销）借款、冻结借款或冲销借款时，先阅读 [电子费控动作](references/components/finance/FnaActions.md)，通过费控流程 Browser 和人员 Browser 查询当前环境候选，再配置对应组件。

在动作流中调用另一个已启用的自定义触发动作流，使用 [子动作流调用及独立入参映射](references/components/trigger/CustomTriggerAction.md)。先查询目标及其全部参数，再按真实表和字段设置映射；子动作流输出可作为下游组件上下文。

需要生成或解析 JSON/XML 时，使用 [JSON/XML 生成与解析](references/components/logic/JsonXml.md)；生成使用参数映射，解析使用参数设置，两个组件的输出均从平台上下文查询。

对上游数据集进行筛选、汇总、排序或合并时，使用 [数据集处理](references/components/logic/DataProcessing.md)；字段从上游完整上下文树匹配，组件结果可继续供下游引用。

`generate` 默认**保存并启用**（saveDesign saveAndStart=true，正式版本生效），正式回读用 `getDesignBySceneId`。需要先在设计器验收且不启用时使用 `mode:"disabled"`。`mode:"stash"` 只保存暂存快照，不写正式设计，首次新建时设计器画布可能为空；可用 `read-stash` 查看快照，不能把暂存回读成功当作画布可见。

## CLI

在 e-builder 业务应用详情的「动作流 / ESB」中创建动作流时，先用 `e10-cli actionflow form-applications` 查找业务应用并确认其 `id`，然后在生成计划的顶层填写 `"businessAppId":"<业务应用ID>"`。`generate` 创建时会将此应用写入动作流的所属应用字段及关联来源；引用的其他 e-builder 表单应用也会记录为关联来源，不能因此推断它们是所属应用。业务模块和数据加工的数据源不会作为 e-builder 应用写入。未指定 `businessAppId` 时不会根据执行组件猜测所属应用；表单触发器仍会记录其来源应用。此设置只影响新建，不会修改历史动作流。生成后通过 `application-list` 和业务应用的动作流页面核对，实际列表展示以平台为准。

生成前可使用 `e10-cli actionflow generate '{"planFile":"@<绝对路径>"}' --dry-run --out preview.json`（也可在 JSON 中设置 `dryRun:true`）只查询配置、预检和编译草稿，不创建应用、保存设计或写入流程触发绑定。预检成功不代表平台保存、回读或执行成功；包含待创建变量/常量时仍需正式生成时解析。保存失败或回读不一致时先查看返回的应用 ID 和绑定提示；`workflow action clear-node <流程ID> <节点ID> --app-id <动作流ID>` 可定向清理该动作流绑定，省略 `--app-id` 会清空该节点全部动作。已保存但回读不一致的应用会保留以便核查，不应直接重试创建。

### 监控：运维设置

在「监控 → 运维设置」中配置当前租户所有动作流的执行提醒和实例清理规则时，使用 [运维设置指南](references/opt-setting.md)。此设置不需要动作流 ID；某一动作流自己的执行设置仍使用 `execution-setting-get/set`。

排查某条动作流的执行失败时，先从动作流列表取得应用 ID，用 `execution-logs` 查询实例；从返回的实例取得 `id`、`fileId`、`snapshotId` 和可选 `localFileId`，再用 `execution-log-detail` 读取节点报文和设计快照。两条命令只读；未开启报文记录或文件丢失时平台可能无法返回详情。报文可能包含业务数据，使用 `--out` 保存到受保护的本地临时目录。

```bash
e10-cli actionflow component-list
e10-cli actionflow component-describe <type>
e10-cli actionflow generate '{"planFile":"@<绝对路径>","appName":"AI-名称"}' --out generate-result.json  # 默认保存并启用
e10-cli actionflow generate '{"planFile":"@...","mode":"stash"}'                   # 显式暂存（不启用）
e10-cli actionflow application-list '{"name":"动作流名称"}'              # 先发现动作流应用，再用唯一结果的精确 appId
e10-cli actionflow execution-logs '{"appId":"<动作流ID>","pageNo":1,"pageSize":20}' --out logs.json
e10-cli actionflow execution-log-detail '{"logId":"<实例ID>","fileId":"<文件ID>","snapshotId":"<快照ID>"}' --out log-detail.json
e10-cli actionflow application-categories '{"name":"类别名称"}'          # 查询动作流类别
e10-cli actionflow application-update '{"appId":"动作流ID","name":"新名称","categoryId":"类别ID","description":"描述"}' # 只传需要修改的字段；categoryId 为 0 时清空类别
e10-cli actionflow execution-setting-get '{"appId":"动作流ID"}'        # 查看动作流执行设置
e10-cli actionflow execution-setting-set '{"appId":"动作流ID","actuator":"main","controlMode":"max","concurrentNum":5,"maxExecuteTimeout":100,"memoryKb":2048,"streamlineFlag":true,"reminders":[{"configType":1,"enabled":true,"remindType":"1","remindUser":[{"id":"人员ID","name":"姓名"}]}]}' # 只修改传入项；内存单位 KB
e10-cli actionflow activate-version '{"appId":"动作流ID","sceneId":"版本场景ID"}' # 只切换默认打开版本，不改变启用状态
e10-cli actionflow enable '{"appId":"动作流ID"}'                         # 单独启用，不修改设计、不创建版本
e10-cli actionflow disable '{"appId":"动作流ID"}'                        # 单独禁用，不修改设计、不创建版本
e10-cli actionflow update '@update-plan.json' --out update-result.json       # 读取后按原 ID 保留式修改；一次保存，失败停止
```

动作流管理列表中的只读和编辑权限、批量启停、回收、分类、报文记录、迁出和复制，按 [动作流权限与批量操作](references/list-management.md) 查询目标、预览并执行。

动作流管理设置中的常量分组、常量值、编码类型和编码值，按 [常量与编码管理](references/settings-resources.md) 查询目标并操作。

常用发现命令：`form-search`、`form-applications`、`form-list`、`form-fields`、`data-source-condition-fields`、`workflow-browser-list`、`workflow-search`、`workflow-nodes`、`workflow-context-fields`、`component-context-fields`、`recipient-search`、`document-statuses`、`hrm-onboarding-fields`、`variable-list`、`variable-create`、`constant-list`、`constant-group-list`、`constant-group-create`、`constant-create`、`http-connectors`、`http-resources`、`http-interfaces`、`http-interface-detail`、`application-list`、`design-versions`、`read-stash`。变量/常量计划定义和引用见 `references/dynamic_resources.md`。

执行设置支持 `actuator`（`main` 主执行器 / `low` 慢速执行器）、`controlMode`（`max` 高并发 / `low` 低并发）、`concurrentNum`、`maxExecuteTimeout`（秒）、`maxCycleTimes`、`maxQueryNum`、`memoryKb`（KB）、`streamlineFlag`（布尔值或 0/1）及 `reminders`。提醒 `configType` 1–6 依次为执行失败、执行异常、执行超时、输出失败、其他状态、动作流受影响；每项可传 `enabled`、`remindType`（1 手动选择 / 2 动作流创建人 / 3 维护权限对象）和 `remindUser:[{id,name}]`。提醒数组只 patch 指定类型，其余提醒保留。

## 触发器边界

当前可生成的事件触发器：`ApproveTrigger`（流程事件）、`EventFormData`（e-builder 数据新增/更新/删除/字段变化）、`EventButton`（点击 e-builder 指定按钮）、`DateTrigger`、`TimeBatchTrigger`、`SimpleScheduler`、`CustomTrigger`（自定义事件）、`InnerMQListener`（内置 MQ 监听）和 `WebHookTrigger`（外部 WebHook 请求）。`EventButton` 必须先用 `e10-cli actionflow form-buttons '{"tableId":"<表单ID>","appId":"<应用ID>"}'` 查询真实按钮，再以 `targetForm`、`buttonType:[{id,name,buttonLocation:"before"|"after"}]` 和可选 `triggerType` 生成；不得用 `EventFormData` 冒充按钮点击。`CustomTrigger`、`InnerMQListener` 和 `WebHookTrigger` 的原生参数要求见 `references/components/trigger/CustomTrigger.md`、`references/components/trigger/InnerMQListener.md`、`references/components/trigger/WebHookTrigger.md`。

`CustomTrigger` 的上下文动态赋值使用 `SelectParams` 作为最终上下文根。`paramKey` 只写业务路径，不写 `FormData.`、`ApprovalData.` 或 `SelectParams.` 前缀；主表字段格式为 `主表key.字段key`，明细字段格式为 `主表key.明细表key[].字段key`，主表与明细表必须沿用同一个主表 key。最终公式中的 `value`、`currentParamKey` 和 `allParamKey` 才补 `SelectParams.` 前缀，不能把明细字段写成 `FormData.明细表key[].字段key`。动态赋值来自该触发器时，必须查询 `getComponentContext`，按所选表或字段的完整路径定位参数行，使用该 `ParamBean.id` 设置 FormulaBean.frontId；不得使用目标字段 ID、FormulaBean.id、表/字段名称或 paramKey 尾段。对应 ID 缺失时停止生成并提示查询上下文，取得后原样使用。完整规则见 `references/components/trigger/CustomTrigger.md`。

动作 `Http` 用于调用当前租户已配置的 HTTP/HTTPS 接口，参数要求见 `references/components/http/Http.md`；HTTPS 使用同一个 `Http` 组件，不能把协议地址当成新的组件类型。生成前会实时读取并校验“连接器 → 资源 → 接口 → 接口详情”，节点标题按“当前连接器: 当前接口”回填，图标按当前连接器目录回填；不存在、跨租户或归属不一致时拒绝生成，不信任旧环境的 E9 等名称、地址、图标或原生映射。HTTP 请求字段通过 `inputParams` 配置，必须用接口详情真实返回的 `table`/`paramKey`，CLI 写入参数行的 `formulaData`，支持统一的固定值、上下文、系统变量及函数/公式赋值；不能猜参数或直接改写 `request.tables`。动作 `serverless/Action` 用于执行二开代码，参数要求见 `references/components/serverless/ServerlessAction.md`；输入和输出必须传前端参数设计器生成的原生 ParamBean 结构。动作 `InnerMQSend` 用于向平台内置 MQ 发送消息，参数要求见 `references/components/message/InnerMQSend.md`。`InnerMQListener` 和 `InnerMQSend` 不能放在同一个动作流中；该约束也适用于 `update` 修改后的完整设计。

动作 `DMLExecute` 用于执行自定义 SQL 或存储过程，参数要求见 `references/components/database/DMLExecute.md`。只支持新版数仓结构，`operateType` 固定为 `0`；数据源连接 ID 必须通过 `actionflow datasource-list` 从当前环境取得，SQL 占位符与 `fieldSet` 必须严格对应。含 DML 的生成结果还要检查 `sqlAnalysisOk=true`，因为平台 SQL 分析失败可能不会阻断保存。

动作 `InvoiceReim`（发票报销）用于提交发票报销并控制发票重复使用，`InvoiceDraft`（提示发票关联在草稿流程）用于维护发票的草稿流程关联标识，参数要求见 `references/components/finance/InvoiceReim.md`、`references/components/finance/InvoiceDraft.md`。`cbInfos` 是组件固定单明细表（cbId/mt/amount），依据值由明细字段引用自动推导且必须同源；`invoice` 多选的固定值必须传含 id/name 的真实发票对象（发票浏览器不支持可靠名称联想），`draftShow` 与 `bussinessObject` 保存为裸字符串。

含复杂 JSON 时优先用 `generate` 的 `planFile` 参数，且必须写为 `@plan.json` 或 `@绝对路径`，避免 shell 转义改变内容。只以终端摘要的 `valid/saved/readBackVerified/workflowUrl` 判断成功；完整结果用 `--out` 保存，禁止依据截断输出重试。

`update` 只以终端摘要的 `valid/saved/readBack.ok/workflowUrl` 判断成功，完整结果使用 `--out` 保存。更新计划必须显式提供 `saveMode`：`newVersion` 存为新版，`overwrite` 直接更新当前活动版本。触发器名称和备注可使用 `trigger-display`，自定义触发输入参数可用 `custom-trigger-add-fields` 追加，见 `references/components/trigger/CustomTrigger.md`；其他触发器配置不可修改。保存后按对应版本回读校验。

成功生成后，CLI 会在应用描述中写入稳定的 `e10-cli:actionflow:v1:<plan指纹>` 标识；相同标识的既有动作流可能已被其他动作流引用，CLI 只在 `duplicateCandidates` 中提示，不自动禁用或回收。当前新建应用生成失败后的回收及流程绑定提示仍按返回的 `cleanupWarning` 核对。

创建动作流引用已有子动作流、连接器、连接信息和接口时，默认只查询并选择，禁止为完成创建而擅自修改其参数、逻辑、活动版本、启停状态、地址、认证、权限、发布状态或删除资源。当前节点内的请求赋值、子流入参映射是新动作流自身配置，应依据真实接口字段设置；它们不授权修改被引用对象。若必须修改已有资源，先停止依赖该修改的操作，读取目标及引用信息，向用户列出资源名称和 ID、具体修改前后、已知及可能的其他调用方、兼容性与运行风险、验证和恢复方式；无法查全引用时明确说明。获得用户对具体变更的确认后，才可调用对应更新命令。禁止通过关闭或回收旧动作流、变更共享连接器或执行有业务副作用的接口来绕过限制；如需测试外部接口，先确认测试对象和副作用。

## 组件目录

选中类型后只读取 `references/components/<分类>/<type>.md` 对应文件；不读取同分类的其他组件文件。

| 设计器分类 | 组件文件目录 |
|---|---|
| e-builder 数据与表单触发 | `references/components/ebuilder/` |
| 流程 | `references/components/workflow/` |
| 文档 | `references/components/document/` |
| 电子费控 | `references/components/finance/` |
| 人员 | `references/components/personnel/` |
| 逻辑 | `references/components/logic/` |
| HTTP/HTTPS 接口 | `references/components/http/` |
| serverless/Action 二开代码 | `references/components/serverless/` |
| 消息提醒 | `references/components/message/` |
| 内置 MQ / 自定义事件 | `references/components/trigger/`、`references/components/message/` |
| 会议、日程 | `references/components/calendar/` |
| 简单定时器 | `references/components/trigger/` |
| 发票 / 财务 | `references/components/finance/` |

额外按需规则：

- 使用流程/表单触发器的系统字段、数据 ID 或动态引用时，读取 `references/trigger_runtime_notes.md`。
- 使用 `Condition` 或 e-builder 筛选条件时，读取 `references/condition_rules.md`。
- 组件需要计算、转换或函数树时，读取 `references/function_rules.md`；仅在该组件的说明允许函数树时使用。

筛选条件输入 `filter.field.id` 使用数据源 `/ds/fields` 返回的字段 `id`；可用 `actionflow data-source-condition-fields` 查询。唯一匹配的接口 `name` 也可兼容解析，重名须使用 id。显示名称和 `component-context-fields` 中每次生成的临时字段 id 不能当筛选 id；输出字段 `queryFields` 使用 `showDataSourceFields` 的 id，下游动态赋值使用 `component-context-fields` 返回的 paramKey。

编译输出的 `filterInput.datas[].fieldName` 与输入 id 是不同口径：优先使用 `ds/fields` 的真实 `name`；输入字段使用接口返回的真实 id，输出字段使用接口返回的真实 name，不按前缀推断。`Workflow` 关联流程字段还需要真实类型及关联对象；`sformId` 必须由 `workflowPath.formIds` 反查真实流程表单对象，查不到就停止。保存后正式回读检查条件左值没有显示“已删除”。

## 不变约束

- 动作流名称默认 `AI-` 前缀。
- 所有流程、表单、字段、人员、目录、规则和身份均取自当前租户。
- 不支持的组件或缺少真实前端对象的属性明确拒绝，不走保底伪造。
- 凭据只复用 e10-cli 登录态，不写入 Skill、计划或输出。

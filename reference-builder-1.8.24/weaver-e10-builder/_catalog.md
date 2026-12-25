# Skill Ebcoder 目录索引

> 此文件列出所有子文档的加载条件，供 Agent 按需加载。不要一次性加载全部。
>
> 以下所有路径统一写作 `references/...`：相对工作区根目录（`skill copy` 拷出的位置），或本机 skill 根目录（完整安装自带）。

## Guides（编码指南）

| 用户意图关键词 | 加载文档 |
|---------------|---------|
| 表单布局源码、布局 CSS、表单级 ecode、JSSDK、表单代码块、保存前代码校验、字段事件脚本、明细汇总脚本、字段组件局部复写 | `form code layout/read/set`、`wf-form code layout/read/set`、`form code ecode/list/add`、`wf-form code ecode/list/add`；先读 `references/form/layout/code-block/code-block-guide.md`，布局 CSS 另读 `references/form/layout/code-block/layout-css.md`，再按效果读取 JSSDK 专题，不与页面 `entry.js` 编码混用；**布局源码 ecode 必须 `encodeURI`，不能用 `encodeURIComponent`** |
| 表单CRUD、增删改查、formClient、list/get/save/update/remove、values/display/items、options、optionId、optionIds、optionMap、detailRows、subFormId、回读校验、字段类型 | `references/coding/guide-form-crud.md`（前端代码；一个表单一个 client） |
| 编辑、修改、回显、handleEdit、row.values、row.display、row.items、rawData、selectedPerson、editForm、Browser/Upload 回填、数据回填 | `references/coding/guide-edit-backfill.md`（前端代码） |
| 显隐联动、条件显示、form linkage、为空/不为空条件、NULL 算子 | `references/form/guide-form-linkage.md` |
| 浏览数据定义、字段可配置能力、高级搜索默认条件、浏览 Tab | `references/form/guide-browser-definition.md`（先判定表单级或流程级归属） |
| 浏览数据范围、人员／部门／分部可选范围、关联 EBuilder 与自定义浏览框条件 | `references/form/guide-browser-scope.md` |
| 函数联动、本表字段公式赋值、赋值式公式、EXCEL 公式联动、字段自动计算、form formula-linkage、wf-form formula-linkage、流程表单函数联动、值改变时、载入时触发、当前工作流生效 | `references/form/guide-formula-linkage.md` |
| 字段联动、跨表带出、field-linkage、多跳带出、带出字段赋值、Text 字段取名称、SQL 联动、SQL 可视化配置 | `references/form/guide-field-linkage.md`（SQL 联动不依赖台账/数据列表接口；三类数据来源的选型与写法见文内） |
| 附件设置、附件上传目录、上传格式、大小限制、新建文档存储位置、关联文档、attachment-setting、选项关联 | `references/form/guide-form-attachment-setting.md` |
| 新建表单、form create、EB 表单标准创建流程、固定列名、数据库保留字、dataKey 冲突 | `references/form/guide-create-form.md` |
| 表单视图类型、台账、多维表格、卡片、日历、思维导图、看板、占用、甘特、搜索排序、系统视图与自定义视图 | `references/form/guide-form-view.md`（先选目标类型，再进入类型指南或公共配置） |
| 二级明细、子明细、父级行标识、子级行标识、多级明细 | `references/form/guide-form-sub-detail.md` |
| 物理表、多物理表、附属物理表、saveFormTable、getFormAGroupList、字段管理其他页签、字段超过100、add-physical-table、add-physical-field | `references/form/guide-form-physical-table.md` |
| 虚拟表、虚拟表单、数据源表单、业务表展示、数据加工结果 | `references/form/guide-virtual-form.md` |
| 字段定义、字段类型、关联字段码表、DateRange、multiple、选项前导零、编码规则转选项 | `references/form/ref-form-fields.md` |
| 表单布局管理、编辑、初始化、代码块、从样图制作模板、套模板后微调、源样式还原 | [表单布局总览](references/form/layout/layout-overview.md) |
| 明细整体显示／编辑／必填行数、行操作权限、操作者过滤 | `references/form/layout/detail-settings.md` |
| 明细合计、过滤已选、批量添加、合并、分组、按钮、排序、搜索 | `references/form/layout/detail-advanced.md` |
| 流程表单多套布局、节点绑定、节点回落默认、布局改名、修改布局名称/描述、wf-form layout rename、设置默认布局、切换默认布局、wf-form layout set-default、流程系统字段、系统字段摆进布局、提交人/提交人部门/提交时间/流程编号/流程标题/紧急程度/流程状态/工作流名称、add-system-field | `references/form/layout/workflow-layout.md`（节点细节继续读流程指南） |
| FLOW/EXCEL、布局样表、布局蓝图、字段分组、singleRow | `references/form/layout/planning.md` |
| 布局样式模板总览、公共规则、form layout init | `references/form/layout/template/template-guide.md`（分类入口） |
| 表格式简易模板新增、编辑、预览 | `references/form/layout/template/easy.md` |
| 表格式高级模板共用结构、重复规则、网格、样式和写入语义 | `references/form/layout/template/advanced-common.md` |
| PC 高级表格式模板复制、新建、编辑及完整样例 | `references/form/layout/template/advanced.md` |
| 移动高级表格式模板复制、新建、编辑及标准版／蓝色商务／青蓝冰水 | `references/form/layout/template/advanced-mobile.md` |
| 表格式高级模板 CSS、主题变量、明细表隔行、组件选择器 | `references/form/layout/template/advanced-css.md` |
| 流式布局模板 | `references/form/layout/template/flow.md` |
| 图片/XLSX源样式还原、imageStyles、pageLayouts、已有字段绑定、字体字号颜色确认、style-review、layout extract/compile/apply/verify/style-audit | `references/form/layout/source-restoration.md` |
| 已有表单加字段、改必填/只读、布局被重建、add-field --reinit、别动别人的表、布局组件、associatedId、字段标题取不到、布局级分组、add-group、groupId=-1、Collapse、不落字段分组、系统日志分组、系统字段进布局、SysField、--all-system-fields、多列容器、MultiColumn、一行两列、一行三列、ColumnTwo、ColumnThree、容器替换、container list/add/remove、move-field、字段移进容器、字段移出容器 | `references/form/layout/incremental.md` |
| 表单复杂编号、serial-mark、流水号、代字 | `references/form/guide-form-serial-mark.md` |
| 分类搜索、分类筛选、list-search-group、选项配置、日期粒度、选项排序 | `references/common/ref-cli-commands.md` |
| 表单消息提醒、数据变动提醒、form message、提醒对象、推送渠道、IM提醒 | `references/form/guide-form-message.md` |
| 表单数据读写、form data、写入数据、查询数据、删除数据 | `references/form/guide-form-data.md` |
| 关联 EB 字段选数、关联视图、浏览框列表式、移动端显示列、ebBrowserList | `references/form/guide-eb-browser-view.md` |
| 关联页签、数据关联、association、页签显示布局、关联数据筛选、删除关联页签 | `references/form/guide-form-association.md` |
| 流程归档权限、归档查看/编辑/删除、归档附件权限、form permission archive、创建人相关、字段相关、矩阵相关、归档卡片 | `references/form/guide-form-archive-permission.md` |
| 表单数据权限：创建、共享、导入导出、监控；权限码表、主体关系、布局、条件、附件赋权及跨表单同步示例 | `references/form/guide-form-permission.md` |
| 列表自定义文本列、富文本列、列里插入字段、form nlist、列表式视图 | `references/form/guide-list-custom-text.md` |
| 显示转换、showTrans、行样式、rowStyle、条件类型、simple/advanceTwo、其他字段值(高级版)、跨字段条件、行背景色 | `references/form/guide-display-conversion.md` |
| 流程、审批、workflow、提交流程、flowpage、预填、URL传参、节点、操作者、审批人、连线、节点批量设置、批量字段权限、多节点配置、workflow node batch、矩阵取人、matrix-rules、矩阵条件列、targetField 类型、人员字段取部门 | `references/workflow/guide-workflow.md`（**矩阵条件列类型决定 targetField 类型：部门列要 Department、分部列要 SubCompany；人员字段不能直接反推部门**） |
| 工作流打印模板、打印 PDF、适用范围、排除范围、引用节点、打印意见 | `references/workflow/guide-workflow-print-template.md` |
| 撤回管理、加审管理、减审管理、接收人范围、指定流转接收人范围、转发传阅抄送收回、功能管理 | `references/workflow/guide-function-management.md` |
| 工作流基础设置、权限设置、auth-set、共享设置、share-set、按条件共享、共享字段权限、提醒设置、remind-set、指定节点提醒、邮件短信模板 | `references/workflow/guide-base-auth-share-remind.md` |
| 拟签意见、draft-opinion、节点转发、forward-setting、节点签字意见、必须签批签名、隐藏意见输入框、意见显示类型 | `references/workflow/guide-opinion-settings.md` |
| 流程绑的表、流程关联表单、workflow info、workflowId 查表单、formId 不是 objId | `references/common/ref-cli-commands.md`（`workflow info` 一行） |
| 权责表、权责矩阵、权责表方式流程、分支场景、变量映射 | `references/workflow/guide-workflow-auth-resp.md` + `references/workflow/guide-workflow-condition.md` |
| 公文流程、公文审批、收文、发文、公文设置、正文设置 | `references/workflow/guide-workflow-odoc.md` + `references/workflow/guide-workflow.md` |
| 分支条件、出口条件、条件JSON、save-condition、连线条件、condition add | `references/workflow/guide-workflow-condition.md` |
| 条件操作符编码、字段类型矩阵、关系符 | `references/workflow/operator-matrix.md` |
| 动作流、跨表单、写入台账、ActionEbAdd/ActionEbUpdate/ActionEbDelete、提交事件、自定义事件触发、内置MQ监听/发送、HTTP/HTTPS、DML/数仓 | `references/workflow/guide-workflow-action.md`；复杂动作流组件契约按需读取 `actionflows/SKILL.md` 及其 `references/components/` |
| 数据同步、批量同步数据、定时同步、同步三方接口数据、大数据量同步、分页同步、同步超时、数据太多同步失败、内置MQ拆流、页数记录表、无总数分页、ROUNDUP页数、偏移量、upsert同步 | `references/workflow/guide-workflow-action.md` + `actionflows/references/patterns/data-sync.md`（数据同步场景：写入策略 + 三种分页方案选型——双流+内置MQ分页 / 页数记录表续跑 / 单流条件循环，含公式速查与常见错误） |
| fieldName、fieldValue、表单转JSON、流程表单组装JSON、键值对数组、E9接口传参、接口报文组装、数组参数赋值、循环生成JSON、生成JSON/XML文本 | `references/workflow/guide-workflow-action.md` + `actionflows/references/patterns/form-to-json.md`（流程表单转 JSON 报文场景） |
| 明细校验、明细拦截、明细查重、流程提交校验、金额校验、日期交叉、出差日期重叠、日期区间校验、提交拦截、拦截提示、逐行校验、明细不能重复、校验所有违规行、终止拦截 | `references/workflow/guide-workflow-action.md` + `actionflows/references/patterns/detail-validation.md`（流程明细数据校验拦截场景：逐行规则 / 行间跨单查重 / 日期交叉 / 主表区间四类方案，分支内终止拦截 + 追加字符串变量汇总提示 + 自定义函数） |
| 发票报销、发票关联草稿、草稿流程标识、报销状态、报销单、核销控制、云报销、发票去重、invoice | `references/workflow/guide-workflow-action.md`；组件契约 `actionflows/references/components/finance/InvoiceReim.md` 与 `InvoiceDraft.md`（发票报销 / 草稿标识组件） |
| 鉴权、登录、auth、ETEAMSID、多环境、profile、切换环境 | `references/auth/guide-auth.md` |
| HRM矩阵、条件矩阵、部门矩阵、分部矩阵、matrix、映射表、行 id、rowId、syncType | `references/hrm/guide-matrix.md` |
| 报表、设计器报表、EDC报表、新建报表、report build、数据集、报表列、父格、合并、冻结、tableName | `references/report/guide-report-build.md`（建表主干）· `guide-report-modify.md`（改已有）· `ref-report-pitfalls.md`（先扫注意点） |
| 报表查询条件、高级搜索、筛选、queryType、默认值三件套 | `references/report/guide-report-query.md`；细则 `query-condition-api-guide.md` |
| 日期类型四档、年月日时分秒、ymdhms、仅在查询时取数、analysisWithQuery、查询设置 | `references/report/query-condition-api-guide.md`（§3.1.1 / §十）；`report scan date-type` / `report query config` |
| 数据补全、valueCompletion、选项补齐、dsSelectField、dsBrowserField、全部选项、手动选择 | `references/report/value-completion-guide.md`；`report scan data-fill` / `report sheet data-fill` |
| 数据集筛选、行级过滤、queryInfoSave、func 白名单 | `references/report/dataset-query-filter-guide.md`；`report dataset filter` |
| 500 体检、报表内部错误、preflight、transSelectOptions、幽灵格、gridline 键 | `references/report/report-internal-error-guide.md`；`report preflight` |
| 多 Sheet、复制Sheet、动态sheet分页、一组一页、childMerge、子格合并、树形从属、autoZoom、列宽百分比 | `references/report/multi-sheet-and-filter-guide.md` · `paged-group-report-guide.md`（§3.3）· `layout-showlocation-freeze-guide.md`；`report sheet copy/pagination/col-width` |
| 数值单位、万元、亿元、prefixAndSuffix、效果图反解 | `report infer-affix`；`formula-cell-api-guide.md` |
| 报表命令、report 子命令、report build/verify/fix/scope/snapshot | `references/report/ref-report-commands.md` |
| 报表代码块、开始区代码块、cusCode、按 sheet 存 JS/HTML | `report code-block get/set/clear`；先读 `references/report/code-block-guide.md` |
| 报表接口、saveReportDevInfo、addDataset、getReportDevInfo、报表落库流程 | `references/report/api-report-build-fast-path.md` · `report-config-schema.md`（配置结构） · `report-data-model.md`（枚举） |
| 报表单元格模型、cellType、displayType、expandType、groupType、countType | `references/report/report-data-model.md` · `report-config-schema.md` |
| 报表权限、共享范围、viewRight、权责矩阵 | `references/report/report-permission-guide.md` |
| 报表版本、快照、生命周期、回收站、复制挂菜单 | `references/report/report-lifecycle-api-guide.md` |
| 报表条件格式、数据条、图标集 | `references/report/condition-format-guide.md` |
| 汇总格、合计行、合计列、分组汇总、子表 1:N 收敛成一行、汇总锚点、汇总格父格、扩展块父格、合计行父格、自增序号、Sheet 跳转 | `references/report/cross-dataset-filter-guide.md`（§2.3.2 汇总格三件套）· `references/report/expansion-block-parent-config-guide.md` · `references/report/branch-scene-guide.md` |
| 卡片式报表、一条记录一张卡片、发票卡片、设备卡、工单卡、段落明细表、档案报表、人物档案、钻取、下钻、分页分组、每页固定行数、分片冻结、宽表不分页、行分栏、列分栏、分栏报表、折叠树、树形展开、多级列组、同比环比、财务统计表、多报表交叉案例 | `references/report/card-report-guide.md` · `dossier-report-guide.md` · `drilldown-report-guide.md` · `paged-group-report-guide.md` · `shard-freeze-report-guide.md` · `column-split-report-guide.md` · `advanced-crosstab-tree-guide.md` · `crosstab-raw-workbook-guide.md` · `financial-stats-report-guide.md` · `multi-report-crosstab-casebook.md`（同目录） |
| 报表验证纪律、回读清单、diff 键、字节安全、克隆纪律、服务端与浏览器端差异 | `references/report/report-verification-discipline-guide.md` |
| 报表案例提示语、可粘贴需求描述、需求分析模板、需求拆解 | `references/report/report-case-prompts.md` · `references/report/report-requirement-analysis-template.md` |
| 报表设计器功能说明、帮助手册、打印导出、主题样式、页面布局 | `references/report/report-help-guide.md` · `references/report/report-designer-feature-map.md` |
| 报表搭建失败收尾、空壳清理、失败不阻塞、部分保存 | `references/report/build-resilience-guide.md` · `references/report/safe-partial-save-guide.md` · `references/report/failure-cleanup-and-nonblocking-guide.md` |
| 报表搭建顺序、建壳流程、保存判定、公式四件套、克隆纪律、字段绑定、雪花 id 精度 | `references/report/report-building-guide.md` · `references/report/api-report-build-fast-path.md` · `references/report/snowflake-id-precision-guide.md` · `references/report/field-bind-exact-match-guide.md` |
| 报表定位、只改点名项、改动范围、修复顺序 | `references/report/targeted-fix-guide.md` · `references/report/user-request-scope-only-guide.md` |
| 新页面、导出、路由、entry.js、regOvProps、regReactChildren、asyncImport、publicUrl、Suspense、${appId} 固定写法、appId 填数字 | `references/coding/guide-page-export.md`（前端代码） |
| 写页面、页面代码、React编码、组件、entry.js模板、formClient、字段常量、当前用户、currentUser、window.TEAMS、租户、tenantKey、主题色、语言、权限码、authorityList、部门树、组织架构、getOrgTree、人员搜索、getEmployeeByKeyWords、页面发起流程、flowpage、预填跳转 | `references/coding/guide-page-code.md`（前端代码） |
| HTML 原型还原、HTML 转 React、原型 CSS、复用样式、不写 CSS、class/className、内联 style、浮层、Portal、CSS 作用域 | `references/coding/guide-html-to-react.md`（前端代码） |
| 页面设计器、配置式页面、仪表盘、看板页、designer、page create、comp-add、工厂模板、factory、组件模板、页面布局、designer layout/save、layout --out、布局导出文件、布局离线编辑、页面版本、version revert、发布页面菜单、publish-menu、自定义CSS、组件样式、选择器、DOM结构、样式不生效 | `references/ebuilder-designer/guide-designer.md`（布局层主干）· `guide-designer-components.md`（组件 config）· `guide-designer-factory.md`（工厂模板）· `guide-designer-version.md`（版本）· `guide-designer-css.md`（自定义 CSS 与 DOM 结构索引） |

## Reference（参考手册）

| 用户意图关键词 | 加载文档 |
|---------------|---------|
| **单条/局部**：CLI、命令、打包、build、import、只建一个空应用、只建一张表、app 列表/详情/改名/删除、菜单、project、matrix | 用对应单条命令，速查见 `references/common/ref-cli-commands.md`；**要成套搭出应用下的表单/流程 → 走 spec（见「批量搭建」行）** |
| 应用发布、启用应用、停用应用、发布到前台、取消发布、应用发布信息、前台入口、应用名多语言、app enable/disable/publish/unpublish/publish-info、app lang | `references/app/guide-app-publish.md` |
| 应用设置、菜单设置、电脑端显示/隐藏/不显示、多级菜单全部收起/展开、移动端显示、默认首页、字段权限启用/禁用、app setting get/set | `references/app/guide-app-settings.md`（publishInfo 层；与前台发布配置 / app range 区分） |
| 应用管理权限、管理对象、应用管理员、添加/移除管理权限、内联权限分组、权限分组、分组成员、app manager、app manager group | `references/app/guide-app-manager.md`（管理对象 + publishInfo.rightGroupList；区别于独立「权限组」页） |
| 应用访问权限、内联分组功能、应用资源统一授权 | `references/app/guide-app-permission.md` |
| 独立权限组：系统组、自定义组、成员、资源功能码表和表单数据范围 | `references/app/guide-app-usage-group.md` |
| 权限调整：按人员、部门、分部、角色或岗位查询并批量复制、转移、删除资源权限 | `references/app/guide-app-permission-batch.md` |
| 完整实施方案、规划能力地图、资源依赖、需求映射、plan 前预检、**方案澄清、可行性预检、哪些做不到**、平台架构、Ecode、默认台账与菜单 | `references/common/map.md`，随后使用 `references/common/guide-plan-template.md`（0.1 节）与 `references/common/capability-boundaries.md` |
| **批量搭建**：新建应用并按需求搭建、从零搭建、按需求搭建、严格按照需求搭建、一次建多张表、批量建表、批量建流程、表单 spec、流程 spec、spec 分两份、流程引用已有表单、应用+表单+流程、完整业务方案落地、一次创建多个资源、app.spec.json、spec、spec plan/apply、幂等、重复执行不重复建、断点续跑、apply 并发、不按业务域拆分、plan 语义预检、条件类型算子、选项值不存在、出口完备性、EXIT_AMBIGUOUS、图连通、孤立节点、不可达、到不了结束、--strict、未解析组织引用、plan --reset、EBuilder 自关联、上级单位、sformId 指向自身、form:本表 key、归档节点、archive、结束节点 end、confirm 是确认会签、spec plan --state 文件不存在、固定列预检、dataKey 保留字、所有人可查看、全员查看、普通员工可查看、allowEveryone、默认收权、spec 外补全、请到页面手工配置、单条命令补齐、节点菜单设置、menuSettings、menu-setting、意见征询、转办、抄送、表单日志、修改意见、modifyOpinion、自定义菜单、customMenus、custom-menu、创建流程菜单、短信菜单、自定义按钮、文档比对、节点校验、node validate、提交校验 | `references/common/guide-app-spec.md`（**批量/成套搭建默认走 spec**：≥2 个关联资源一次 plan → apply；**一份业务方案只写一份 spec（schema 不限数量，表再多也不按业务域拆分）**；**表单 spec 与流程 spec 必须分开，混写直接拒绝**；流程 spec 只引用外部表单 `obj:<objId>`；**EBuilder 自关联用 `sformId:"form:<本表key>"`，支持，不会判环**；**归档=平台自动创建的结束节点，links 写 `to:"end"`，不要声明 archive 节点**） |
| 首次安装（还没装 CLI）、升级、装不上、skill 重装、skill remove、skill sync、references 文档缺失、WorkBuddy | 首次安装看 skill 根目录 `INSTALL.md`；CLI 安装后看 `references/common/guide-install.md` |
| 能力边界、支不支持、能不能做、不支持的能力、**证据等级、CLI 没暴露** | `references/common/capability-boundaries.md`（命令表只能证明 CLI 没暴露，不能当平台不支持） |
| 接口文档导入、Postman、系统接口、连接器接口、createSystemInterfaceByAi、接口批量创建 | `references/esb-interface/guide-import.md` |
| 系统菜单、内置菜单、挂系统页面到菜单、menuUrl、pageType、工作流菜单、独立页面菜单、菜单改名、menu rename、重命名菜单、找不到菜单、二级菜单、子菜单、父菜单、菜单层级、menu add-table --parent、menu add-start --parent、菜单排序、菜单顺序、放第一个、menu order、showOrder、--first、菜单打开方式、新窗口、openMode、menu open-mode、移动端菜单、H5 菜单、--terminal、PC 菜单同步到移动端、菜单同步、同步 PC 菜单、menu sync、菜单批量、整树导入、menu import、菜单 JSON、菜单可见范围、可见范围内禁用、--scope disabled、menu permission | `references/menu/system-menus.md` + `references/common/ref-cli-commands.md` |
| 菜单链接、目录转换、菜单显隐、默认启用、默认选中、图标、功能描述、显示条件、menu configure、menu get/targets/link/icons/condition-candidates | `references/menu/guide-menu-config.md` |
| 菜单权限、可见范围、范围内禁用、职级/分部/角色/岗位/群组/外部联系人授权、menu permission schema/get/browse/entry | `references/menu/guide-menu-permission.md` |
| 编译、语法、报错、不支持、babel、打包、var、const、let、es2015、stage-2 | `references/coding/ref-compile-rules.md`（前端代码） |

## Components（组件文档）

| 用户意图关键词 | 加载文档 |
|---------------|---------|
| 组件通用属性、components 通用、className、style、customRender、overlayClassName、prefixCls、CSS 变量、组件主题、弹层样式、表单组件通用属性、readOnly/required/disabled | `references/components/ref-component-common.md` |
| Button、按钮 | `references/components/@weapp-Button.md` |
| Table、表格 | `references/components/display-Table.md` |
| List、列表 | `references/components/display-List.md` |
| Pagination、分页 | `references/components/display-Pagination.md` |
| Icon、图标 | `references/components/display-Icon.md` |
| Avatar、头像 | `references/components/display-Avatar.md` |
| EChart、图表、Echarts | `references/components/generic-Echarts.md` |
| 文件预览、CorsComponent | `references/components/display-FilePreview.md` |
| Input、输入框、文本框 | `references/components/form-Input.md` |
| 人员选择、Browser Employee、resource | `references/components/form-EmployeeBrowser-api.md` |
| 部门选择、Browser Department、department | `references/components/form-DepartmentBrowser-api.md` |
| Upload、文件上传、附件、FileComponent | `references/components/form-Upload.md` |
| Badge、徽标 | `references/components/base-Badge.md` |
| Tag、标签 | `references/components/base-Tag.md` |

## 组合场景

| 场景 | 需加载的文档 |
|------|-------------|
| CRUD 列表页 | `references/coding/guide-form-crud.md`（前端代码） + `references/components/display-Table.md` + `references/components/display-Pagination.md` |
| 表单新增/编辑弹窗 | `references/coding/guide-form-crud.md`（前端代码） + `references/coding/guide-edit-backfill.md` + 对应表单组件文档 |
| 新建完整应用 | `references/common/ref-cli-commands.md` + `references/form/guide-create-form.md` + `references/coding/guide-page-export.md`（前端代码） |
| 流程触发页面 | `references/workflow/guide-workflow.md` + `references/coding/guide-form-crud.md`（前端代码） |
| 流程分支条件 | `references/workflow/guide-workflow.md` + `references/workflow/guide-workflow-condition.md` |
| 跨表单动作流 | `references/workflow/guide-workflow.md` + `references/workflow/guide-workflow-action.md` |
| 编译报错排查 | `references/coding/ref-compile-rules.md`（前端代码） |

- 流程功能设置（batch-set/auto-approve/other-set/水印/导入/事项赋权/文档权限）：`references/workflow/guide-function-settings.md`

## 页面设计器扩展索引

| 功能关键词 | 参考文档 |
|---|---|
| 页面权限、页面使用范围、页面禁用范围、页面矩阵授权、page permission | `references/ebuilder-designer/guide-page-permission.md` |
| 组合页面、组合页签、页签可见范围、页签禁用范围、组合页头、组合复制、page combination | `references/ebuilder-designer/guide-page-combination.md` |
| 普通页面源码、页面 JS/CSS、页面SDK、ebSdk、pageSdk、pageLoad、compLoad、compBeforeMount、getExports、列表插件、页面组件实例、designer source | `references/ebuilder-designer/page-source/page-source-guide.md`（功能、编写、保存）· `references/ebuilder-designer/page-source/sdk-index.md`（11 类 61 条 SDK 接口） |
| 页面事件、组件事件、单击、加载完成、事件动作、打开页面、刷新组件、条件控制、显示隐藏组件、显示菜单、执行ESB、执行逻辑流、企业微信会话、扫描上传、报表事件、designer event | `references/ebuilder-designer/events/guide-events.md`（顺序多动作、递归条件、命令与范围）· `references/ebuilder-designer/events/actions-interaction.md` · `references/ebuilder-designer/events/actions-integration.md` |
| 组件权限、组件使用范围、组件禁用范围、矩阵相关、designer permission | `references/ebuilder-designer/component-permission.md` |

| 移动端标签栏、TabBar、标签菜单、记忆菜单、默认菜单、designer tabbar | `references/ebuilder-designer/guide-tabbar.md` |

| NList、列表数据范围、分组聚合、COUNT/SUM/MAX/MIN/AVG、数据扩展、CLICKDATA | `references/ebuilder-designer/guide-list.md` |

| 列表过滤、排序、搜索、分类搜索、操作按钮、listButtons、designer list controls | `references/ebuilder-designer/guide-list.md` |

| 表头快捷操作、隐藏表头、勾选框禁用、上下级、superiorField、enableGroup | `references/ebuilder-designer/guide-list.md` |

| CustomPage、自定义页面组件、内嵌页面、conditionControl、showCondition、customPageButtons | `references/ebuilder-designer/guide-custom-page.md` |

| 事件顺序、多动作、递归条件、IF/ELSEIF/ELSE、action/branch、行点击 | `references/ebuilder-designer/events/guide-events.md` |

| 普通页面管理、重命名、复制页面、转移应用、页面分组、page rename/copy/transfer/delete | `references/ebuilder-designer/guide-page-management.md` |

## 门户（portal）

| 功能关键词 | 参考文档 |
|---|---|
| 门户、portal、门户页面、门户目录、指定URL、移动端门户、新建门户、删除门户、门户使用范围、使用范围中禁用、维护者、默认首页、portal page、系统门户、登录首页、门户和页面的区别、门户多页签、选项卡、页签管理、portal page tab | `references/portal/guide-portal.md`（门户=全系统级登录入口、按权限控制可见；Ebuilder 页面=单个应用内资源；多页签 add/rename/hide/show/order/delete） |

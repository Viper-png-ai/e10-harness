# e10-cli 安装指南

> 如果只拿到薄层 skill 包 `weaver-e10-builder.zip`：本文件就在 skill 根目录。CLI 可在线安装 `npm install -g weaver-e10-builder`，或向发布方获取离线 tgz。装好 CLI 后，完整文档会自动同步进 skill 的 `references/`。

需提前获取两个安装包（离线安装）。

## 环境要求

- Node.js 18+

## 第 1 步 安装 CLI

```shell
npm install -g ./weaver-e10-builder-<版本>.tgz
```

### 升级（覆盖旧版）

无论旧版怎么装的，**CLI 包和 skill 都先卸再装**最干净（e10-cli 有两个 bin：e10-cli + ecodecmd，卸装能重置 bin 链接不留残留；skill 不卸会留旧文件，新版删掉的命令文档/actionflows 仍残留，**这是"删不干净"的主因**；不要用 --force）：

```shell
# 1. 卸旧 CLI 包（npm link 装的也必须先卸，否则留符号链接残留）
npm rm -g weaver-e10-builder

# 2. 卸旧 skill（清干净旧文件，避免新版删掉的文档/py 残留；旧版名 skill-e10-cli、新版名 weaver-e10-builder，保险起见都删）
npx -y skills remove skill-e10-cli
npx -y skills remove weaver-e10-builder
#   若 skills remove 无效，手动删目录：rm -rf ~/.claude/skills/skill-e10-cli ~/.claude/skills/weaver-e10-builder

# 3. 装新版 CLI + skill
npm install -g ./weaver-e10-builder-<版本>.tgz
npx -y skills add ./weaver-e10-builder.zip --skill -y
```

> ⚠️ 1.0.2 起 auth 加密改用 OS keychain 动态密钥，旧版（1.0.1 及更早）的 auth 文件无法解密，升级后需重新登录（见第 3 步）。

> 同名包直接 `npm install -g ./weaver-e10-builder-<版本>.tgz` 一般也能覆盖；但旧版若是 `npm link` 装的，必须先 `npm rm -g e10-cli` 再装。

## 第 2 步 安装 Skill（Claude code 为例）

将 `weaver-e10-builder.zip` 放入工作目录，然后：

```shell
npx -y skills add ./weaver-e10-builder.zip --skill -y
```

其他 AI 工具（如 workbuddy）可手动导入 skill 包，不依赖 `skills` CLI。

### 关于 skill 文档（初次使用必看）

skill 包是**薄层**（只有 `SKILL.md`、`_catalog.md` 等指令文件）；完整文档树（`references/`、`actionflows/references/`、`assets/`）随 **CLI 包**分发，安装后同步进已装 skill 目录，AI 直接读 skill 自带的文档。

同步有三条路径，**任意一条生效即可**，且幂等（版本一致就跳过）：

1. `npm install -g` 装完自动同步（靠 CLI 的 postinstall）
2. `e10-cli auth status` —— 每次会话都会检测并补同步（推荐，平时不用管）
3. `e10-cli skill sync` —— 手动兜底

> ⚠️ **npm 11+ 默认拦截 install scripts**，装 CLI 时会看到 `install scripts not yet covered by allowScripts` 警告，postinstall 被跳过——**不影响使用**，走路径 2 即可。想放行：`npm config set allow-scripts=weaver-e10-builder --location=user`

> 薄层 skill 重装后文档会没了、或 CLI 升级后文档没跟上，都跑一次 `e10-cli auth status` 自愈（先删旧文档树再整树重拷，源里删掉的旧文档不会残留）。

## 第 3 步 登录

鉴权方式：从浏览器获取 ETEAMSID（DevTools → Application → Cookies），然后执行：

```shell
e10-cli auth set --eteamsid "PCACCOUNT_xxx" --base-url "https://weapp.your-domain.cn"
```

> 登录后自动根据域名识别环境并切换 Profile，多环境互不干扰。

## 第 4 步 验证

```shell
e10-cli auth status
```

输出示例：

```
✅ 已登录
   userId:    2765550234448235905
   tenantKey: tqg5y9ii8t
   baseUrl:   https://weapp.mulinquan.cn
   profile:   mulinquan
   auth 文件: C:\Users\Administrator\.e10-cli\profiles\mulinquan\auth
```

---

## 完整卸载

彻底卸干净（CLI 包 + skill + 鉴权，按需选）：

```shell
# 1. 卸 CLI 包
npm rm -g e10-cli

# 2. 卸 skill
npx -y skills remove weaver-e10-builder
#   或手动：rm -rf ~/.claude/skills/weaver-e10-builder

# 3.（可选）清鉴权：多环境 token 都存这里，不清可下次复用；确认要清再执行
rm -rf ~/.e10-cli
```

---

## 多环境切换

```shell
e10-cli auth set --eteamsid "PCACCOUNT_yyy" --base-url "https://weapp.other-domain.cn"
e10-cli auth profile list       # 查看所有环境
e10-cli auth profile use <name>  # 切换环境
```

---

## 快速上手

```shell
# 应用与表单
e10-cli app list
e10-cli form create <appId> "表单名" --fields @fields.json
e10-cli form read <objId> --app-id <appId>

# 流程
e10-cli workflow create <appId> <formObjId> "流程名称"
e10-cli workflow nodes <workflowId> --mode list
e10-cli workflow set-operator <wf> <nodeId> 张三

# 更多
e10-cli --help
```

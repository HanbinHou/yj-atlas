# 咏迹 Atlas · YJ Atlas

两站当前发布范围、复测和下一阶段见 [工作计划和验收标准](docs/YJ-Plan.md)。

咏迹 Atlas 是咏迹探所维护的建筑案例、材料与书目资料库。这个仓库对应 [yjatlas.com](https://yjatlas.com/)。咏迹探所工作室官网 [yongji.yjatlas.com](https://yongji.yjatlas.com/) 使用独立仓库和独立部署。

## 找参考与我的场地

首页「找参考」只展示完整的城市更新案例。图片、图纸、段落命中时展示所属案例。已发布 13 篇，其中资产盘活 7 篇、公共空间 6 篇。编辑数据在 `src/data/illustrated-cases.json`，三档 WebP 图片在随 Git 同步的 `public/case-studies/<slug>/`。原始图源台账与未选素材单独留存。其他建筑案例、专题、材料、阅读书目、书库以及站内搜索从 `/resources/` 进入。

「我的场地」在 `/site/`，复用书库的会员账号。访客资料在当前浏览器，登录后场地名称、场地说明和公开案例、图片、图纸及段落的收藏可随账号跨设备同步。旧版或访客资料第一次导入前由用户确认。聊天、输入草稿、讨论要点和自行上传的现场照片只在本机保存。提问时，`/api/agent` 使用已发布案例的图注与正文、用户问题、近期对话、已确认场地文字和参考编号。详见 [账号与跨设备同步](docs/Account-Sync.md)。

### AI 问答额度（测试期）

「找参考」「我的场地」和资料页「问一问」共用 `/api/agent`。访客在同一公网 IPv4 或 IPv6 /64 下每天共用 2 轮，按北京时间零点重置。有效登录账号使用独立的每日额度。当前账号默认 6 轮，网络每天最多发起 12 次模型请求，全站最多 100 次。客户端只负责显示，服务端用 D1 条件写入并检查实际占位结果。不同网络可以有独立的访客额度，办公室或公共网络可能多人共享额度。

- 数据库绑定仍为 `DB`，沿用已有登录会话。在空的 AI 计数库首次查询时自动创建 `ai_calls` 表和索引，等效建表脚本见 `migrations/0002_ai_calls.sql`。不改动用户、会话或图书下载表。绑定或额度查询失败则暂停调用模型。
- `GET /api/agent` 携带站内 `x-agent-client` 请求头，仅返回调用者当天的额度，不发起模型请求。正常回答后返回剩余轮次。超额返回 429。发生上游错误或回复被过滤时正常结算会归还个人额度，网络和站点仍计入尝试次数。未正常结算的占位保留至自然日结束。
- 计数表使用按日变化的带密钥摘要，记录渠道、状态和模型返回的 token 用量，不保存原始 IP、问题、答案或现场图片。新请求会清理当天及前 6 天之外的记录。给生产环境单独配置 `AI_QUOTA_SECRET` 可隔离模型密钥轮换，未配置时使用服务端模型密钥生成摘要。更换摘要密钥会改变当天的计数标识，宜在换日时操作。
- 可选服务端变量 `AI_MEMBER_DAILY`、`AI_NETWORK_DAILY`、`AI_SITE_DAILY` 分别控制账号、网络和站点上限。更改账号默认值也要同步更新 `src/scripts/atlas/quota.js` 首次提示。次数不能直接换算成费用，账单以服务商为准。
- 本机验证使用 Node 24 和内存 SQLite。运行 `node --test scripts/test_atlas_quota.mjs scripts/test_atlas_owner_api.mjs scripts/test_atlas_13_rank.mjs`。

Pages Functions 新增了对 `src/data/illustrated-cases.json` 的依赖，若从独立目录发布，务必在同一目录保留对应版本的 `functions/` 与 `src/data/illustrated-cases.json`。发布根目录只指定站点构建好的 `dist/`，不要将代码、内审资料或环境变量上传为静态文件。

## 第一次接手，从这里开始

| 要做的事 | 在哪里操作 |
| --- | --- |
| 修改案例、材料或书目 | `src/content/cases/`、`src/content/materials/`、`src/content/books/` |
| 新增或替换图片 | `public/images/`。案例图片在 `public/images/cases/` |
| 修改网站菜单、页头、标签页图标 | `src/layouts/BaseLayout.astro`、`src/components/` 及 `public/favicon*` |
| 用图形界面维护内容 | 本机的 `admin/` 管理工具 |
| 保存文字、代码及改动历史 | GitHub 私有仓库 `HanbinHou/yj-atlas`，主分支为 `master` |
| 把新版本发布给访客 | Cloudflare Pages 项目 `yj-atlas`，用 Wrangler 上传构建结果 |

当前 Windows 项目目录是 `D:\claude_code\aw-arch`。站点用 Astro 生成网页，站内搜索和问一问都从 `src/data/catalog.ts` 构建，Pagefind 另生成静态索引。旧封面由 Sharp 从本地原图生成 WebP，缺少原图会使构建失败。只编辑文档或图片时，也可以直接修改本地文件。

## 验收记录

2026-12-13 核对孟加拉国民大会堂的 05.jpg、06.jpg，原目录和发布副本均无文件，线上返回 HTML。已撤掉两个无效引用。保留 02、03、04、07、08 顺序，找到原文件并核实来源后再恢复缺图。两站共用复测脚本见 `scripts/check_yj_phases.cjs`。

## 本地预览和维护

在仓库根目录打开 PowerShell。此项目已用 Node.js 24 构建验证。

~~~powershell
npm.cmd ci
npm.cmd run dev
~~~

打开终端显示的本地地址。修改后先打开受影响的列表页和详情页，核对标题、图片及链接。需要核对实际发布的静态产物和搜索时，执行以下命令。

~~~powershell
npm.cmd run build
npm.cmd run preview
~~~

`npm run build` 完成后会自动执行 Pagefind 的 `postbuild`，站点和搜索文件都放在 `dist/`。Astro 的本地预览用于核对网页和搜索。测试联系表单或 AI 问答时，应使用 Cloudflare Pages 的本地模拟或现有测试环境，并配置该环境所需的密钥。

本机内容管理工具在 `admin/`。当前电脑可双击 `run_admin.bat`，打开 [本地管理页](http://localhost:5000)。该脚本指定了原电脑上的 Python 路径。换电脑后，也可在项目根目录执行下面的命令。

~~~powershell
python -m pip install -r admin/requirements.txt
Set-Location admin
python app.py
~~~

管理工具编辑的是本地 Markdown 和图片。保存之后，按发布流程更新 GitHub 和线上网站。

## 城市更新图文案例怎么扩充

- 每篇保留稳定的 `id`、`slug`、`path` 与图片编号。原两篇用 C、P，新增两组用 A01–A06、P01–P05。P01 是项目，P001 是旧图号，P01-01 是新图号。收藏和跨页引用依赖这些编号。
- 沿用上生·新所的版式。按业主问题组织正文、照片和图纸，保留可借鉴的判断、适用限制、逐图来源、文末图集。项目级来源写明单图署名待核。图片只在详情页展开，首页保留封面与问题。
- 为每篇录入地点、团队、类型与检索关键词。构建后核对站点地图、站内索引、案例页和每张图的三个尺寸，运行 `node --test scripts/test_atlas_owner_api.mjs scripts/test_atlas_13_rank.mjs` 并复测收藏、图片引用与 AI 返回的案例链接。

## 旧版资料库案例图片怎么存

1. 案例文字和图片顺序写在 `src/content/cases/<案例名>.md`。常规图片引用放在 Markdown 开头的 `images` 列表，沿用该案例的数据格式。
2. 图片文件放在 `public/images/cases/<案例目录>/`。页面地址从 `/images/cases/` 起写，无须写 `public`。文件名、大小写和扩展名要一致。
3. 构建会把 `public/` 中的图片带入 `dist/`。发布后，由 Cloudflare Pages 向访客提供这份静态文件。线上访问与本机是否开机无关。
4. `.gitignore` 排除了 `public/images/`。GitHub 保存案例文字和其中的图片地址，整套图片文件需要另行备份。换电脑恢复时，先克隆仓库，再把原目录结构下的整份 `public/images/` 放回去。用封面、详情图和站点搜索各抽查一次。
5. 备份应保留 `public/images/` 下的完整结构，包括案例、材料、书目和联系页图片。用 NAS、移动硬盘或已有的文件备份服务保存一份独立副本。Cloudflare 上的已发布图片用于对外访问，原始图片或未发布素材应保留在本地备份。

「孟加拉国民大会堂」的 `05.jpg` 和 `06.jpg` 仍缺原图，已移除对应引用。拿到原图后再核实和恢复。

## 发布到 yjatlas.com

GitHub 和线上发布是两个步骤。当前 Cloudflare Pages 项目使用 [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)，没有连接 GitHub 自动发布。仓库里保留的 Netlify 配置不参与当前上线流程。

1. 在本地确认内容、图片齐全，运行 `npm.cmd run build`。重点看改动的页面、图片和搜索。
2. 把需跟踪的代码与 Markdown 提交并推送到 GitHub 的 `master`。发布图片仍来自本机工作目录。提交前用 `git status` 确认文件范围。
3. 回到仓库根目录，用已登录或已获授权的 Wrangler 发布。保持现有项目名和生产分支。

   ~~~powershell
   wrangler.cmd pages deploy dist --project-name yj-atlas --branch master
   ~~~

4. 上传完成后打开 [yjatlas.com](https://yjatlas.com/)，检查首页、改动的页面与图片。Cloudflare Pages 的 [默认域名](https://yj-atlas.pages.dev/) 和部署记录可用于核对版本。单纯补 README，只需提交文档。

## 线上有哪些服务

| 功能 | 实际运行位置 |
| --- | --- |
| 域名对应的网页、照片、字体及搜索文件 | Cloudflare Pages 项目 `yj-atlas` |
| 联系表单 `/api/contact` | Cloudflare Pages Functions，向配置好的飞书机器人 Webhook 转发留言 |
| AI 问答 `/api/agent` | Cloudflare Pages Functions，读取站内资料索引，直接请求 DeepSeek API |
| 内容管理工具 `admin/` | 在维护者自己的电脑上运行 |

生产密钥在 Cloudflare Pages 项目设置中管理。当前涉及 `DEEPSEEK_API_KEY`、`FEISHU_WEBHOOK` 和 `FEISHU_SECRET`。保持真实密钥和本地配置文件在版本库之外。

当前 Atlas 的网页、图片、表单和 AI 问答按以上方式部署，运行这个网站不需要另外配置 VPS。另购服务器是否承载其他项目，要以该服务器自己的记录和运行状况为准。

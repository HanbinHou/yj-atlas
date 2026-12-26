# 会员账号与场地同步

## 用户使用路径

- [注册](https://yjatlas.com/account/register/?next=/site/) 或 [登录](https://yjatlas.com/account/login/?next=/site/) 后进入我的场地。已有书库账号直接使用原邮箱和密码。当前检查邮箱地址格式，不发送验证邮件，不应把该字段视为已验证的报告收件地址。
- 在「我的场地」编辑名称和场地说明。收藏整篇案例、案例中的图片、图纸或段落后，使用同一账号在另一台设备打开页面即可看到。以账号页的同步状态为准。页面重新打开或回到前台时读取更新。
- 访客和升级前的本机资料由用户选择是否合并。暂不合并时保留本机资料，可从工作台账号弹窗重新导入。跨设备同时改同一项场地文字时，先选择保留版本。取消收藏也会同步。清除本机资料不会清除已同步的云端数据。
- 个人现场照片、聊天内容、待发文字、引用草稿和讨论笔记没有进入云端收藏。更换设备或清除浏览数据之前应自行保留需要的资料。本次不涉及付款、自动回访、账号营销和 DeepSeek 配置。

## 技术交接

`functions/api/workspace.js` 使用与会员书库相同的 `DB`。已有 `users` 和 `sessions` 由 0001 提供。已有 AI 统计表继续使用。0003 仅增加场地、有效参考编号、用户收藏、同步版本及邮箱入口限流。运行时先用不返回数据行的查询检查表结构，缺表时应用幂等建表语句。不会覆盖已有用户、书库或 AI 数据。单独部署时需带上 functions 和 src/data/illustrated-cases.json。

- GET 和 POST 均要求有效会话才能查看或保存数据。POST 还校验当前站点、请求头、账号与版本。保存的账号始终从服务端会话读取。会话失效后停止同步。私有响应不缓存。
- 用户名下一个场地。收藏使用原始编号。整案存案例号，单图和段落另存各自编号。顺序按新增时间从近至远。公开素材由服务端根据案例数据核对，客户端不能提交任意图片地址、上传文件或会话。新增专题必须保留原有编号，避免复用失效编号。
- D1 批量提交时检查上次读取的版本号。版本冲突返回 409 与当前用户的云端快照，浏览器按修改差异合并并重试。网络故障会提示未同步，保留本机待重试数据。已登录时直接切换账号不会把原页的资料写给新账号。
- 同一公网 IPv4 或 IPv6 /64 每小时最多 8 次邮箱注册尝试，每 15 分钟最多 40 次登录尝试，同一网络和邮箱组合每 15 分钟最多 12 次。过期记录在后续请求时清理，生产环境可另配 AUTH_RATE_SECRET。

## 手机登录的启用条件

仅 https://yjatlas.com 在生产开关启用时支持中国大陆手机验证码。未配置环境和 pages.dev 部署地址不提供短信发送。服务使用[阿里云号码认证 PNVS](https://help.aliyun.com/zh/pnvs/use-cases/sms-verify-for-individual-developers)，签名与验证码模板须配套，模板参数为 code 和 min。授权只需 dypns:SendSmsVerifyCode 与 dypns:CheckSmsVerifyCode。如更换签名，需同步修改 PhoneAuth 的收信提示和界面测试。

1. 在 Pages 正式环境为本项目配置 ALIYUN_ACCESS_KEY_ID、ALIYUN_ACCESS_KEY_SECRET、ALIYUN_SMS_SIGN_NAME、ALIYUN_SMS_TEMPLATE_CODE 和随机生成、至少 32 字符的 PHONE_HMAC_SECRET。凭据只放受保护的服务端配置，不写入 Git、静态文件或聊天。不要在日志里记录原始短信请求。
2. PHONE_HMAC_SECRET 用来标识手机号，应另行安全备份。已有绑定后不能直接替换。明确准备发短信后才将 PHONE_LOGIN_ENABLED 设为 1 并重新部署。0004 在首次启用时补建。未启用时不会创建新手机账号。
3. 新用户首次用正确短信验证码登录时创建账号。已有用户先使用邮箱登录，在会员中心选择绑定手机号。绑定不转移既有账号，不自动合并两名用户。仅手机号的内部占位邮箱不能用于密码登录、收件或回访。
4. 每个手机号 60 秒冷却，24 小时最多 5 次请求。每个网络 1 小时最多 10 次，全站 24 小时最多 50 次。未收到短信也可能占用尝试次数。验证码由服务商核验，本库仅保存关联摘要和尾号。
5. 全站额度按滚动窗口共用，登录、注册与绑定均先占额度，再请求发送。按每条 0.06 元估算，50 条约 3 元，费用以[阿里云账单](https://help.aliyun.com/zh/pnvs/product-overview/product-pricing)为准。暂停时仅将正式环境 PHONE_LOGIN_ENABLED 改为 0 并重新部署，检查 /api/auth/phone 的 enabled 为 false。保留密钥和用户表，暂停期间纯手机账号无法重新登录。
6. 入口为 /account/login/?method=phone。已有邮箱账号请点「先用邮箱登录并绑定手机」，登录后直达 /account/#phone-bind。仅在本人主动操作下做真实绑定和换设备验收。私测 03 只验收了短信到达和验证码核验，未创建或绑定用户。不要用真实手机号跑自动测试。

## 本地复测

使用 Node 24。D1 集成测试依赖 Miniflare，跨设备脚本需可解析的 Playwright 和本机 Edge。所有手机号测试只在测试进程替换服务商响应。不要用生产账号或把模拟配置部署到线上。

~~~powershell
node --test scripts/test_atlas_quota.mjs scripts/test_atlas_owner_api.mjs scripts/test_atlas_13_rank.mjs scripts/test_atlas_workspace_sync.mjs
node scripts/check_workspace_d1.mjs
node scripts/check_phone_d1.mjs
node scripts/check_phone_worker.mjs
npm.cmd run build
node scripts/check_phone_ui.cjs
wrangler.cmd d1 execute yj-atlas-members --local --persist-to ../16-Atlas-sync/local-qa --file ./migrations/0001_members.sql
wrangler.cmd pages dev dist --persist-to ../16-Atlas-sync/local-qa --ip 127.0.0.1 --port 17991
~~~

手机号测试需同时通过 D1 逻辑和 Workers 运行时两组检查。后者从 wrangler.toml 读取兼容日期，在本机 workerd 中调用发送和核验代码，拦截所有外部请求，检查正常响应和 307 跳转拒绝。旧版兼容日期不支持 `redirect: 'error'`，会在请求发出前报错。保留 `manual` 并拒绝所有跳转，避免转发签名和手机号。模拟通过后，仍需单独授权真机收码测试。

在另一终端运行 `node scripts/check_cross_device.cjs`。两套独立的浏览器数据分别执行注册和登录，核实场地文字、整案、仅在正文出现的 C006、取消收藏及回读。该脚本固定访问本机。测试记录只允许使用隔离数据库。

发布后确认登录页、注册页、会员中心、案例详情、我的场地和原工作室入口正常。无登录凭证的场地查询应返回 401，短信未开通时状态应为 enabled=false。回退可在 Pages 选择上一个部署版本，保留新增表和用户收藏。

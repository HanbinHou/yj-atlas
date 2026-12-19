// 本地检索。图意来自案例图注、正文和阅读提示，标签描述可对照的空间问题。
// 前两个标签代表主要内容，其余为辅助线索。分数只供排序，0 表示未匹配。
// 简称、看点和空间特征来自各篇正文。图片编号、标题、城市和关键词随正式案例数据更新。
const profiles = {
  A01: [/良友红坊|武汉红坊/g, '看旧厂房广场如何把切割后的混凝土和旧砖重新用起来', '旧厂房 旧料再用 旧园区 建筑保留 广场 铺装 控制投入 办公园区'],
  A02: [/首钢(?:园)?(?:[·.\s-]*六工汇)?|六工汇/g, '沿商业街看旧剧场、泵站和沉淀池如何各自保留使用', '旧厂房 工业遗产 建筑保留 旧园区 商业街区 沿街界面 步行联系 旧址更新'],
  A03: [/金桥(?:万创)?(?:中心)?|万创中心/g, '从车库剖面和大台阶看楼间高差怎样变成午休去处', '办公园区 屋顶花园 高差 车库 旧园区 台阶 停留 步行联系 花园 广场'],
  A04: [/瑞虹天地|月亮湾(?:社区商街)?/g, '看社区商街如何兼顾树下会合、日常通行和周末摆摊', '商业街区 沿街界面 社区商业 市集 树下 停留 入口 步行联系 活动场地'],
  A05: [/蒙西(?:菜场|菜市)?|蒙自西路/g, '从入口坡道到摊位扶手，看有限预算可以先改善哪些买菜动作', '农贸市场 摊位 控制投入 社区商业 沿街界面 入口 坡道 竹构件'],
  A06: [/祥符(?:桥|直街)?|宦塘河/g, '从街巷和三座桥对照游览路线与居民日常过河的路', '历史街区 滨水 步行联系 沿街界面 空中连廊 商业街区 场地记忆'],
  P01: [/泾彩(?:绿地)?(?:口袋公园)?|北洋泾路|栖山路/g, '用街角剖面对照入口高差、园路和低处的雨水花园', '口袋公园 高差 雨水花园 下沉空间 社区公园 入口 步行联系 绿化 停留'],
  P02: [/凯旋南路(?:桥下空间)?|漕溪路站/g, '看桥下狭长场地如何分开球场、围网和等候位置', '桥下空间 运动场地 狭长地块 活动场地 社区公园 停留'],
  P03: [/和丰(?:未来社区)?/g, '看服务中心外的狭长余地如何在日常通行与市集之间切换', '市集 廊架 社区服务 狭长地块 步行联系 活动场地 雨水花园 停留 后期维护'],
  P04: [/杨浦滨江(?:公共空间)?(?:二期)?|杨浦区?|黄浦江/g, '从岸线剖面看居民如何跨过防汛高差，从街道走到江边', '滨水 工业岸线 工业遗产 高差 步行联系 坡道 停留 树下 场地记忆'],
  P05: [/杭钢(?:公园)?|大运河/g, '结合分析图和在建现场记录，看架高廊桥如何串联工业遗存', '工业遗产 工业公园 旧园区 空中连廊 分层步行 步行联系 场地记忆 建筑保留']
};

export function atlasRank({query = '', site = '', seed = '', ids = [], studies = []} = {}) {
  const cards = {
    C: ['看旧园区如何先用既有建筑开放一期，再增补功能', '分期开放 旧园区 建筑保留 对外开放 园区边界 沿街界面 步行联系 旧址更新'],
    C001: ['看二期室外台阶怎样兼作活动场地的边缘', '台阶 活动场地 停留 二期 高差'],
    C002: ['在区块总平上找能独立开放的一段，再看二期铺装', '总平面 分期开放 铺装 旧园区 园区边界 对外开放 地面通行 步行联系 二期 布局'],
    C003: ['看一期开放后，老泳池怎样成为院落的中心', '泳池 院落 旧址更新 分期开放 旧园区 对外开放 建筑保留 停留 场地记忆'],
    C004: ['对照孙科别墅与花园，看老建筑怎样接到室外', '建筑保留 花园 院落 旧园区 旧址更新 绿化 场地记忆'],
    C005: ['看二期空中连廊如何在高处连接两端', '空中连廊 步行联系 分层步行 二期'],
    C006: ['对照地面步道与上方连廊各自的走向', '地面通行 空中连廊 步行联系 分层步行 二期'],
    C007: ['沿二期连廊看上下层步行空间怎样衔接', '分层步行 空中连廊 步行联系 高差 二期'],
    C008: ['看广场怎样为观看历史建筑留出距离', '广场 建筑保留 旧园区 停留 旧址更新 场地记忆'],
    C009: ['从布局模型辨认楼栋之间的空地和通路', '模型 布局 鸟瞰 旧园区 园区边界 步行联系 建筑保留'],
    C010: ['沿街看进入园区的第一段路和入口界面', '入口 沿街界面 旧园区 园区边界 地面通行 步行联系 对外开放 分期开放'],
    C011: ['对照花纹铺装和休憩位置，看坐与走怎样错开', '铺装 停留 地面通行 步行联系'],
    C012: ['看大平台怎样把树荫下的空间留给休息', '树下 停留 遮阴 平台 活动场地 绿化'],
    C013: ['看二期不同高度的绿化怎样沿着步道展开', '绿化 步行联系 地面通行 二期'],
    P: ['看旧铁路窄带如何接回居民的日常步行路线', '社区公园 狭长地块 铁路 步行联系 旧址更新 场地记忆 停留 分层步行 地面通行'],
    P001: ['从鸟瞰找北段入口和曹杨路的交接位置', '入口 鸟瞰 沿街界面 社区公园 步行联系 地面通行 北段'],
    P002: ['沿全线总平找窄带与周边街巷相接的地方', '总平面 狭长地块 铁路 社区公园 地面通行 步行联系 沿街界面 入口 布局'],
    P003: ['从旧照看铁路用地曾怎样容纳农贸市场', '农贸市场 场地记忆 铁路 社区公园 旧址更新 狭长地块'],
    P004: ['看兰溪路天桥怎样把街道两侧的步道接起来', '跨街 空中连廊 步行联系 高差'],
    P005: ['看沙田月台下方怎样利用遮蔽组织活动', '桥下空间 遮阴 活动场地 停留 月台 南段 分层步行'],
    P006: ['看廊桥和南段地下室入口如何联系上下层', '下沉空间 入口 空中连廊 分层步行 高差 南段'],
    P007: ['用横剖面对照局部半地下、地面和高处的关系', '剖面 横剖面 下沉空间 分层步行 高差 狭长地块 分层图解'],
    P008: ['看夜间如何辨认北段曹杨路入口', '夜景 入口 沿街界面 社区公园 北段'],
    P009: ['看北段多功能活动场怎样集中安排社区活动', '活动场地 社区公园 停留 北段'],
    P010: ['看南段沙田月台怎样形成一处聚集点', '月台 停留 活动场地 南段 平台 社区公园'],
    P011: ['看七夕廊桥如何接续南段高处的步行路线', '空中连廊 步行联系 分层步行 南段 七夕廊桥'],
    P012: ['用爆炸轴测图分辨各层步道的走向', '轴测 分层步行 步行联系 高差 布局 分层图解'],
    P013: ['沿纵剖面追踪全线标高变化与上下衔接', '剖面 纵剖面 高差 分层步行 狭长地块 分层图解']
  };
  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().trim();
  const q = normalize(query);
  const origin = normalize(seed).toUpperCase();

  const terms = {
    分期开放: /分期|分步|分段|一期|首期|第一期|先开|先做|先改|先试|逐步|先从哪|分批|先用|2018/,
    二期: /二期|第二期|后续建设|2024/,
    建筑保留: /保留.{0,5}(?:楼|房|建筑|厂|结构)|不(?:想|能|要)?(?:大)?拆|别拆|老建筑|旧建筑|历史建筑|既有建筑|保护建筑|修缮|老房|老楼|旧楼|老宅|历史风貌|文保|孙科|别墅/,
    旧园区: /园区|产业园|工业园|科创园|文创园|厂区|工厂|厂房|旧厂|老厂|酒厂|仓库|仓储|工业遗产|工业建筑|研究所/,
    旧址更新: /旧址|盘活|活化|再利用|城市更新|存量更新|闲置地|旧改|改造前后|前后对比/,
    对外开放: /对外开放|开放给|向公众|打开围墙|封闭|开放街区|打开园区|让人进|独立开放/,
    园区边界: /后勤|围墙|管理边界|通道分开|人车分流|货车|物流|生产区/,
    社区公园: /社区|居民|邻里|街坊|公园|绿地|口袋公园|家门口|街角|日常出行|上下学|通勤|散步|遛弯/,
    狭长地块: /狭长|窄长|很窄|窄带|带状|线性|夹缝|边角地|细长|狭窄|长条|窄条|条形地/,
    铁路: /铁路|铁轨|轨道|支线|火车道/,
    农贸市场: /菜场|菜市|农贸|买菜|2020/,
    场地记忆: /旧照|老照片|历史照片|旧物|原貌|场地记忆|改造前|历史与现状/,
    沿街界面: /临街|沿街|街道|街边|街巷|商铺|店面|底商|商业街|街区|街面|沿路|能逛|逛街/,
    入口: /入口|出入口|进出口|进出|大门|门口|进园|怎么进|从哪进|导视|识别|曹杨路/,
    夜景: /夜间|夜里|晚上|灯光|照明|夜景|亮化/,
    步行联系: /步行|步道|慢行|人行|动线|流线|路网|通道|通路|通行|走路|路线|怎么走|好走|穿行|串联|连通|打通|连起来|贯通|绕行|绕路|断点/,
    地面通行: /地面步|平地|地面走|走地面|地面通|地面路|地面动线|不绕路|平走/,
    空中连廊: /廊桥|天桥|连廊|栈桥|高架|架空(?!层)|空中步道|高线|高处步道|桥梁|[造搭建修]桥|步行桥|人行桥|^桥$/,
    七夕廊桥: /七夕廊桥/,
    跨街: /天桥|跨街|过街|跨路|过马路|跨越道路|兰溪路/,
    桥下空间: /桥下|廊下|架空层|月台下|下方空间|避雨|躲雨|雨天|遮雨|有顶棚/,
    分层步行: /分层|多层|上下层|立体|三层|换层|不同标高|上下衔接/,
    下沉空间: /下沉|地下|下穿/,
    高差: /标高|高差|高低差|坡度|竖向|无障碍|轮椅|上下坡/,
    停留: /停留|停下|坐坐|能坐|坐下|坐一|座椅|坐凳|长椅|休息|歇脚|休憩|等人|留人|留住人|聚集|聚会|聚一聚/,
    活动场地: /室外活动|户外活动|活动场|活动空间|社区活动|多功能|集会|聚会|办活动|小广场|运动场/,
    广场: /广场|开敞空间|公共广场/,
    台阶: /台阶|阶梯|看台|踏步|楼梯/,
    院落: /院落|院子|庭院|内院|围合|天井|小院/,
    泳池: /泳池|游泳|水池|水景|水面/,
    花园: /花园|孙科|别墅|庭园/,
    树下: /树下|大树|树荫|树阴|树池|树旁|树木/,
    遮阴: /遮阳|遮阴|遮荫|乘凉|纳凉|阴凉|怕晒|太晒|不晒|遮蔽|避暑|晒太阳太热/,
    绿化: /绿化|绿植|植被|植物|园林|种植|花境|绿荫|景观设计/,
    平台: /大平台|平台空间|室外平台|休憩平台|露台|^平台$/,
    铺装: /铺装|地砖|地铺|铺地|路面|花纹/,
    月台: /沙田|月台/,
    北段: /北段/,
    南段: /南段/,
    布局: /布局|规划图|空间关系|区块|楼栋关系/,
    总平面: /总平|平面图|平面布置|平面设计|平面与剖面|^平面$/,
    鸟瞰: /鸟瞰|航拍|俯瞰|俯视/,
    模型: /模型|沙盘/,
    剖面: /剖面|剖切|断面|剖视/,
    横剖面: /横剖|横断/,
    纵剖面: /纵剖|纵向剖|纵断/,
    轴测: /轴测|爆炸图|分解图|分层图|图解/,
    旧厂房: /厂房|老厂|旧厂|工厂|厂区|工业建筑|厂子/,
    工业遗产: /工业(?:遗产|遗存|遗址|厂区|公园|岸线)|高炉|钢厂|工业建筑/,
    工业公园: /工业(?:遗产|遗址|遗存)?公园|钢厂|高炉|园区实体模型/,
    旧料再用: /旧材|旧料|旧砖|红砖|混凝土|旧铺地|废料|地坪|材料再利用/,
    办公园区: /办公|写字楼|国有园区|午休|楼间/,
    车库: /车库|顶板/,
    屋顶花园: /屋顶|屋面|车库顶/,
    商业街区: /商业|商场|商街|内街|购物|消费|业态|招商/,
    社区商业: /社区.{0,4}(?:商|市集|菜场|菜市)|邻里商业/,
    历史街区: /老街|古镇|历史街区|传统风貌|文旅|旅游|游客/,
    滨水: /滨水|滨江|水岸|沿江|沿河|江边|河边|岸线|驳岸|河岸|亲水|临水/,
    工业岸线: /工业岸线|防汛|防洪|轮渡|码头/,
    摊位: /摊位|摊主|柜台|鲜肉|水产|卖菜/,
    竹构件: /竹篱|竹构|竹艺|店招/,
    坡道: /坡道|轮椅|推车/,
    口袋公园: /口袋(?:公园|绿地)|小公园|街角|小绿地|三角绿地/,
    雨水花园: /雨水|排水|海绵城市|生境/,
    运动场地: /运动|体育|球场|篮球|打球|健身|乒乓球|围网/,
    市集: /摆摊|市集|集市/,
    廊架: /廊架|竹蜻蜓/,
    社区服务: /邻里|老小区|社区服务|社区中心|未来社区|养老/
  };
  const projects = {
    C: /上生(?:[·.\s-]*新所)?|新所|长宁|延安西路|columbia[ -]*circle|生物制品研究所/g,
    P: /曹[杨阳](?:百禧)?公园|曹[杨阳]百禧|百禧(?:公园)?|普陀|caoyang[ -]*(?:centennial[ -]*)?park|^曹[杨阳]$/g
  };
  const elevated = new Set(['C005','C006','C007','P004','P005','P006','P007','P010','P011','P012','P013']);
  const drawings = new Set(['C002','P002','P007','P012','P013']);
  const names = {C: '上生·新所', P: '曹杨百禧公园'};
  const parent = Object.fromEntries(Object.keys(cards).map(id => [id, id[0]]));
  const areas = {C: '上海长宁', P: '上海普陀'};
  const tracks = {C: '资产盘活', P: '公共空间'};
  const titles = {}, keywords = new Set(), paragraphs = new Set();
  const photos = new Set(Object.keys(cards).filter(id => id.length > 1 && !drawings.has(id) && id !== 'C009'));
  const topics = text => Object.keys(terms).filter(tag => terms[tag].test(text));
  for (const study of studies) {
    const id = study.id || (/^[AP]\d{2}$/.test(study.en) ? study.en : study.hero.id.replace(/\d{3}$/, ''));
    if (!profiles[id] && id !== 'C' && id !== 'P') continue;
    if (profiles[id]) {
      const [alias, why, features] = profiles[id];
      projects[id] = alias;
      cards[id] = [why, features];
    }
    names[id] = study.name;
    parent[id] = id;
    areas[id] = study.facts?.find(([label]) => label === '地点')?.[1] || '';
    tracks[id] = study.track;
    const category = study.facts?.find(([label]) => label === '项目类型与范围')?.[1]?.split('·')[0].trim();
    for (const tag of [...(study.keywords || []), ...(category ? [category] : [])]) {
      if (tag.length < 2 || ['更新','改造'].includes(tag)) continue;
      keywords.add(tag);
      cards[id][1] += ' ' + tag;
    }
    const sections = study.sections || [];
    sections.forEach((part, i) => {
      const sectionId = id + '-S' + (i + 1);
      paragraphs.add(sectionId);
      titles[sectionId] = part.title;
      cards[sectionId] = [part.title, topics(part.title + part.copy).join(' ')];
      parent[sectionId] = id;
    });
    for (const image of [study.hero, ...study.gallery, ...sections.flatMap(part => part.images)]) {
      const key = image.id;
      titles[key] = image.title;
      if (cards[key]) continue;
      const tags = topics(image.title);
      if (/改造前|更新前|原厂区|原有|遗存/.test(image.title)) tags.push('场地记忆');
      if (/廊桥|步行桥|高架/.test(image.title)) elevated.add(key);
      if (image.diagram) drawings.add(key);
      else photos.add(key);
      cards[key] = ['看' + image.title, tags.join(' ')];
      parent[key] = id;
    }
  }
  const all = Object.keys(cards);
  const facets = Object.fromEntries(all.map(id => [id, [...new Set(cards[id][1].split(' ').filter(Boolean))]]));
  const source = facets[origin] && [...new Set([...facets[origin], ...facets[parent[origin]].slice(0, 4)])];
  const rows = [...new Set(ids)].map(id => ({id, score: 0, why: cards[id]?.[0] || '未找到这条资料'}));
  if (!q && !origin) {
    rows.forEach(row => { row.score = 1; });
    return {tags: [], ranked: rows, gap: ''};
  }
  const read = text => {
    const labels = [], groups = [], exact = [], weights = new Map();
    const add = (name, weight = 1) => weights.set(name, Math.max(weight, weights.get(name) || 0));
    for (const [key, pattern] of Object.entries(projects)) {
      const full = normalize(names[key]);
      if (text.includes(full)) text = text.replaceAll(full, () => {
        groups.push(key);
        labels.push(names[key]);
        return ' ';
      });
      text = text.replace(pattern, () => {
        groups.push(key);
        labels.push(names[key]);
        return ' ';
      });
    }
    text = text.replace(/\b([ap]\d{2}(?:-(?:s\d+|\d+))?|[cp](?:\d{3}|-s\d+)?)\b/g, (_, id) => {
      exact.push(id.toUpperCase());
      labels.push(id.toUpperCase());
      return ' ';
    });
    const places = [];
    text = text.replace(/上海|杭州|武汉|宁波|北京|拱墅区?|江岸区?|石景山|虹口区?|浦东新区|徐汇区?|鄞州区?/g, place => {
      places.push(place);
      labels.push(place);
      return ' ';
    });
    const track = /^\s*(资产盘活|公共空间)(?:类|案例)?\s*$/.exec(text)?.[1];
    if (track) {
      labels.push(track);
      text = '';
    }
    const noBridge = /(?:不(?:要|想|做|建|能|考虑|需要|希望|用|打算|愿|再|搞|造|架|修|走|搭|喜欢|看|适合)|避免|别|去掉|排除|取消|放弃|拒绝|没钱)[^，。；,;！？、]{0,7}(?:桥|连廊|架空|高架|空中步道)|只(?:考虑|做|走|想看)地面|无桥/.test(text);
    const noWater = /(?:不要|不想|不做|不建|不考虑|避免|放弃|排除|不喜欢|别做).{0,3}(?:水面|水景|泳池|水池)/.test(text);
    const budget = /预算|投入有限|钱不多|资金有限|经费|省钱|省点钱|造价|低投入|小投入|低成本|成本控制|没钱|少花钱|花多少钱|便宜|微更新|轻改造/.test(text);
    const producing = /还在生产|仍(?:在|有)生产|生产中|继续生产|正常生产|不停产|不能停|边生产|在产|不停工|生产线|生产区/.test(text);
    const commercial = /商业|招商|租金|盈利|回本|业态|商户|开店|商铺|客流|消费/.test(text);
    const access = /无障碍|轮椅|坡度/.test(text);
    const upkeep = /维护|养护|打理|保洁|管理费/.test(text);
    const drawingsOnly = /图纸|技术图|设计图/.test(text) && !/照片|实景|图片与图纸/.test(text);
    const photosOnly = /实景|照片|现场图/.test(text) && !/图纸|模型|总平|剖面|轴测/.test(text);
    const whole = /^(?:上海|城市更新案例|公共空间|建筑案例|案例|上海案例|全部案例|上海城市更新)$/.test(text.trim());
    if (noBridge) {
      labels.push('不建桥');
      add('地面通行', 0.5);
    }
    if (noWater) labels.push('不做水景');
    if (producing) {
      labels.push('保留生产');
      add('园区边界');
      add('分期开放', 0.6);
    }
    if (budget) {
      labels.push('控制投入');
      add('控制投入', 1.2);
      add('分期开放', 0.8);
      add('建筑保留', 0.4);
    }
    if (commercial) {
      labels.push(/社区/.test(text) ? '社区商业' : '商业界面');
      add('沿街界面');
      add('对外开放', 0.5);
    }
    if (upkeep) {
      labels.push('后期维护');
      add('后期维护');
      add('绿化', 0.6);
      add('铺装', 0.6);
      add('泳池', 0.5);
    }
    if (drawingsOnly) labels.push('图纸');
    if (photosOnly) labels.push('实景照片');
    for (const [name, pattern] of Object.entries(terms)) {
      if (noBridge && ['空中连廊','七夕廊桥','跨街','桥下空间'].includes(name)) continue;
      if (noWater && name === '泳池') continue;
      if (!pattern.test(text)) continue;
      if (!(name === '社区公园' && commercial && !/公园/.test(text))) labels.push(name);
      add(name, ['步行联系','停留','旧址更新','高差','布局'].includes(name) ||
        (name === '社区公园' && commercial) ? 0.65 : 1);
    }
    for (const keyword of keywords) {
      if (text.includes(keyword) && !weights.has(keyword)) {
        labels.push(keyword);
        add(keyword, 1.5);
      }
    }
    return {text: text.trim(), places, track, weights, groups, exact, labels, noBridge, noWater, budget, producing, commercial, access, upkeep, drawingsOnly, photosOnly, whole};
  };
  const intent = read(q), context = read(normalize(site));
  const {weights, groups, exact, labels, noBridge, budget, producing, commercial, access, upkeep, drawingsOnly, photosOnly, whole} = intent;
  const relevant = (id, keys) => facets[id].reduce((total, key, i) => total + (keys.get(key) || 0) * (i < 2 ? 10 : 5), 0);
  const similarity = new Map();
  if (source) {
    labels.push(...source.slice(0, 2));
    source.forEach((tag, i) => {
      const n = all.filter(id => facets[id].includes(tag)).length;
      similarity.set(tag, (i < 2 ? 2 : 1) / Math.sqrt(n));
    });
  }
  const similarityOnly = !q || /^(?:找|看|搜|更多|类似|相似|的|图|图片|案例|参考|一下|一找|一看|一搜|按这张|帮我|做法|空间|[，。 ])+$/.test(q);
  const scoped = groups.length || intent.places.length || intent.track;
  const inScope = id => (!groups.length || groups.includes(id)) &&
    (!intent.places.length || intent.places.some(place => areas[id]?.includes(place))) &&
    (!intent.track || tracks[id] === intent.track);
  const requested = new Set(ids);
  // 具体场地类型优先于“社区”“预算”等共性描述，不让无关类型仅凭辅助条件入选。
  const specific = ['农贸市场', '口袋公园', '旧厂房', '工业遗产', '运动场地', '工业岸线', '雨水花园',
    '车库', '屋顶花园', '历史街区', '旧料再用', '摊位', '市集', '滨水'].filter(tag => weights.has(tag));
  const focused = new Set(all.filter(id => !paragraphs.has(id) && specific.some(tag => facets[id].includes(tag))).map(id => parent[id]));
  const match = id => {
    if (!facets[id] || id === origin) return 0;
    const project = parent[id];
    if (exact.length) return exact.some(key => key === id || (!requested.has(key) && parent[key] === id)) ? 100 : 0;
    if (!inScope(project)) return 0;
    if (!groups.length && !producing && focused.size && !focused.has(project)) return 0;
    if (source && similarityOnly && studies.length > 2 && parent[origin] === project) return 0;
    if (noBridge && elevated.has(id)) return 0;
    if (intent.noWater && id === 'C003') return 0;
    if (drawingsOnly && !drawings.has(id)) return 0;
    if (photosOnly && !photos.has(id)) return 0;
    let score = relevant(id, weights);
    // 排除架空方案后，先用总平检查地面断点，局部照片作为补充。
    if (noBridge && id === 'P002') score += 5;
    if (noBridge && id === 'C002') score += 4;
    if (!weights.size) {
      if (source && similarityOnly) score = relevant(id, similarity);
      else if (scoped || whole || drawingsOnly || photosOnly) score = id === project ? 20 : 5;
    }
    const caption = normalize(titles[id]);
    if (caption && intent.text.length >= 2 && !noBridge && !intent.noWater) {
      if (intent.text === caption) score += 40;
      else if (caption.includes(intent.text)) score += 12;
    }
    if (!score) return 0;
    // 场地和相似图只在已命中查询时辅助排序，不能把无关内容带进结果。
    if (source && weights.size) score += Math.min(4, relevant(id, similarity) / 3);
    if (context.groups.includes(project)) score += 1;
    if (context.noBridge && elevated.has(id) && !weights.has('空中连廊')) score *= 0.8;
    else score += Math.min(2, relevant(id, context.weights) / 8);
    return Math.max(1, Math.round(score * 10));
  };
  const scores = Object.fromEntries(all.map(id => [id, match(id)]));
  // 案例也能按所含图片被找到，例如“横剖面”。图号和纯图纸筛选保留精确范围。
  if (!exact.length && !drawingsOnly && !photosOnly) {
    for (const project of Object.keys(names)) {
      if (project === origin) continue;
      const best = Math.max(0, ...all.filter(id => id !== project && parent[id] === project && !paragraphs.has(id)).map(id => scores[id]));
      scores[project] = Math.max(scores[project], Math.round(best * 0.8));
    }
  }
  rows.forEach(row => { row.score = scores[row.id] || 0; });
  rows.sort((a, b) => b.score - a.score);
  if (source && similarityOnly && studies.length > 2) {
    // 只保留较接近的跨项目结果。未入选项仍在原协议中返回，分数为 0。
    const minimum = (rows[0]?.score || 0) * 0.35;
    const selected = new Set();
    for (const row of rows) {
      const project = parent[row.id];
      if (row.score < minimum || (selected.size >= 4 && !selected.has(project))) row.score = 0;
      else selected.add(project);
    }
    rows.sort((a, b) => b.score - a.score);
  }
  let gap = '';
  if (!rows[0]?.score) gap = '暂时没找到匹配的资料。可以试试项目名、城市或具体的空间问题。';
  else if (producing) gap = budget ? '现有资料可对照分期和出入口，缺少在产厂区的改造记录与造价数据。' : '现有案例没有在产改造记录，可先对照开放范围与出入口。';
  else if (budget) gap = '可先对照改造范围与保留做法。具体造价和节省金额仍需核实。';
  else if (commercial) gap = '可对照街道入口与日常步行路线。现有资料没有商铺客流和经营数据。';
  else if (access) gap = '剖面可帮助辨认高差，坡度和无障碍路线还需查阅实测资料。';
  else if (upkeep) gap = '可从图中辨认维护对象，实际养护费用和工时仍需核实。';
  return {tags: [...new Set(labels)].slice(0, 6), ranked: rows, gap};
}

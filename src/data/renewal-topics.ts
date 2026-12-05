export const studio = 'https://yongji.yjatlas.com';

export const renewalTopics = [
  {
    id: 'asset-reuse',
    label: '资产盘活',
    title: '老厂房做非标商业，有哪几条路？',
    description: '手上有旧厂房、仓库或闲置园区？先比较周边客群、场地条件和经营方式，再决定空间要改成什么。',
    caseId: 'yantai',
    caseTitle: '烟台啤酒厂旧址改造',
    stage: '二期概念方案',
    image: '/topics/yantai.webp',
    imageAlt: '烟台啤酒厂旧址二期概念效果图，旧库房的沿街界面',
    credit: '析木城市景观设计 × 咏迹探所建筑工作室',
    caseNote: '方案用步行路线串起入口、中央广场、餐饮组团与精酿体验区。旧库房沿街打开局部空间，保留工业遗存，并给外摆、市集和停留留下位置。这里展示的是设计思路，不是已实现的运营结果。',
    checks: [
      ['先判断谁会常来', '如果周边已有居民或上班人群，可以先研究日常服务；如果主要依赖专程到访，就要想清楚活动内容、交通和非活动日怎么用。'],
      ['先选一块可以开始的场地', '比较哪栋建筑或哪个入口最容易独立使用，哪些结构、消防和使用条件需要先核实，再谈分期开放。'],
      ['保留值得留下的东西', '不必把旧厂房都改成同一种风格。先判断哪些厂房尺度、构件、设备痕迹或院落能继续服务新用途。'],
    ],
    cta: '我有一处闲置场地，想聊聊能做什么',
  },
  {
    id: 'public-space',
    label: '公共空间',
    title: '老城里的广场，怎么重新好用起来？',
    description: '从广场、小公园到滨水节点，先看谁在用、哪里不好走、哪里留不住人，再决定改哪些地方。',
    caseId: 'qianyuan',
    caseTitle: '乾元镇·德清古县衙恢复工程',
    stage: '设计方案',
    image: '/topics/qianyuan.webp',
    imageAlt: '德清古县衙恢复工程方案效果图，屋顶广场、步道和绿化',
    credit: '',
    caseNote: '方案用礼仪轴与文化轴串联院落、展厅、广场和街巷，并通过可步行的屋顶绿地处理高差。这个案例可用来讨论怎样让历史展示和居民的日常活动共享场地，不代表项目已建成。',
    checks: [
      ['先看现有使用', '分开记录通行、等候、休闲、活动等使用情形。白天和晚上、工作日和周末遇到的问题可能不同。'],
      ['先解决一处具体障碍', '找出入口不清、步行中断、缺少遮阴与座椅等问题，判断哪一项改善最能让场地变好用。'],
      ['把日常管理一起想进去', '比较日常使用和临时活动是否互相影响，并把清洁、维护与开放安排纳入更新范围。'],
    ],
    cta: '我有一处待更新的公共空间，想梳理重点',
  },
];

export function studioContact(topic?: { id: string; caseId: string }) {
  const query = topic ? `?from=atlas&topic=${topic.id}&case=${topic.caseId}` : '?from=atlas';
  return `${studio}/contact/${query}#contact-form`;
}

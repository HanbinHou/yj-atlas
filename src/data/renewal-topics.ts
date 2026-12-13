export const studio = 'https://yongji.yjatlas.com';

export const renewalTopics = [
  {
    id: 'asset-reuse',
    label: '资产盘活',
    keywords: ['老厂房','旧厂房','厂区','厂房','仓库','库房','闲置园区','国有园区','闲置资产','非标商业','工业遗产','分期','空置','先改一栋'],
    title: '老厂房做非标商业，有哪几条路？',
    description: '手上有旧厂房、仓库或闲置园区？先比较周边客群、场地条件和经营方式，再决定空间要改成什么。',
    image: '/topics/yantai.webp',
    imageAlt: '烟台啤酒厂旧址二期概念效果图，旧库房的沿街界面',
    credit: '析木城市景观设计 × 咏迹探所建筑工作室',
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
    keywords: ['小公园','口袋公园','社区公园','滨水','滨江','河岸','广场','步道','停留','遮阴','狭长'],
    title: '老城里的广场，怎么重新好用起来？',
    description: '从广场、小公园到滨水节点，先看谁在用、哪里不好走、哪里留不住人，再决定改哪些地方。',
    image: '/topics/qianyuan.webp',
    imageAlt: '德清古县衙恢复工程方案效果图，屋顶广场、步道和绿化',
    credit: '',
    checks: [
      ['先看现有使用', '分开记录通行、等候、休闲、活动等使用情形。白天和晚上、工作日和周末遇到的问题可能不同。'],
      ['先解决一处具体障碍', '找出入口不清、步行中断、缺少遮阴与座椅等问题，判断哪一项改善最能让场地变好用。'],
      ['把日常管理一起想进去', '比较日常使用和临时活动是否互相影响，并把清洁、维护与开放安排纳入更新范围。'],
    ],
    cta: '我有一处待更新的公共空间，想梳理重点',
  },
];

export function studioContact(topic?: { id: string; caseId?: string }) {
  const params = new URLSearchParams({ from: 'atlas' });
  if (topic) params.set('topic', topic.id);
  if (topic?.caseId) params.set('case', topic.caseId);
  return `${studio}/contact/?${params}#message`;
}

export interface VaeNewsItem {
  id: string;
  date: string;
  tag: '新专动态' | '巡演纪实' | '经典里程碑' | '文学与跨界';
  title: string;
  summary: string;
  accentColor: string;
  relatedAlbumId?: string;
  relatedSongId?: string;
}

export const VAE_NEWS: VaeNewsItem[] = [
  {
    id: 'news-anbo-2026',
    date: '2026-06',
    tag: '新专动态',
    title: '第九张个人全创作专辑《安泊猜想》全面上线',
    summary:
      '暌违五年推出全新概念大碟《安泊猜想》（Amber Conjecture），收录《粗糙》《洛阳纸》《前程似锦》《老歌》《心安之地》等 9 首全创作曲目，融合唢呐、古筝、笛箫与摇滚、布鲁斯、电子思辨。',
    accentColor: '#e6a145',
    relatedAlbumId: 'anbocaixiang',
  },
  {
    id: 'news-singles-2025',
    date: '2025-04',
    tag: '新专动态',
    title: '单曲《野路》《揽仙歌》接连发布，探索洒脱旷野之声',
    summary:
      '2025 年春先后发布独立单曲《野路》与《问道》九周年主题曲《揽仙歌》，在轻快洒脱与仙侠雅韵之间切换自如。',
    accentColor: '#69a88c',
  },
  {
    id: 'news-tour-2024',
    date: '2024–2025',
    tag: '巡演纪实',
    title: '《呼吸之野》全国大型体育场巡回演唱会温暖收官',
    summary:
      '走过数十座城市体育场，每场数万人合唱《有何不可》《庐州月》《幻听》《如约而至》，巨型舞台舞美与“格洛米”彩蛋成为无数歌迷难忘的青春现场。',
    accentColor: '#6d9ec4',
    relatedAlbumId: 'huxizhiye',
  },
  {
    id: 'news-hepai-2023',
    date: '2023-01',
    tag: '文学与跨界',
    title: '登上央视春晚演绎《合拍》，献唱《经典咏流传》主题曲《心有所向》',
    summary:
      '《合拍》洋溢温暖都市烟火气；同年携手《诗画中国》《经典咏流传》推出《纸上雪》《心有所向》《早发白帝城》等东方美学佳作。',
    accentColor: '#d97a6c',
  },
  {
    id: 'news-shenyeshudian-2017',
    date: '2017-03-14',
    tag: '经典里程碑',
    title: '白色情人节发布《深夜书店》（feat. 洛天依）',
    summary:
      '打破次元壁的 Jazz-HipHop 浪漫之作，“霍金为你写出时间简史，我愿为你写出一首小诗”成为无数听众心中的深夜悸动，也是本座 3D 书店的同名灵感起点。',
    accentColor: '#f5b855',
    relatedSongId: 'shenyeshudian',
  },
  {
    id: 'news-haishang-2013',
    date: '2013-08',
    tag: '文学与跨界',
    title: '首本希腊摄影随笔集《海上灵光》正式出版',
    summary:
      '赴雅典、圣托里尼、罗德岛拍摄近两百幅光影风物并撰写逾万字散记，留下“但凡能撩拨起人某种情绪的音乐，一定是富有画面感的”经典美学论述。',
    accentColor: '#4c9ba3',
  },
  {
    id: 'news-qianbaidu-2011',
    date: '2011-04',
    tag: '经典里程碑',
    title: '《苏格拉没有底》面世，《千百度》后入选高校《大学语文》教材',
    summary:
      '自 2009《自定义》出道独立包办词曲编混起，许嵩以深厚古典文学修养与冷静人文思辨走出独一无二的原创之路，爱犬“格洛米”也因《有何不可》家喻户晓。',
    accentColor: '#b56068',
    relatedAlbumId: 'sugelameiyoudi',
  },
];

/* All personal content and asset paths are replaceable here. null = intentionally empty. */
window.BEIBEI = {
  project: { name: '贝贝', birthday: '2017-01-17', anniversary: '2027-01-17' },
  features: { music: true, storyLikes: true, petCounter: false, guestbook: false, cloud: false },
  audio: { src: null, volume: 0.35 },
  opening: { bodyLayer: 'assets/cutouts/beibei-opening.webp' },
  /* ID badge page right after the opening: right-hand copy + facts (edit freely). */
  badge: {
    intro: '贝贝，一只黑白边境牧羊犬。这是她在网站里的身份工牌。',
    fields: [
      { label: '姓名 / NAME', value: '贝贝' },
      { label: '品种 / BREED', value: '黑白边境牧羊犬' },
      { label: '身份 / ROLE', value: '家庭成员' },
      { label: '出生 / BORN', value: '2017-01-17' },
      { label: '编号 / NO.', value: '001' }
    ],
    hint: '拖动工牌可摆动 · 点击翻面'
  },
  menu: { photo: null },
  growth: {
    introduction: '[贝贝介绍文字待提供]',
    stages: [
      { id: '01', title: '阶段 01', age: null, photo: 'assets/cutouts/beibei-growth-1.webp' },
      { id: '02', title: '阶段 02', age: null, photo: 'assets/cutouts/beibei-growth-2.webp' },
      { id: '03', title: '阶段 03', age: null, photo: 'assets/cutouts/beibei-growth-3.webp' }
    ]
  },
  stories: [
    { id: '01', date: '[日期]', title: '[故事标题]', body: '[故事正文待提供]', photo: null },
    { id: '02', date: '[日期]', title: '[故事标题]', body: '[故事正文待提供]', photo: null },
    { id: '03', date: '[日期]', title: '[故事标题]', body: '[故事正文待提供]', photo: null }
  ],
  day: [
    { id: '01', time: null, title: '[场景标题]', description: '[场景描述待提供]', lineart: null, photo: null },
    { id: '02', time: null, title: '[场景标题]', description: '[场景描述待提供]', lineart: null, photo: null },
    { id: '03', time: null, title: '[场景标题]', description: '[场景描述待提供]', lineart: null, photo: null },
    { id: '04', time: null, title: '[场景标题]', description: '[场景描述待提供]', lineart: null, photo: null }
  ],
  /* Archive item: { id, year, date, thumbnail, full, alt }. */
  archive: { photos: [] },
  /* Gallery item: { src, alt, title, subtitle }. No photos are selected automatically. */
  ending: { title: '[结尾标题]', letter: '[纪念文字或信件待提供]', photo: null, gallery: [] },
  chapters: [
    { id: 'opening', number: '00', en: 'Opening', zh: '开幕' },
    { id: 'growing', number: '01', en: 'Growing Through Time', zh: '成长' },
    { id: 'stories', number: '02', en: 'The Stories', zh: '小故事' },
    { id: 'day', number: '03', en: 'A Day with Beibei', zh: '贝贝的一天' },
    { id: 'archive', number: '04', en: 'The Archive', zh: '照片档案' },
    { id: 'ten-years', number: '05', en: 'Ten Years', zh: '十周年' }
  ]
};

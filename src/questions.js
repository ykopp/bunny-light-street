import {routeQuestionIds} from './routes.js';

const chapters = [
  {
    title: '雨后的灯会',
    questions: [
      {
        who: '花店店主', text: '三个花苞在哪里？', audio: '01',
        hint: '每点一个花苞，就数一个。', learning: {count: [3]},
        options: [{pic: '🌷 🌷', label: '两朵'}, {pic: '🌷 🌷 🌷', label: '三朵'}],
        answer: 1, confirmation: '三朵花苞！', result: '花儿一朵一朵开啦！'
      },
      {
        who: '🐥 伞摊的小鸭', text: 'A red umbrella, please.', audio: '02',
        hint: '看看这块红色，哪把伞和它一样？',
        learning: {swatch: {color: '#ef7775', word: 'red', label: '红色'}},
        options: [{pic: '☂️', shape: 'umbrella', color: '#ef7775', label: '红伞'}, {pic: '☂️', shape: 'umbrella', color: '#6eace2', label: '蓝伞'}],
        answer: 0, confirmation: 'A red umbrella!', result: '小鸭撑起了红伞！'
      },
      {
        who: '广场的店主', text: '两盏灯，再亮一盏，一共几盏？', audio: '03',
        hint: '先数亮着的两盏，再接着数新亮的那一盏。', learning: {count: [2, 1]},
        options: [{pic: '🏮 🏮', label: '两盏'}, {pic: '🏮 🏮 🏮', label: '三盏'}],
        answer: 1, confirmation: '再添一盏，一共三盏！', result: '灯会亮起来啦！'
      }
    ]
  },
  {
    title: '小鸭请客',
    questions: [
      {
        who: '🐥 小鸭', text: 'A cup, please.', audio: '04',
        hint: '小鸭想喝水。看看哪个能装水，还有个把手。', learning: {},
        options: [{pic: '🥄', label: '勺子'}, {pic: '☕', shape: 'cup', color: '#82b8b1', label: '杯子'}],
        answer: 1, confirmation: 'A cup!', result: '小鸭有杯子啦！'
      },
      {
        who: '野餐的朋友', text: '两只小鸭，每只一个盘子，哪个托盘刚刚好？', audio: '05',
        hint: '点点小鸭，给它们摆盘子。',
        learning: {cue: '🐥　🐥', pairs: {mode: 'serve', items: ['🐥', '🍽️'], amounts: [2, 2]}},
        options: [{pic: '🍽️ 🍽️', label: '两个盘子'}, {pic: '🍽️ 🍽️ 🍽️', label: '三个盘子'}],
        answer: 0, confirmation: '每只一个，刚刚好！', result: '盘子摆好啦！'
      },
      {
        who: '🐥 水果摊的小鸭', text: 'A banana, please.', audio: '06',
        hint: '香蕉是黄色的，弯弯的。', learning: {},
        options: [{pic: '🍎', label: '苹果'}, {pic: '🍌', label: '香蕉'}],
        answer: 1, confirmation: 'A banana. Thank you!', result: '小鸭把香蕉皮戴在头上！'
      }
    ]
  },
  {
    title: '小鸭花车游行',
    questions: [
      {
        who: '🛠️ 修车铺', text: '车轮是圆的，哪一块可以做车轮？', audio: '07',
        hint: '用手指沿着车轮画一圈，找找一样的形状。', learning: {cue: '🛞', trace: 'wheel'},
        options: [{pic: '🟡', label: '圆形'}, {pic: '🟨', label: '方形'}],
        answer: 0, confirmation: '圆轮子，滚起来！', result: '车轮装好啦！'
      },
      {
        who: '彩带摊的店主', text: 'The blue ribbon, please.', audio: '08',
        hint: '看看这块蓝色，哪根彩带和它一样？',
        learning: {swatch: {color: '#5da6df', word: 'blue', label: '蓝色'}},
        options: [{pic: '🎀', shape: 'ribbon', color: '#e77380', label: '红彩带'}, {pic: '🎀', shape: 'ribbon', color: '#5da6df', label: '蓝彩带'}],
        answer: 1, confirmation: 'A blue ribbon!', result: '蓝彩带系好啦！'
      },
      {
        who: '旗子架旁的店主', text: '看看这些旗子。接下来是哪一面？', audio: '09',
        hint: '一起念，圆，三角，圆，三角。接下来呢？', learning: {cue: '●　▲　●　▲　？', pattern: ['circle', 'triangle', 'circle', 'triangle']},
        options: [{pic: '▲', label: '三角旗'}, {pic: '●', label: '圆旗'}],
        answer: 1, confirmation: '圆旗接上啦。', result: '旗子在风里摇呀摇！'
      }
    ]
  },
  {
    title: '会飞的果汁',
    questions: [
      {
        who: '水果车的店主', text: 'An apple, please.', audio: '10',
        hint: '苹果圆圆的，这个苹果还有一根小果柄。', learning: {},
        options: [{pic: '🍎', label: '苹果'}, {pic: '🍌', label: '香蕉'}],
        answer: 0, confirmation: 'An apple!', result: '苹果滚进果篮啦！'
      },
      {
        who: '摆盘桌旁的店主', text: '哪一盘苹果更多？', audio: '11',
        hint: '点点苹果，哪排还有剩下的？',
        learning: {pairs: {mode: 'compare', items: ['🍎', '🍎'], amounts: [2, 4]}},
        options: [{pic: '🍎 🍎', label: '两个苹果'}, {pic: '🍎 🍎 🍎 🍎', label: '四个苹果'}],
        answer: 1, confirmation: '四个比两个多！', result: '苹果摆成一朵花！'
      },
      {
        who: '果汁摊的店主', text: 'The red cup, please.', audio: '12',
        hint: '还记得小鸭的红伞吗？找和它颜色一样的杯子。',
        learning: {swatch: {color: '#ef7775', word: 'red', label: '红色'}},
        options: [{pic: '☕', shape: 'cup', color: '#ef7775', label: '红杯'}, {pic: '☕', shape: 'cup', color: '#6eace2', label: '蓝杯'}],
        answer: 0, confirmation: 'A red cup.', result: '果汁倒好啦，干杯！'
      }
    ]
  }
];

const questionsById = new Map(chapters.flatMap(chapter =>
  chapter.questions.map(question => [Number(question.audio), question])
));

export const trips = chapters.map((chapter, trip) => ({
  title: chapter.title,
  questions: routeQuestionIds[trip].map(id => questionsById.get(id)),
}));

import {trips} from './questions.js';
import {challengeAt} from './challenges.js';
import {puzzleAt} from './puzzles.js';
import {englishBank} from './bank-english.js';
import {handsBank} from './bank-hands.js';
import {worldBank} from './bank-world.js';

// Outing and stop numbers are save positions. Use explicit voice IDs so that
// reordering the banks won't change the next stop or a completed picture.
const itinerary = [
  // 听一听，找一找
  [0,1,'月亮也困啦',     ['play-1',  'en-02',   'hands-05','world-02','en-03']],
  [1,1,'小鸭的点心派对',['04',      'play-7',  'world-05','hands-06','06']],
  [2,1,'花车上的音乐家',   ['07',      'world-07','en-07',   'world-08','hands-03']],
  [3,1,'凉丝丝的果汁',   ['hands-04','en-10',   'world-12','hands-08','12']],
  [0,1,'雨中的新朋友',     ['hands-01','02',      'world-03','09',      'en-01']],
  [1,1,'小兔的野餐篮',   ['world-06','05',      '10',      'hands-02','en-05']],
  [2,1,'小丑过河去演出', ['hands-11','en-09',   'world-09','hands-07','en-08']],
  [3,1,'摇摇晃晃的果汁塔',['en-11',   'world-11','hands-12','en-12',   'world-10']],
  [0,1,'星星躲进云里',   ['01',      'world-01','08',      'hands-09','03']],
  [1,1,'谁在蛋糕旁喵喵叫',['en-06',   'hands-10','world-04','11',      'en-04']],

  // 比一比，跟着做
  [2,2,'花儿的舞会', ['play-11', 'en-14',   'world-21','play-14', 'en-20']],
  [3,2,'果汁车遇上太阳雨',['world-16','play-17', 'en-23',   'hands-20','world-14']],
  [0,2,'雨地里的小脚印', ['hands-13','quest-2', 'world-15','play-4',  'hands-21']],
  [1,2,'小猴身边坐着谁', ['quest-6', 'hands-14','world-17','play-9',  'en-17']],
  [2,2,'花车追上了谁',     ['quest-11','quest-12','world-19','hands-15','en-21']],
  [3,2,'谁锁住了果汁箱', ['quest-16','world-22','hands-16','en-24',   'world-23']],
  [0,2,'点灯咚咚响', ['en-13',   'world-13','en-15',   'hands-17','play-5']],
  [1,2,'小狗偷吃了饼干', ['world-18','hands-18','quest-8', 'hands-22','en-18']],
  [2,2,'冰雕花车不见啦', ['hands-23','en-19',   'world-20','hands-19','play-15']],
  [3,2,'小老虎头顶的水果',['en-16',   'hands-24','en-22',   'play-19', 'world-24']],

  // 猜灯谜，听两步，想办法
  [0,3,'谁在夜里咕咕叫',   ['world-26','en-25',   'hands-27','quest-4', 'world-25']],
  [1,3,'守住小熊的蛋糕', ['en-28',   'quest-7', 'world-28','hands-26','quest-10']],
  [2,3,'星星气球找花车', ['en-31',   'hands-35','quest-13','world-33','quest-15']],
  [3,3,'客人想喝什么',   ['en-29',   'quest-17','world-30','hands-36','en-35']],
  [0,3,'月亮送小猫回家', ['quest-1', 'en-27',   'world-31','hands-25','quest-5']],
  [1,3,'松鼠送栗子',     ['hands-34','world-29','hands-30','quest-9', 'en-30']],
  [2,3,'谁带队来谢幕', ['hands-31','en-32',   'world-32','quest-14','en-33']],
  [3,3,'从果园到果汁摊', ['world-34','hands-32','quest-18','world-35','en-36']],
  [0,3,'慢慢走去看烟花', ['en-26',   'hands-33','quest-3', 'world-27','hands-29']],
  [3,3,'小鸭的果汁派对', ['en-34',   'world-36','hands-28','quest-19','quest-20']],
];

const bank = new Map([...englishBank, ...handsBank, ...worldBank].map(q=>[q.audio,q]));

function questionAt(trip,step,id) {
  const extra = bank.get(id);
  if(extra) return {...extra,mode:'bank'};
  // Legacy stops use their own scene, props and recordings. Never substitute
  // a different task if a route or audio ID changes.
  const easy = trips[trip].questions[step];
  if(easy.audio===id) return {...easy,mode:'easy'};
  const puzzle = puzzleAt(trip,step);
  if(puzzle?.audio===id) return {...puzzle,mode:'play'};
  const challenge = challengeAt(trip,step);
  if(challenge.audio===id) return {...challenge,mode:'challenge'};
  throw new Error('No question '+id+' at street '+trip+', stop '+step);
}

export const journey = itinerary.map(([trip,tier,title,ids])=>({
  trip, tier, title, steps:ids.map((id,step)=>questionAt(trip,step,id)),
}));

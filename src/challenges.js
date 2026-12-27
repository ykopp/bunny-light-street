import {STOPS_PER_OUTING} from './routes.js';
import {trips} from './questions.js';

// Repeated stops have their own instruction, pictures and confirmation in each story.
// Keep their route IDs free for the 3D scene, walking directions and keepsakes.
function amount(unit, symbol, values, answer) {
  return {
    options:values.map(n=>({label:n+unit, n, symbol})),
    answer:[values.indexOf(answer)],
    guide:'math',
  };
}
function props(labels, answer, clue) {
  return {options:labels.map(label=>({label})), answer, clue, guide:'english'};
}
function flags(pattern, answer) {
  return {
    pattern, guide:'flags', answer:[answer],
    options:['○○','○△','△○','△△'].map(pair=>({
      pair,label:[...pair].map(s=>s==='○'?'圆形':'三角形').join('接')
    })),
  };
}
const stations = [
  [
    amount('朵花','🌷',[4,5,6,7],5),
    props(['大红伞','大蓝伞','小蓝伞','小红伞'],[3],['small']),
    props(['红伞','蓝彩带','红彩带','蓝伞'],[2,1],['red','blue']),
    flags('○○△○○△○??',1),
    amount('颗星星','⭐',[3,5,6,7],6),
  ],
  [
    props(['大白杯','大蓝杯','小白杯','小蓝杯'],[0],['big']),
    amount('块饼干','🍪',[3,4,5,6],5),
    props(['3个红苹果','2个绿苹果','3个绿苹果','2个红苹果'],[3],['red']),
    amount('个苹果','🍎',[2,3,4,5],3),
    props(['1个苹果','2个苹果','1根香蕉','2根香蕉'],[1,2],['two','one']),
  ],
  [
    {guide:'math',wheel:3, options:[2,3,4,5].map(holes=>({holes,label:holes+'个孔的轮子'})),answer:[3]},
    props(['短蓝彩带','长蓝彩带','长红彩带','短红彩带'],[1],['long']),
    props(['蓝彩带','红彩带','蓝伞','红伞'],[0,3],['blue','red']),
    amount('片叶子','🍃',[4,5,6,8],6),
    flags('○△○○??○△○',2),
  ],
  [
    props(['红苹果','绿杯子','绿苹果','红杯子'],[2,0],['green','red']),
    amount('个苹果','🍎',[1,2,3,4],2),
    props(['大盘子','小盘子','小杯子','大杯子'],[1,3],['small','big']),
    amount('块饼干','🍪',[2,3,4,6],4),
    props(['大蓝杯','小蓝杯','大红杯','小红杯'],[0,3],['big','small']),
  ],
];

const dialogue = [
  // 雨后的灯会
  ["花店要凑齐八朵花，已经有三朵了。还差几朵？","把空位补满，数一数新放了几朵。","还差五朵。三朵加五朵，正好八朵！"],
  ["Can you find the small red umbrella?","先找小的伞，再听听要什么颜色。","A small red umbrella!"],
  ["Tap the red ribbon, then the blue ribbon.","先听完，再按顺序点两条彩带。","Red, then blue!"],
  ["这排小旗有规律。接下来的两面怎么排？","每三面小旗分成一组，看看每组怎么排。","先是圆形，再是三角形！"],
  ["三盏灯，每盏要两颗星星。一共要几颗星星？","点点每盏灯，给它装上两颗星星。","两颗，四颗，六颗。一共六颗星星！"],
  // 小鸭请客
  ["Which duck has the big white cup?","先看看杯子有多大，再听听颜色。","The big white cup!"],
  ["两只小鸭，每只吃两块饼干。再给小兔一块，一共要几块？","给每只小鸭两块，别忘了小兔的那一块。","四块再加一块，一共五块饼干！"],
  ["Can you find two red apples?","先看看苹果的颜色，再听听有几个。","Two red apples!"],
  ["红盘里有七个苹果，绿盘里有四个。红盘比绿盘多几个？","上下配成一对，看看还有几个没配上。","七个比四个多三个！"],
  ["Tap two apples, then one banana.","先点苹果，再点香蕉。听清楚各有几个。","Two apples and one banana!"],
  // 小鸭花车游行
  ["看看这个轮子。哪个轮子比它多两个小孔？","数数原来的小孔，再往后数两个。","三个再加两个，找五个孔的轮子！"],
  ["Find the long blue ribbon.","有的彩带长，有的短。再听听颜色。","A long blue ribbon!"],
  ["Tap the blue ribbon, then the red umbrella.","先点彩带，再点伞。听清它们的颜色。","A blue ribbon and a red umbrella!"],
  ["给花车上的三朵花，每朵配两片叶子。一共要几片叶子？","点点每朵花，给它配上两片叶子。","三朵花，每朵两片，一共六片叶子！"],
  ["中间藏起了两面小旗。从左往右，应该怎么放？","对照前后两组小旗，找出藏起来的两面。","先是三角形，再是圆形！"],
  // 会飞的果汁
  ["Tap the green apple, then the red apple.","先听清颜色的顺序，两次都要点苹果。","A green apple, then a red apple!"],
  ["一盘有六个苹果，一盘有两个。要从多的那盘拿几个给少的，才能一样多？","点上面的苹果，移到下面。两排一样长就停。","移两个，两盘就都是四个了！"],
  ["Tap the small plate, then the big cup.","先点盘子，再点杯子。注意听大小。","A small plate and a big cup!"],
  ["八块饼干，平均分给两只小鸭。每只小鸭分到几块？","轮流分给两只小鸭，再数数一只分到几块。","每只小鸭四块，合起来正好八块！"],
  ["First, tap the big blue cup. Then, tap the small red cup.","每次都要听大小和颜色。先听完，再选两个杯子。","The big blue cup, then the small red cup!"],
];

export function challengeAt(trip, step) {
  const index = trip * STOPS_PER_OUTING + step;
  const [text, hint, confirmation] = dialogue[index];
  return {...stations[trip][step], text, hint, confirmation, station:index+1, audio:'quest-'+(index+1)};
}

// Keep each spoken request, hint and response together. The first two walks
// start with one familiar object, then the parade adds size and listening order.
const firstWords = {
  2: props(['红伞','蓝伞','红彩带'],[0],['red']),
  3: props(['红彩带','蓝彩带','蓝伞'],[1],['blue']),
  6: props(['盘子','白杯','绿苹果'],[1],['cup']),
  8: props(['香蕉','红苹果','红杯'],[1],['apple']),
  10: props(['红苹果','白杯','香蕉'],[2],['banana']),
};
// One less distractor than in the full challenge. Preserve the order of
// both answers even when an omitted card came before the correct one.
const playCards = {12:[0,1,2],13:[0,1,3],16:[0,1,2],18:[0,1,3],20:[0,2,3]};

export function playEnglishAt(trip, step) {
  const station = trip * STOPS_PER_OUTING + step + 1;
  if (firstWords[station]) {
    const {text,hint,confirmation,audio} = trips[trip].questions[step];
    // At the picnic the request is for a cup, not for a duck holding one.
    return {...firstWords[station], station, pictureStation:0, text, hint, confirmation, audio};
  }
  const indices = playCards[station];
  if (!indices) return null;
  const q = challengeAt(trip,step);
  return {...q, options:indices.map(i=>q.options[i]), answer:q.answer.map(i=>indices.indexOf(i))};
}

// The child's first choice in a two-step request is never graded in isolation.
export function evaluateTurn(question, selections) {
  if(selections.length < question.answer.length) return 'pending';
  return selections.length === question.answer.length &&
    question.answer.every((answer,i) => answer === selections[i]) ? 'correct' : 'retry';
}

export function shuffleChoices(options, random=Math.random) {
  const order = options.map((_,index)=>index);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}

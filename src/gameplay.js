import {getSourceStop, routeQuestionIds} from './routes.js';
import { drawStoryPicture } from './story-pictures.js';

// Walking directions name a place. A precise object, colour or quantity belongs to the question.
const chapters = [
  {
    invitation: '雨停啦！陪小鸭出门，一起去看灯会吧。',
    stops: [
      {destination:'去花店', request:'花店等着开花迎客。', cast:'点花苞，让它们开花', keepsake:'三朵花开了'},
      {destination:'去找小鸭', request:'小鸭想带一把伞出门。', cast:'点小鸭，帮它撑伞', keepsake:'小鸭撑起红伞'},
      {destination:'去灯会广场', request:'大家在广场等灯亮起来。', cast:'点灯笼，让街灯亮起来', keepsake:'灯会亮起来了'},
    ],
  },
  {
    invitation: '小鸭要去野餐，带上两个好朋友吧！',
    finale: '戴上香蕉帽，野餐开始啦！',
    stops: [
      {destination:'去野餐摊', request:'小鸭要给客人倒水。', cast:'点摊位，把杯子递给小鸭', keepsake:'小鸭接到杯子'},
      {destination:'去找野餐伙伴', request:'两位客人来吃点心啦。', cast:'点桌面，帮客人分盘子', keepsake:'两只鸭各有一盘'},
      {destination:'去水果摊', request:'小鸭还想请朋友吃水果。', cast:'点水果摊，把香蕉送给小鸭', keepsake:'香蕉皮变成帽子'},
    ],
  },
  {
    invitation: '小推车要去游行啦！帮它打扮一下吧。',
    finale: '花车载着小鸭去游行啦！',
    stops: [
      {destination:'去修车铺', request:'小推车还差一个零件。', cast:'点车轮，帮小车装上', keepsake:'车轮装好了'},
      {destination:'去装饰摊', request:'车把上想系个蝴蝶结。', cast:'点车把，系上彩带', keepsake:'车把系上蓝彩带'},
      {destination:'去找旗子架', request:'还差一面旗，小车就能出发。', cast:'点旗子，让它迎风摇', keepsake:'车上的小旗飘起来'},
    ],
  },
  {
    invitation: '广场要开水果会啦！一起把果汁送过去吧。',
    finale: '小气球把果汁送到啦！',
    stops: [
      {destination:'去水果车', request:'街坊想把水果带去广场。', cast:'点果篮，把苹果装进去', keepsake:'苹果滚进果篮'},
      {destination:'去摆盘桌', request:'桌上还缺一盘点心。', cast:'点果盘，把苹果摆成花', keepsake:'四个苹果摆成花'},
      {destination:'去果汁摊', request:'大家想举杯一起庆祝。', cast:'点杯子，把果汁倒进去', keepsake:'果汁装进红杯'},
    ],
  },
];

// The same spoken exercise can play a different part in each outing.
const storyBeats = [
  [],
  [
    {},
    {cast:'点桌面，请两只小鸭出发',keepsake:'两只小鸭出发'},
    {cast:'点果篮，给朋友带水果'},
    {cast:'点果盘，一起分苹果'},
    {cast:'点小鸭，变出香蕉帽',keepsake:'香蕉帽跳跳舞'},
  ],
  [
    {cast:'点小车，装好轮子出发'},
    {cast:'点彩带，打个蝴蝶结'},
    {cast:'点小鸭，请它上花车',keepsake:'小鸭上车啦'},
    {cast:'点花苞，送花给小车',keepsake:'车上开了三朵花'},
    {cast:'点小旗，花车出发',keepsake:'花车去游行'},
  ],
  [
    {cast:'点果篮，唤醒小气球',keepsake:'苹果气球醒了'},
    {cast:'点果盘，送气球一朵花',keepsake:'戴上苹果花'},
    {cast:'点摊位，给气球装杯子',keepsake:'杯子装进吊篮'},
    {cast:'点桌面，盘子变翅膀',keepsake:'长出盘子翅膀'},
    {cast:'点杯子，送果汁去广场',keepsake:'举杯飞向广场'},
  ],
];

// Captions describe what happened at this stop. A family can change levels
// on the way home, and a shuffled play puzzle need not have a fixed quantity.
const challengeCaptions = [
  ['凑齐八朵花','小鸭撑起小红伞','先红彩带，再蓝彩带','小旗排好队','灯上六颗星'],
  ['大白杯送到啦','分好五块饼干','两个红苹果','红盘多三个','苹果和香蕉帽'],
  ['五个孔的轮子','系上长蓝彩带','小鸭带伞上车','三朵花，六片叶','挂好小旗去游行'],
  ['先绿苹果，再红苹果','两盘一样多','小盘子和大杯子','每只小鸭四块','大蓝杯和小红杯'],
];
const playCaptions = [
  ['花儿开了'],
  [null,'小鸭分饼干',null,'带上苹果'],
  [null,null,null,'花儿跳舞'],
  [null,'两盘一样多',null,'小鸭吃饱啦'],
];

export function getStreetMission(trip, step, level = 'easy') {
  const source = getSourceStop(trip, step);
  const stop = {...chapters[source.trip].stops[source.step], ...storyBeats[trip][step]};
  if(level === 'challenge') stop.keepsake = challengeCaptions[trip][step];
  if(level === 'play') stop.keepsake = playCaptions[trip][step] ?? stop.keepsake;
  return {...stop, invitation:chapters[trip].invitation, finale:chapters[trip].finale};
}

// The five cards show what the child chose, even when an outing mixed modes.
function drawAnswer(ctx, q, progress) {
  const picked = q.rule==='collect' ? Array(q.answer).fill(q.options[0]) :
    q.answer.map(i=>q.options[i]);
  ctx.clearRect(0,0,288,172);
  ctx.save();
  ctx.translate(144,86);
  const pulse = Math.sin(progress*Math.PI);
  ctx.scale(1+0.12*pulse,1+0.12*pulse);
  ctx.rotate(-0.07*pulse);
  ctx.fillStyle='#eaf1d8';
  ctx.beginPath();
  ctx.ellipse(0,0,125,71,0,0,2*Math.PI);
  ctx.fill();
  ctx.fillStyle='#325e4d';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  function stamp(art,x,y,size,width) {
    ctx.font=size+'px system-ui';
    const fit=Math.min(1,width/ctx.measureText(art).width);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(fit,fit);
    ctx.fillText(art,0,0);
    ctx.restore();
  }
  // A single pear or basket loses its meaning without a larger or fuller neighbour.
  const compare=picked.length===1 && q.options.some(o=>o.size || o.art.includes('\n'));
  const items=compare ? q.options.filter(o=>!picked[0].size || o.art===picked[0].art) : picked;
  const stacked=items.some(o=>o.art.includes('\n'));
  const height=Math.max(...items.map(o=>o.art.split('\n').length));
  // Keep each plate, carriage or string together. Read rows in the same
  // sequence as the taps, even when adjacent groups contain identical toys.
  const rows=!compare && items.length>1 && items.some(o=>[...o.art.replaceAll('\uFE0F','')].length>1);
  const pitch=rows ? 136/items.length : 248/items.length;
  const size=stacked ? 118/height : Math.min(94,pitch*(rows ? .78 : .92));
  items.forEach((item,i)=>{
    const offset=(i-(items.length-1)/2)*pitch;
    const x=rows ? 0 : offset;
    const y=rows ? offset : 0;
    const selected=item===picked[0];
    const lines=item.art.split('\n');
    const glyph=size*({small:.5,medium:.74,big:1}[item.size] ?? 1);
    const beat=Math.sin(Math.PI*Math.min(1,Math.max(0,progress*items.length-i)));
    ctx.save();
    if(rows || (compare && selected)) {
      ctx.beginPath();
      const box=rows ? [-102,y-pitch*.47,204,pitch*.94] : [x-pitch*.46,-65,pitch*.92,130];
      if(ctx.roundRect) ctx.roundRect(...box,20);
      else ctx.rect(...box);
      ctx.fillStyle='#fffdf4';
      ctx.fill();
      ctx.strokeStyle=rows && beat<.1 ? '#cadcb6' : '#38785a';
      ctx.lineWidth=rows ? 2+3*beat : 6;
      ctx.stroke();
    } else if(compare) ctx.globalAlpha=.36;
    const lift=compare || rows ? 0 : 9*beat;
    lines.forEach((line,j)=>{
      const baseline=stacked ? (j-lines.length+(height+1)/2)*size :
        (item.size ? (size-glyph)*.44 : 0);
      stamp(line,x,y+baseline-lift,glyph,rows ? 214 : pitch*.94);
    });
    ctx.restore();
  });
  ctx.restore();
}

export function renderTripStory(container, trip, onReplay, levels = [], questions = []) {
  const stops = routeQuestionIds[trip];
  container.classList.add('trip-story');
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', '小兔帮过的朋友，点图再看一次');
  const cards = stops.map((questionId, step) => {
    const source = getSourceStop(trip, step);
    const level = levels[step] ?? 'easy';
    const stop = getStreetMission(trip,step,level);
    const extra = level==='bank' && questions[step];
    if (extra) stop.keepsake=extra.skill;
    const button = document.createElement('button');
    button.className = 'story-picture';
    button.type = 'button';
    button.dataset.level = level;
    button.dataset.station = String(step);
    button.dataset.question = questions[step]?.audio ?? String(questionId);
    button.dataset.replay = 'idle';
    button.setAttribute('aria-label', '再看一次：' + stop.keepsake);
    const canvas = document.createElement('canvas');
    canvas.width = 288;
    canvas.height = 172;
    canvas.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = stop.keepsake;
    button.append(canvas, label);
    const ctx = canvas.getContext('2d');
    const draw = progress => {
      if (!ctx) return;
      if (extra) drawAnswer(ctx, extra, progress);
      else drawStoryPicture(ctx, source.trip, source.step, progress,trip,step,level);
    };
    draw(1);
    let animation;
    button.onclick = () => {
      cancelAnimationFrame(animation);
      onReplay?.(step);
      if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw(1);
        button.dataset.replay = 'complete';
        return;
      }
      button.dataset.replay = 'playing';
      const start = performance.now();
      draw(0);
      function advance(now) {
        if (!button.isConnected) return;
        const progress = Math.min(1, (now - start) / 1250);
        draw(progress);
        if (progress < 1) animation = requestAnimationFrame(advance);
        else button.dataset.replay = 'complete';
      }
      animation = requestAnimationFrame(advance);
    };
    return button;
  });
  container.replaceChildren(...cards);
}

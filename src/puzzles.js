import {STOPS_PER_OUTING} from './routes.js';
import {shuffleChoices} from './challenges.js';

// Each instruction and its recording work for all variants of the station.
const prompts = {
  1: ['flowers', '哪些花和上面那朵一样？点一点，让它们开花吧！', '看看花瓣的样子，再看看颜色。', '花儿都开了，小鸭来闻一闻！'],
  4: ['flags', '旗子少了两面，接着往下挂吧！', '两面一组，看看下一面是谁。', '小旗排好队，出发喽！'],
  5: ['lanterns', '看看灯笼亮的顺序，再跟着点一遍。', '从第一盏开始，照着上面的小灯点。', '灯笼都亮啦！'],
  7: ['share', '点点小鸭，把饼干分给它们。每只要一样多哦！', '这只一块，那只一块，轮流分。', '两只小鸭一样多，开吃吧！'],
  9: ['dots', '一个点点配一个苹果。哪一盘刚刚好？', '先数点点，再数苹果。', '一个点点，一个苹果，正好！'],
  11: ['wheel', '哪个轮子和上面的一模一样？', '看看小孔有几个，排在哪儿。', '轮子配好啦，咕噜咕噜！'],
  14: ['dance', '看看花儿跳舞，再按顺序点一点。', '照着上面的小花，从头点一遍。', '花儿跳起来啦！'],
  15: ['flags', '花车上的小旗藏起来了两面。把它们补上吧！', '三面一组，看看空位在每组的哪里。', '小旗都找到了，花车出发！'],
  17: ['balance', '点一下，送一个苹果给另一盘。让两盘一样多吧！', '点苹果多的那一盘，看看两排一样长了吗？', '两盘一样多，来榨果汁吧！'],
  19: ['share', '小鸭又饿了！把饼干分完，让它们一样多。', '两只小鸭轮流吃，一次一块。', '分得一样多，两只小鸭都吃饱啦！'],
};

export function puzzleAt(trip, step) {
  const station = trip * STOPS_PER_OUTING + step + 1;
  if (!prompts[station]) return null;
  const [kind, text, hint, confirmation] = prompts[station];
  return {station, kind, text, hint, confirmation, audio:'play-' + station};
}

export function createBoard({kind, station}, random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const shuffle = list => shuffleChoices(list, random).map(i => list[i]);
  const trio = [0, 1, 2];
  switch (kind) {
    case 'flowers': {
      // Each distractor shares just the colour or just the silhouette with the sample.
      const sample = pick([0, 1, 2, 3]);
      const values = [sample, sample, sample ^ 1, sample ^ 2, pick([sample, sample ^ 3])];
      return {kind, sample, choices:shuffle(values), picked:[]};
    }
    case 'flags': {
      const [a,b,c] = shuffle(trio);
      const group = station === 4 ? [a,b] : pick([[a,a,b], [a,b,b], [a,b,c], [a,b,a]]);
      const start = station === 4 ? 4 : pick([3,4]);
      const pattern = [...group, ...group, ...group];
      return {kind, group:group.length, pattern, start, choices:station === 4 ? shuffle([a,b]) : trio, step:0};
    }
    case 'lanterns':
    case 'dance': {
      const [a,b,c] = shuffle(trio);
      return {kind, sequence:kind === 'lanterns' ? [a,b] : [a,b,pick([a,c])], choices:trio, step:0};
    }
    case 'dots': {
      const choices = shuffle([2,3,4,5]).slice(0,3);
      return {kind, choices, sample:pick(choices)};
    }
    case 'wheel': {
      // Two layouts for each number of holes. Counting alone cannot identify the twin.
      const sample = pick([0,1,2,3,4,5]);
      return {kind, sample, choices:shuffle([sample, sample ^ 1, (sample + 2) % 6])};
    }
    case 'share':
      return {kind, total:station === 7 ? 4 : 6, portions:station === 7 ? [0,0] : shuffle([1,0])};
    case 'balance':
      return {kind, portions:shuffle(pick([[4,0],[5,1],[4,2]]))};
    default: throw new Error('Unknown puzzle ' + kind);
  }
}

// A hint points to one possible next move. Several flowers or both ducks can be valid.
export function nextMove(board) {
  const {kind, choices, sample, picked, step, portions} = board;
  switch (kind) {
    case 'flowers': return choices.findIndex((v,i) => v === sample && !picked.includes(i));
    case 'flags': return choices.indexOf(board.pattern[board.start + step]);
    case 'lanterns':
    case 'dance': return choices.indexOf(board.sequence[step]);
    case 'share': return portions[0] <= portions[1] ? 0 : 1;
    case 'balance': return portions[0] > portions[1] ? 0 : 1;
    default: return choices.indexOf(sample);
  }
}

// Correct partial work survives mistakes and replays. Moving an apple is reversible.
export function tapBoard(board, index) {
  const {kind, choices, portions} = board;
  if (board.solved || !Number.isInteger(index) || index < 0 || index >= (choices || portions).length) return 'idle';
  if (kind === 'share') {
    if (portions[index] >= board.total / 2) return 'retry';
    portions[index]++;
    board.solved = portions[0] + portions[1] === board.total;
  } else if (kind === 'balance') {
    if (!portions[index]) return 'idle';
    const closer = index === nextMove(board);
    portions[index]--;
    portions[1-index]++;
    if (!closer) return 'retry';
    board.solved = portions[0] === portions[1];
  } else if (kind === 'flowers') {
    if (board.picked.includes(index)) return 'idle';
    if (choices[index] !== board.sample) return 'retry';
    board.picked.push(index);
    board.solved = nextMove(board) === -1;
  } else {
    if (index !== nextMove(board)) return 'retry';
    if (kind === 'flags') board.solved = ++board.step === 2;
    else if (board.sequence) board.solved = ++board.step === board.sequence.length;
    else board.solved = true;
  }
  return board.solved ? 'solved' : 'progress';
}

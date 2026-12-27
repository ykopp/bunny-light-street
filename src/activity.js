// Answers always use source indices. Only the view knows the shuffled positions.
export function createActivity(q) {
  const {answer,rule} = q;
  const collect = rule === 'collect';
  const unordered = ['all','fixedAll','rememberAll'].includes(rule);
  const picked = [];
  let misses = 0, solved = false;
  const target = () => {
    if (solved) return [];
    if (collect) {
      if (picked.length === answer) return ['check'];
      return picked.length > answer ? [...picked] : q.options.map((_,i)=>i).filter(i=>!picked.includes(i));
    }
    return unordered ? answer.filter(i=>!picked.includes(i)) : [answer[picked.length]];
  };
  function move(index) {
    if (solved) return 'idle';
    if (collect && index==='check') {
      if (picked.length !== answer) {
        misses++;
        return picked.length > answer ? 'less' : 'more';
      }
    } else {
      if (!Number.isInteger(index) || !q.options[index]) return 'idle';
      const previous = picked.indexOf(index);
      if (collect) {
        if (previous < 0) picked.push(index);
        else picked.splice(previous,1);
        return 'progress';
      }
      if (previous >= 0 && rule!=='recipe') return 'idle';
      if (!target().includes(index)) {
        misses++;
        return 'retry';
      }
      picked.push(index);
      if (picked.length < answer.length) return 'progress';
    }
    solved = true;
    return 'solved';
  }
  return {
    move,
    snapshot:()=>({id:q.audio, picked:[...picked], misses, solved}),
    coach:()=>misses < 3 ? undefined : target()[0],
  };
}

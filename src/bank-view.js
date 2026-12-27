import {shuffleChoices} from './challenges.js';
import {createActivity} from './activity.js';

const $ = id => document.getElementById(id);
const sizes = {small:'小',medium:'中',big:'大'};
const segmenter = globalThis.Intl?.Segmenter && new Intl.Segmenter();
function picture(art, size) {
  const element = document.createElement('span');
  element.className='bank-art';
  element.setAttribute('aria-hidden','true');
  const lines=art.split('\n');
  const length = line => [...(segmenter?.segment(line) ?? line)].length;
  element.style.setProperty('--cols', Math.max(...lines.map(length)));
  element.style.setProperty('--rows', lines.length);
  if (size) element.dataset.size=size;
  element.textContent=art;
  return element;
}

export function renderBank(q, narration, active, solve) {
  const tray=$('choices'), cue=$('scene-cue'), feedback=$('feedback');
  const board=createActivity(q);
  const fixed=q.rule?.startsWith('fixed');
  const memory=q.rule?.startsWith('remember');
  const collect=q.rule==='collect';
  const steps=!collect && q.answer.length>1;
  const order=fixed || collect ? q.options.map((_,i)=>i) : shuffleChoices(q.options);
  let timer, stopped=false, hinted=false;
  const live=()=>!stopped && active();
  const hiddenPicture=()=>memory && !hinted && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function reveal() {
    clearTimeout(timer);
    if (!q.cue) return;
    cue.classList.remove('hidden');
    cue.replaceChildren(picture(q.cue));
    if (q.audio==='world-22') cue.firstChild.dataset.detail='';
  }
  function replay() {
    if (!live()) return;
    reveal();
    narration.speak(q.audio,true);
    if (hiddenPicture()) timer=setTimeout(()=>{
      if (live() && hiddenPicture()) cue.replaceChildren(picture('❔'.repeat([...q.cue].length)));
    }, 9000);
    if (collect) narration.guide('basket-guide',500,live);
  }
  function hint() {
    if (!live()) return;
    hinted=true;
    reveal();
    feedback.textContent=q.hint;
    narration.speak('h'+q.audio,true);
    if (q.audio.startsWith('en-')) narration.guide(q.audio,400,live);
  }
  const row=document.createElement('div');
  row.className='bank-row';
  row.style.setProperty('--count', q.options.length);
  if (q.options.length===6 || (q.options.length===4 && q.options.some(o=>o.art.length>4))) {
    row.classList.add('two-rows');
  }
  if (q.audio==='hands-04' || q.audio==='hands-12') row.classList.add('stacked');
  const buttons=q.options.map(({art,label,size},i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='bank-tile';
    button.dataset.index=i;
    button.setAttribute('aria-label',label || ('第'+(i+1)+'个，'+(sizes[size] || '')+art.replaceAll('\n','，下面是')));
    button.append(picture(art,size));
    button.onclick=()=>play(i);
    return button;
  });
  row.append(...order.map(i=>buttons[i]));
  tray.replaceChildren(row);
  const rail=document.createElement('div');
  rail.className='bank-rail';
  const track=document.createElement('div');
  track.className='bank-track';
  track.setAttribute('aria-live','polite');
  rail.append(track);
  const check=document.createElement('button');
  if (collect) {
    check.className='bank-check';
    check.type='button';
    check.textContent='✓ 送出';
    check.onclick=()=>play('check');
    rail.append(check);
  }
  if (steps || collect) tray.append(rail);
  function draw() {
    const {picked}=board.snapshot();
    const coach=board.coach();
    buttons.forEach((b,i)=>{
      b.classList.toggle('coach',coach===i);
      if (steps || collect) b.setAttribute('aria-pressed',String(picked.includes(i)));
    });
    if (collect) {
      track.textContent='🧺 '+q.options[0].art.repeat(picked.length)+'  '+picked.length;
      check.classList.toggle('coach',coach==='check');
    } else if (steps) {
      track.replaceChildren(...q.answer.map((_,i)=>{
        const slot=document.createElement('span');
        const selected=q.options[picked[i]];
        if (selected) slot.append(picture(selected.art,selected.size));
        else slot.textContent='·';
        slot.className=selected?'filled':'';
        return slot;
      }));
    }
  }
  function play(i) {
    if (!live()) return;
    const result=board.move(i);
    if (result==='idle') return;
    draw();
    if (result==='solved') {
      stop();
      solve();
    } else if (result==='retry') {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        buttons[i].animate([{transform:'rotate(-4deg)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:320});
      }
      hint();
    }
    else if (result==='less' || result==='more') {
      feedback.textContent=(result==='less'?'多了，点一下放回去。':'还差一点，再拿一个。')+q.hint;
      narration.speak('basket-'+result,true);
      narration.guide('h'+q.audio,250,live);
    } else if (collect) {
      feedback.textContent='';
      const count=board.snapshot().picked.length;
      if (count) narration.speak('count-'+count,true);
      else narration.stop();
      narration.guide('basket-guide',2600,live);
    }
  }
  function stop() {
    stopped=true;
    clearTimeout(timer);
    narration.cancelGuide();
  }
  $('replay').onclick=replay;
  $('hint').onclick=hint;
  draw();
  replay();
  return {stop,snapshot:board.snapshot};
}

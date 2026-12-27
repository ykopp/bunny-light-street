import {evaluateTurn, shuffleChoices} from './challenges.js';
import {challengePicture, flagShape, makeWheel} from './challenge-art.js';
import {showMathGuide} from './math-guide.js';
import './challenge.css';

const byId = id=>document.getElementById(id);
function element(tag, cls, text) {
  const item=document.createElement(tag);
  item.className=cls;
  if(text)item.textContent=text;
  return item;
}

function flagStrip(pattern) {
  const row=element('div','flag-strip');
  row.setAttribute('role','img');
  const name = {'○':'圆形','△':'三角形','?':'空位'};
  row.setAttribute('aria-label',[...pattern].map(c=>name[c]).join('，'));
  for(let i=0;i<pattern.length;i+=3) {
    const group=element('span','flag-block');
    group.append(...[...pattern.slice(i,i+3)].map(flagShape));
    row.append(group);
  }
  return row;
}

// One attribute at a time, without identifying which of the four cards to tap.
function clueCard(word) {
  const clue=element('span','word-clue',word);
  clue.dataset.word=word;
  const silhouette={cup:'白杯',apple:'红苹果',banana:'香蕉'}[word];
  if(silhouette)clue.prepend(challengePicture({label:silhouette}));
  return clue;
}

export function renderChallenge(q, narration, isActive, onSolved) {
  const panel=byId('question'), cue=byId('scene-cue'), feedback=byId('feedback');
  panel.dataset.hinted='false';
  const sequence=q.answer.length===2;
  const playEnglish=panel.dataset.play==='english';
  const picture=index=>challengePicture(q.options[index],q.pictureStation ?? q.station);
  const selected=[];
  const choices=[];
  let mistakes=0;
  const play=id=>narration.speak(id,true);
  const replay=()=>play(q.audio);
  function showSequence() {
    const first=element('span','sequence-slot');
    const last=element('span','sequence-slot','2');
    const row=element('div','listen-order');
    if(selected.length){
      first.append(picture(selected[0]));
      first.classList.add('filled');
    } else first.textContent='1';
    // Let a child see the two attributes side by side. Once the first picture
    // is in place the second cue stays in the same spot.
    if(playEnglish && panel.dataset.hinted==='true') {
      if(!selected.length) first.replaceChildren(clueCard(q.clue[0]));
      last.replaceChildren(clueCard(q.clue[1]));
    }
    row.append(first,element('span','next-mark','➜'),last);
    const undo=element('button','undo-step','↶');
    undo.setAttribute('aria-label','撤回上一步');
    undo.disabled=!selected.length;
    undo.onclick=()=>{selected.length=0;refresh();};
    row.append(undo);
    cue.replaceChildren(row);
  }
  function refresh() {
    const hinting=panel.dataset.hinted==='true';
    for(const [index,button] of choices.entries()) {
      if(sequence)button.setAttribute('aria-pressed',String(selected.includes(index)));
      button.classList.toggle('coach',mistakes>=3 && q.answer[selected.length]===index);
    }
    if(sequence)showSequence();
    if(hinting && q.clue && !(playEnglish && sequence)) {
      const clue=clueCard(q.clue[selected.length]);
      if(sequence)cue.firstChild.append(clue);
      else cue.replaceChildren(clue);
    }
  }
  function hint() {
    if(!isActive())return;
    panel.dataset.hinted='true';
    feedback.textContent=q.hint;
    cue.classList.remove('hidden');
    refresh();
    play('h'+q.audio);
    // Let the child listen for the new clue in the original English sentence.
    // A replay, correct answer or trip home will cancel the queued line.
    if(q.guide==='english')narration.guide(q.audio,400,isActive);
  }

  function choose(index) {
    if(!isActive())return;
    // All two-part requests refer to two different objects. Tapping the same
    // object again lets small fingers undo the selection, even on a double tap.
    if(selected[0]===index) {
      selected.length=0;
      refresh();
      return;
    }
    // In guided practice keep the correct prefix. Otherwise selecting the
    // second card first could put the gold outline on an undo action.
    if(sequence && mistakes>=3 && index!==q.answer[selected.length]) {
      replay();
      return;
    }
    selected.push(index);
    switch(evaluateTurn(q,selected)){
      case 'pending': refresh(); return;
      case 'correct': onSolved(); return;
      case 'retry':
        selected.length=0;
        mistakes++;
        if(mistakes>=2 || panel.dataset.hinted==='true')hint();
        else {
          refresh();
          feedback.textContent='再听一次，慢慢选。';
          replay();
        }
    }
  }
  if(sequence || q.pattern || q.guide==='math')cue.classList.remove('hidden');
  if(q.guide==='math')showMathGuide(cue,q.station,n=>play('count-'+n));
  if(q.pattern)cue.replaceChildren(flagStrip(q.pattern));
  if(q.wheel){
    const example=makeWheel(q.wheel);
    example.setAttribute('aria-hidden','false');
    example.setAttribute('role','img');
    example.setAttribute('aria-label',q.wheel+'个孔的轮子样品');
    cue.prepend(example);
  }
  const order=shuffleChoices(q.options);
  byId('choices').replaceChildren(...order.map(index=>{
    const item=q.options[index];
    const button=element('button','choice');
    choices[index]=button;
    button.setAttribute('aria-label',item.label);
    button.append(picture(index));
    button.onclick=()=>choose(index);
    return button;
  }));
  refresh();
  byId('hint').onclick=hint;
  byId('replay').onclick=replay;
  replay();
}

import {createBoard, nextMove, tapBoard} from './puzzles.js';
import {apple, cookie, picture, toyName} from './puzzle-art.js';
import './puzzles.css';

const $ = id => document.getElementById(id);
const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
const row = (item, count) => repeat(count, () => item);
const empty = '<i class="empty-place"></i>';

// All drawings and labels in this module come from the local toy catalogue.
export function renderPuzzle(q, narration, active, onSolved, preview = () => {}) {
  const panel=$('question'), cue=$('scene-cue'), tray=$('choices'), feedback=$('feedback');
  const board = createBoard(q);
  const {kind, sample, sequence, choices, portions} = board;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mistakes=0, hinted=false, counted=0, beat=-1, timer;
  const buttons = (choices || portions).map((_,i) => {
    const button = document.createElement('button');
    button.className='play-tile';
    button.type='button';
    button.onclick=()=>choose(i);
    return button;
  });
  panel.dataset.hinted='false';
  tray.replaceChildren(...buttons);
  cue.classList.toggle('hidden',kind==='balance');
  const stop = () => { clearTimeout(timer); timer=undefined; beat=-1; };
  function paintCue() {
    let label, content;
    if (kind === 'balance') return;
    if (kind === 'flowers' || kind === 'wheel') {
      label='样品，'+toyName(kind,sample);
      content=picture(kind,sample);
      if (kind === 'flowers') {
        const need=choices.filter(v=>v===sample).length;
        content += '<span class="bloom-count">'+repeat(need,i=>i<board.picked.length ? picture(kind,sample) : empty)+'</span>';
        label+='，已开花 '+board.picked.length+' / '+need;
      }
    } else if (kind === 'dots') {
      content=repeat(sample,i=>'<i class="apple-dot'+(i<counted?' marked':'')+'"></i>');
      label=sample+'个点，点一下数一个';
    } else if (kind === 'share') {
      const remaining=board.total-portions[0]-portions[1];
      content=row(cookie,remaining) + row(empty,board.total-remaining);
      label='还有'+remaining+'块饼干';
    } else if (kind === 'flags') {
      const {pattern,start,group,step}=board;
      const flags=pattern.map((v,i)=>i>=start+step && i<start+2 ? null : v);
      label=flags.map(v=>v===null?'空位':toyName(kind,v)).join('，');
      content=repeat(3,g=>'<span class="string-group">'+repeat(group,i=>{
        const pos=g*group+i;
        const focus=!board.solved && pos===start+step;
        return '<span class="flag-place'+(focus?' now':'')+'">'+
          (flags[pos]===null?'?':picture(kind,flags[pos]))+'</span>';
      })+'</span>');
    } else {
      const visible=sequence.map((v,i)=>hinted || reduced || i<board.step || (beat>=i) ? v : null);
      label=visible.map(v=>v===null?'空位':toyName(kind,v)).join('，');
      content=visible.map((v,i)=>'<span class="echo-place'+(i<board.step?' filled':i===beat?' now':'')+'">'+
        (v===null?'?':picture(kind,v))+'</span>').join('<span class="echo-arrow">➜</span>');
    }
    const sampleBar=document.createElement(kind==='dots'?'button':'div');
    if (kind==='dots') {
      sampleBar.type='button';
      sampleBar.onclick=()=>{
        if (!active() || board.solved) return;
        counted=counted%sample+1;
        sampleBar.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('marked',i<counted));
        narration.speak('count-'+counted,true);
      };
    } else sampleBar.setAttribute('role','img');
    sampleBar.className='play-sample';
    sampleBar.setAttribute('aria-label', label);
    sampleBar.innerHTML=content;
    cue.replaceChildren(sampleBar);
  }

  function paint() {
    if (kind==='flags') preview(board);
    if (sequence) preview({lit:sequence[beat] ?? sequence[board.step-1]});
    paintCue();
    buttons.forEach((button,i)=>{
      let label, art;
      button.classList.toggle('coach', !board.solved && mistakes>=3 && nextMove(board)===i);
      button.classList.toggle('glow', Boolean(sequence) && sequence[beat]===i);
      if (kind==='share') {
        label=toyName(kind,i)+'，有'+portions[i]+'块饼干';
        art=picture(kind,i)+'<span class="servings">'+row(cookie,portions[i])+row(empty,board.total/2-portions[i])+'</span>';
      } else if (kind==='balance') {
        label=(i?'下盘':'上盘')+'，'+portions[i]+'个苹果，移一个到另一盘';
        art='<span class="apple-row">'+row(apple,portions[i])+'</span><b>'+(i?'↑':'↓')+'</b>';
        button.disabled=!portions[i];
      } else if (kind==='dots') {
        label=choices[i]+'个苹果';
        art='<span class="apple-plate">'+row(apple,choices[i])+'</span>';
      } else {
        label=toyName(kind,choices[i]);
        art=picture(kind,choices[i]);
        if (kind==='flowers') {
          label='第'+(i+1)+'朵，'+label;
          button.setAttribute('aria-pressed',String(board.picked.includes(i)));
        }
      }
      button.setAttribute('aria-label',label);
      if (button.dataset.label!==label) {
        button.dataset.label=label;
        button.innerHTML=art;
      }
    });
  }

  function replay() {
    if (!active() || board.solved) return;
    stop();
    narration.speak(q.audio,true);
    if (!sequence || reduced) return;
    // A tap can interrupt the demonstration. The child never has to beat a clock.
    function showBeat(i) {
      if (!active()) return;
      beat=i<sequence.length ? i : -1;
      paint();
      timer=beat>=0 ? setTimeout(()=>showBeat(i+1),i===sequence.length-1?2300:1050) : undefined;
    }
    paint();
    timer=setTimeout(()=>showBeat(0),1450);
  }
  function hint() {
    if (!active() || board.solved) return;
    stop();
    hinted=true;
    panel.dataset.hinted='true';
    feedback.textContent=q.hint;
    paint();
    narration.speak('h'+q.audio,true);
  }
  // Animate the actual piece from its previous spot. No duplicate tokens or delayed changes to the count.
  function movePiece(index, origin) {
    const target=kind==='share' ? buttons[index].querySelector('.servings .toy:last-of-type') :
      kind==='balance' ? buttons[1-index].querySelector('.apple-row .toy:last-child') :
      kind==='flags' ? cue.querySelectorAll('.flag-place')[board.start+board.step-1].firstChild :
      cue.querySelector('.bloom-count .toy:last-of-type');
    const dest=target.getBoundingClientRect();
    const dx=origin.x-dest.x+(origin.width-dest.width)/2;
    const dy=origin.y-dest.y+(origin.height-dest.height)/2;
    target.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale(1.1)'},
      {transform:'translate('+(dx/2+16)+'px,'+(dy/2-20)+'px) rotate(15deg)'},
      {transform:'none'},
    ],{duration:420,easing:'ease-out'});
  }
  function choose(index) {
    if (!active() || board.solved) return;
    // A child copying the first light immediately still needs to see the rest.
    if (sequence && timer && beat<sequence.length-1) hinted=true;
    stop();
    const result=tapBoard(board,index);
    if (result==='idle') return;
    const button=buttons[index];
    const from=kind==='share' ? cue.querySelector('.toy:last-of-type') :
      kind==='balance' ? button.querySelector('.apple-row .toy:last-child') :
      kind==='flags' || kind==='flowers' ? button.querySelector('.toy') : null;
    const origin=!reduced && from?.getBoundingClientRect();
    if (!reduced) {
      const frames=result==='retry' ? ['translateX(-4px)','translateX(4px)','none'] :
        ['scale(.94)','translateY(-6px) scale(1.04)','none'];
      button.animate(frames.map(transform=>({transform})),{duration:330,easing:'ease-out'});
    }
    if (result==='retry') {
      mistakes++;
      if (mistakes>=2 || sequence || kind==='balance' || kind==='share' || hinted) hint();
      else {
        feedback.textContent='再看一眼，慢慢找。';
        replay();
        paint();
      }
      return;
    }
    paint();
    if (origin) movePiece(index,origin);
    if (board.solved) {
      panel.dataset.solved='true';
      feedback.textContent='✓  '+q.confirmation;
      button.classList.add('matched');
      // Give the last piece time to land. Going home cancels this hand-off.
      timer=setTimeout(()=>{if (active()) onSolved(board);},720);
    } else if (kind==='flowers' || kind==='share') {
      narration.speak('count-'+(kind==='share'?portions[index]:board.picked.length),true);
    } else if (kind==='flags' && choices[index]<2) {
      narration.speak(choices[index]===0?'shape-circle':'shape-triangle',true);
    }
  }

  $('hint').onclick=hint;
  $('replay').onclick=replay;
  paint();
  replay();
  return {
    stop,
    snapshot:()=>({
      kind, sample:cue.firstChild?.getAttribute('aria-label'), hinted,
      selected:board.picked, step:board.step, portions, solved:Boolean(board.solved),
      lit:beat>=0 ? toyName(kind,sequence[beat]) : undefined,
    }),
  };
}

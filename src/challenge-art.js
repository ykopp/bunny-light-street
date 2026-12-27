// Original, same-scale picture cards. Only the properties in the spoken task vary.
const paint = {红:'#e85452',蓝:'#4285d6',白:'#fffdf6',绿:'#54ad70'};
function picture(inner, box='0 0 128 80') {
  const frame = document.createElement('span');
  frame.className='quest-picture';
  frame.setAttribute('aria-hidden','true');
  // The drawings and palette below are local, static artwork.
  frame.innerHTML='<svg viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>';
  return frame;
}

function mug(x,y,size,fill) {
  return `<g transform="translate(${x} ${y}) scale(${size})" stroke="#486965" stroke-width="2.1" stroke-linejoin="round">
    <path fill="${fill}" fill-rule="evenodd" d="M16 -18 C52 -29 50 12 18 9 Z M22 -11 C37 -17 37 3 22 2Z"/>
    <path fill="${fill}" d="M-27 -24H24V7 Q24 21 9 21 H-13 Q-27 21 -27 7Z"/>
    <path fill="#274136" stroke="none" opacity=".13" d="M13 -21H23V7Q23 20 10 20H-10 Q12 18 12 6Z"/>
    <path stroke="#fff" stroke-width="5" opacity=".6" stroke-linecap="round" d="M-18 -12V1"/>
    <ellipse cx="-1.5" cy="-24" rx="25.5" ry="5" fill="#f2d4ab"/></g>`;
}
function duckWithCup(fill,scale) {
  return `<g stroke="#bd793a" stroke-width="1.7">
    <path d="M55 37C42 33 38 5 57 5Q62 5 65 8Q74 0 78 10A17 17 0 0 1 76 37Q97 46 85 66Q73 79 48 73Q25 65 44 43Z" fill="#ffd869"/>
    <ellipse cx="65" cy="28" rx="10" ry="4.6" fill="#ed973c"/>
    <g fill="#523831" stroke="none"><circle cx="56" cy="20" r="2.5"/><circle cx="74" cy="20" r="2.5"/></g>
    ${mug(64,56,scale,fill)}
    <path d="M41 48C14 75 68 63 41 48ZM88 48C117 73 59 64 88 48Z" fill="#ffe486"/></g>`;
}
function umbrella(fill,scale) {
  return `<g transform="translate(64 39) scale(${scale})" stroke-linejoin="round">
    <path d="M0 -30V22C0 36 17 36 17 22" fill="none" stroke="#71503f" stroke-width="5" stroke-linecap="round"/>
    <path d="M-43 1C-42 -43 42 -43 43 1Q30 -9 15 1Q0 -8 -15 1Q-29 -9 -43 1Z" fill="${fill}" stroke="#664b43" stroke-width="2"/>
    <path d="M0 -32Q-16 -22 -15 0 Q-29 -9 -42 0Q-39 -28 0 -32" fill="#fff" opacity=".22"/>
    <path d="M0 -32Q15 -25 15 0Q29 -9 42 0Q39 -28 0 -32" fill="#352c32" opacity=".12"/>
    </g>`;
}
function ribbon(fill,length) {
  if(length) {
    const w=length==='长'?110:53;
    return `<g transform="translate(${64-w/2} 23)"><path d="M0 0H${w}l-11 17l11 17H0l10 -17Z" fill="${fill}" stroke="#644f47" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 6h${w-20} M10 28h${w-20}" stroke="white" stroke-width="2" opacity=".65" stroke-dasharray="4 4"/></g>`;
  }
  return `<g fill="${fill}" stroke="#604b44" stroke-width="2" stroke-linejoin="round">
    <path d="M62 30L34 64l14 -1l4 10l12 -32l13 32l5 -10l13 1l-29 -34Z"/>
    <path d="M64 29Q23 -13 23 26Q18 62 64 36Q111 62 105 26Q104 -13 64 29Z"/>
    <path d="M42 28l23 6l18 -6" fill="none" opacity=".35"/>
    <rect x="54" y="22" width="20" height="23" rx="7"/></g>`;
}
function fruit(label,fill) {
  const count = parseInt(label,10) || 1;
  const size = [0,1,.86,.63][count];
  const body = label.includes('香蕉') ?
    '<path fill="#ffcf38" stroke="#986128" stroke-width="2.5" d="M-17 -22l7 -3Q-9 7 26 14Q28 26 2 22Q-24 17 -17 -22Z"/><path d="M-17 -22l-2 -7" stroke="#876237" stroke-width="6"/>' :
    `<path d="M0 -11L-3 -29" stroke="#755137" stroke-width="4.5" stroke-linecap="round"/><path fill="#52904e" d="M0 -21Q2 -35 20 -32Q17 -16 0 -21Z"/><path d="M0 -14C-30 -30 -30 12 -15 24Q-9 29 0 25Q10 29 16 23C30 7 27 -31 0 -14Z" fill="${fill}" stroke="#80533e" stroke-width="1.9"/><ellipse cx="-12" cy="-5" rx="4" ry="7" fill="#fff" opacity=".63" transform="rotate(14)"/>`;
  return Array.from({length:count},(_,i)=>
    `<g transform="translate(${64+(i-(count-1)/2)*56*size} 43) scale(${size})">${body}</g>`).join('');
}

export function makeWheel(n) {
  let holes='';
  for(let i=0;i<n;i++) {
    const a=2*Math.PI*i/n-Math.PI/2;
    holes+=`<circle cx="${64+18*Math.cos(a)}" cy="${40+18*Math.sin(a)}" r="6" fill="#294e4a"/>`;
  }
  return picture('<circle cx="64" cy="40" r="36" fill="#365956"/><circle cx="64" cy="40" r="28" fill="#f7c069" stroke="#fff1c0" stroke-width="3"/>'+holes);
}
export function flagShape(shape) {
  const tile=document.createElement('i');
  tile.className=shape==='○'?'round-flag':shape==='△'?'three-flag':'missing-flag';
  if(shape==='?')tile.textContent='?';
  return tile;
}

export function challengePicture(option,station) {
  const {label,n,symbol,pair,holes}=option;
  if(holes)return makeWheel(holes);
  const frame = document.createElement('span');
  frame.setAttribute('aria-hidden','true');
  if(n){
    frame.className='number-choice';
    const number=document.createElement('b');
    number.textContent=n;
    const objects=document.createElement('span');
    objects.className='small-set';
    for(let i=0;i<n;i++){
      const item=document.createElement('i');
      if(symbol==='🍃')item.className='single-leaf';
      else item.textContent=symbol;
      objects.append(item);
    }
    frame.append(number,objects);
    return frame;
  }
  if(pair){
    frame.className='flag-pair';
    frame.append(...[...pair].map(flagShape));
    return frame;
  }
  const fill=paint[label.match(/[红蓝白绿]/)?.[0]] || paint.红;
  const size=label.startsWith('小')?.57:1;
  if(station===6)return picture(duckWithCup(fill,size*.68));
  if(label.includes('伞'))return picture(umbrella(fill,size));
  if(label.includes('彩带'))return picture(ribbon(fill,label.match(/[长短]/)?.[0]));
  if(label.includes('杯'))return picture(mug(60,44,1.22*size,station===18?'#99cbbb':fill));
  if(label.includes('盘'))return picture(`<g transform="translate(64 40) scale(${size})"><ellipse rx="54" ry="29" fill="#cce5db" stroke="#447769" stroke-width="2.5"/><ellipse rx="41" ry="19" fill="#fffdf6" stroke="#8cb3a8" stroke-width="2"/></g>`);
  return picture(fruit(label,fill));
}

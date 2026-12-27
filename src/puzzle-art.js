// Small wooden toys, drawn at the same scale in the sample and each choice.
const colours = ['#e96465', '#479cce', '#eaae32'];
const shapePaths = [
  '<path d="M0 14C-29 -4 -9 -21 0 -9C9 -21 29 -4 0 14Z"/>',
  '<path d="M0 -16L5 -6L16 -5L8 3L10 15L0 9L-10 15L-8 3L-16 -5L-5 -6Z"/>',
  '<path d="M-5 -5C-10 -20 10 -20 5 -5C20 -10 20 10 5 5C10 20 -10 20 -5 5C-20 10 -20 -10 -5 -5Z"/>',
];
const copies = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
const disk = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
function toy(body) {
  return `<svg class="toy" viewBox="0 0 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"
    stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

function flower(index, dancing) {
  const petals = (dancing ? [6,8,5][index] : index & 1 ? 8 : 5);
  const fill = dancing ? colours[index] : ['#f27d92','#ffbb38'][index >> 1];
  return toy(`<path d="M50 88V43" stroke="#48846b" stroke-width="7"/>
    <path d="M50 88Q27 89 22 67Q44 65 50 88M50 84Q50 64 77 64Q74 85 50 84" fill="#70b779" stroke="#428361" stroke-width="2.7"/>
    <g class="petals" fill="${fill}" stroke="${index >= 2 ? '#c18034' : '#ab5355'}" stroke-width="2">
    ${copies(petals,i=>`<ellipse cx="50" cy="21" rx="${petals===8 ? 10 : 16}" ry="17" transform="rotate(${360*i/petals} 50 40)"/>`)}
    <circle cx="50" cy="40" r="17" fill="#fff0a9"/></g>
    <g fill="#693c37">${disk(43,37,2,'#673d36')}${disk(57,37,2,'#673d36')}</g>
    <path d="M45 44Q50 50 55 44" fill="none" stroke="#673d36" stroke-width="2.4"/>`);
}

function lantern(index) {
  return toy(`<path d="M50 94V82M44 91L48 81M56 91L52 81M50 14V4" stroke="#bc803a" stroke-width="4"/>
    <rect x="33" y="10" width="34" height="74" rx="5" fill="#83523d"/>
    <rect x="14" y="16" width="72" height="62" rx="${[30,12,23][index]}" fill="${colours[index]}" stroke="#83523d" stroke-width="2.6"/>
    <path d="M38 17Q17 46 38 77M62 17Q83 46 62 77" fill="none" stroke="#fff7d4" opacity=".5" stroke-width="3"/>
    <g transform="translate(50 47)" fill="#fff9df">${shapePaths[index]}</g>`);
}

function flag(index) {
  const frame = [
    '<circle cx="50" cy="51" r="38"/>',
    '<path d="M50 10L94 87H6Z"/>',
    '<rect x="12" y="13" width="76" height="76" rx="10"/>',
  ][index];
  return toy(`<g fill="${['#369e92','#ed7756','#5488cd'][index]}" stroke="#365753" stroke-width="3">${frame}</g>
    <circle cx="50" cy="${index===1?34:25}" r="5" fill="#fff4c4"/>`);
}

function wheel(index) {
  const holes = 2 + Math.floor(index / 2);
  return toy(`${disk(50,50,47,'#345558')}${disk(50,50,38,'#ffdc91')}${disk(50,50,34,'#efa847')}
    ${copies(holes,i=>{
      const a=(2*i+index%2)*Math.PI/holes;
      return disk(50+20*Math.sin(a),50-20*Math.cos(a),8,'#2c4f53');
    })}`);
}

function duck(index) {
  return toy(`<path d="M31 51Q7 58 13 78C18 99 82 99 87 78Q93 58 69 51" fill="#f5bd48" stroke="#b57938" stroke-width="2"/>
    <path d="M30 58Q49 74 70 58L74 69L56 73L62 88L47 85V73L26 69Z" fill="${index?'#da6685':'#419b84'}"/>
    <path d="M42 11Q39 -1 53 9Q68 -1 62 13C99 24 90 65 50 65C8 65 2 20 42 11Z" fill="#ffda62" stroke="#b57938" stroke-width="2"/>
    ${disk(34,34,4.5,'#503738')}${disk(66,34,4.5,'#503738')}
    ${disk(26,44,5,'#ffad70')}${disk(74,44,5,'#ffad70')}
    <ellipse cx="50" cy="46" rx="14" ry="7" fill="#f58c38" stroke="#a86131" stroke-width="2"/>
    <path d="M38 46Q50 50 62 46" fill="none" stroke="#a86131" stroke-width="1.6"/>`);
}

export const apple = toy(`<path d="M50 37Q49 19 39 10" fill="none" stroke="#735039" stroke-width="8"/>
  <path d="M49 25Q50 1 83 7Q75 33 49 25" fill="#49985f"/>
  <path d="M50 34C3 6 1 75 31 92Q39 96 50 91Q61 96 69 92C99 75 97 6 50 34Z" fill="#eb5c53" stroke="#aa4b3c" stroke-width="4"/>
  <path d="M25 56Q25 44 34 44" stroke="#ffc7a3" stroke-width="9" fill="none"/>`);
export const cookie = toy(`<circle cx="50" cy="50" r="44" fill="#edaa55" stroke="#aa6535" stroke-width="5"/>
  ${disk(49,47,38,'#ffd58b')}${[[32,26],[62,29],[41,54],[68,58],[45,77]].map(([x,y])=>disk(x,y,7,'#885038')).join('')}`);

const toys = {flowers:i=>flower(i,false), dance:i=>flower(i,true), lanterns:lantern, flags:flag, wheel, share:duck};
export function picture(kind, value) {
  return toys[kind](value);
}
const names = {
  flowers:['粉色五瓣花','粉色八瓣花','黄色五瓣花','黄色八瓣花'],
  flags:['绿圆旗','橙三角旗','蓝方旗'],
  lanterns:['红心灯','蓝星灯','黄花灯'],
  dance:['红花','蓝花','黄花'],
  wheel:['两个孔竖排','两个孔横排','三个孔尖朝上','三个孔尖朝下','四个孔十字形','四个孔方形'],
  share:['绿领巾小鸭','粉领巾小鸭'],
};
export const toyName = (kind, value) => names[kind][value];

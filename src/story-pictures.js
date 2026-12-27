import {challengeAt} from './challenges.js';

// Small storybook illustrations. Each scene can be scrubbed from before the spell to its lasting result.
const ink = '#4c6258', leaf = '#598667', yellow = '#f4c662', blue = '#699cb6', red = '#cf6155';
const sky = ['#f4e4d1', '#deebdf', '#e1e7e7', '#f8e6c9'];
const floor = ['#ecd8bc', '#d3e1cb', '#d2dacc', '#ebd7b3'];
const ease = (time, start = 0, end = 1) => {
  const k = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return k * k * (3 - 2 * k);
};

function oval(c, x, y, rx, ry, fill, stroke) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {c.strokeStyle = stroke; c.stroke();}
}

function path(c, data, fill, stroke) {
  const p = new Path2D(data);
  if (fill) {c.fillStyle = fill; c.fill(p);}
  if (stroke) {c.strokeStyle = stroke; c.stroke(p);}
}

function at(c, x, y, scale, draw) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  draw();
  c.restore();
}

function duck(c, x, y, scale = 1, scarf) {
  at(c, x, y, scale, () => {
    path(c, 'M-5 2 l-4 2 m13-2 l4 2', null, '#b7754b');
    path(c,'M-16 -13 Q-12 -10 -7 -10 Q-8 -19 -1 -24 Q8 -29 12 -20 Q14 -16 10 -12 Q14 -2 4 1 Q-11 4 -16 -13Z',yellow,ink);
    path(c,'M11 -16 l8 2 q-4 3 -9 2Z','#d9854c',ink);
    path(c,'M-10 -9 q4 7 11 1',null,'#c68c40');
    oval(c,8,-19,1.3,1.3,ink);
    if (scarf) {
      path(c,'M-7 -13 Q1 -10 11 -14 L11 -10 Q4 -7 -4 -9 L-11 -5 L-10 -9 L-15 -11Z',scarf);
      oval(c,-5,-11,1.6,1.6,'#fff7d1');
    }
  });
}

function umbrella(c, x, y, opened) {
  at(c,x,y,1,() => {
    path(c,'M0 -2 V24 q0 6 -5 6 q-4 0 -4 -4',null,ink);
    c.scale(.17 + opened * .83, 1);
    path(c,'M-24 0 Q-18 -20 0 -20 Q17 -20 24 0 Q18 -4 12 0 Q5 -4 0 0 Q-7 -4 -12 0 Q-18 -4 -24 0Z',red,ink);
    path(c,'M-12 0 Q-8 -16 0 -20 Q9 -15 12 0',null,'#aa5448');
    path(c,'M0 -20 v-3',null,ink);
  });
}

function flowers(c, t, level) {
  if(level==='challenge') {
    // The three pink flowers are already there; only the five new ones open.
    for(let i=0;i<8;i++) {
      const old = i<3;
      const x = old ? 40+i*32 : 20+(i-3)*26;
      const y = old ? 19 : 48;
      const k = old ? 1 : ease(t,.04+.14*(i-3),.4+.14*(i-3));
      path(c,'M'+x+' '+(y+19)+' v-18',null,leaf);
      if(k<1) oval(c,x,y,3,5,'#dd955a');
      if(k) blossom(c,x,y,1.22*k,5,old ? '#e88e9d' : '#fffbeb');
    }
    return;
  }
  if(level==='play') {
    const k=ease(t,.03,.64);
    duck(c,32+23*ease(t,.28,1),66,1.2);
    path(c,'M92 67 V41 M92 57 Q108 45 109 51 Q107 61 92 57',leaf,leaf);
    blossom(c,92,40,.35+1.6*k,5,'#ed8299');
    return;
  }
  [39,72,105].forEach((x,i) => {
    const bloom = ease(t,.05 + i*.19,.54 + i*.19);
    const y = 42 - (i % 2) * 7;
    path(c,'M'+x+' 68 V'+y,null,leaf);
    at(c,x,58,1,() => {
      path(c,'M0 1 Q-12 -1 -12 -9 Q0 -8 0 1 M0 5 Q12 5 13 -3 Q2 -3 0 5',leaf);
    });
    oval(c,x,y,3,6,'#ca7990');
    for(let petal=0;petal<5;petal++) {
      const a = petal * 2 * Math.PI / 5 - Math.PI / 2;
      oval(c,x+7*bloom*Math.cos(a),y+7*bloom*Math.sin(a),3+2.5*bloom,4+2*bloom,'#e88e9d');
    }
    if (bloom > 0) oval(c,x,y,4*bloom,4*bloom,'#f5c664');
  });
}

function umbrellaDuck(c,t) {
  const open = ease(t,.14,.83);
  duck(c,70,66,1.04);
  umbrella(c,79-5*open,53-21*open,open);
}

function festival(c,t,level) {
  path(c,'M16 15 Q70 30 127 15',null,ink);
  [36,70,104].forEach((x,i) => {
    const y = i===1 ? 24 : 21;
    const light = i < 2 || t > .37;
    if(light) oval(c,x,y+12,14,15,'#f9e0a0');
    path(c,'M'+x+' '+(y-2)+' v20',null,ink);
    oval(c,x,y+11,8,10,light ? '#efae55' : '#989783',ink);
    path(c,'M'+(x-3)+' '+(y+1)+' h6 m-6 20 h6',null,ink);
    if(level==='challenge') {
      const k=ease(t,.04+.2*i,.48+.2*i);
      if(k) for(const dx of [-5,5]) at(c,x+dx,y-8,k,()=>{
        path(c,'M0 -5 L1.5 -1.5 L5 -1 L2.5 1 L3 4.5 L0 3 L-3 4.5 L-2.5 1 L-5 -1 L-1.5 -1.5Z','#ffdb59','#b78139');
      });
    }
  });
  duck(c,22+55*ease(t,.30,.93),71,.65);
  at(c,26+55*ease(t,.30,.93),47,.66,()=>umbrella(c,0,0,1));
}

function cup(c, x, y, scale = 1, filled = 0, color) {
  at(c,x,y,scale,() => {
    path(c,'M9 -10 q14 -4 10 7 q-2 4 -10 5',null,ink);
    path(c,'M-13 -13 L-10 1 Q-8 8 1 8 Q9 8 11 1 L13 -13Z',color ?? (filled ? '#df796b' : '#eae9d8'),ink);
    oval(c,0,-13,13,3,'#f6ecdb',ink);
    if(filled) oval(c,0,-13,10*filled,1.8*filled,'#edab3e');
  });
}

function picnicCup(c,t,level) {
  duck(c,63,66,1.28);
  const k=ease(t,.1,.77);
  if(level==='challenge') cup(c,111-17*k,45+12*k,1.16,0,'#fffefe');
  else cup(c,115-28*k,45+12*k, .64+.14*k);
}

function placeSettings(c,t) {
  [46,96].forEach(x=>duck(c,x,53,.84));
  path(c,'M18 54 h110 l5 13 H13Z','#c78d66',ink);
  [46,96].forEach((x,i) => {
    const k=ease(t,.12+i*.28,.57+i*.28);
    if(k>0) {oval(c,x,58-10*(1-k),15*k,5*k,'#fff7e4',ink); oval(c,x,58-10*(1-k),9*k,2.5*k,'#e6e6d9');}
  });
}

function bananaHat(c,t) {
  duck(c,72,68,1.13);
  const k=ease(t,.08,.85);
  // The settled peel overlaps the crown while leaving the duck’s eye visible.
  peel(c,111-35*k,55-14*k-21*Math.sin(Math.PI*k),.8,k);
}

function peel(c,x,y,scale,k) {
  at(c,x,y,scale,() => {
    c.rotate(.68*(1-k));
    path(c,'M0 -7 Q10 -5 17 7 Q6 8 0 0 Q-4 10 -15 11 Q-10 0 -3 -6 Q-13 -2 -18 -7 Q-10 -11 -2 -9Z','#f3ca54','#a7833e');
    path(c,'M-1 -7 l2 -6',null,ink);
  });
}

function wheel(c,x,y,holes=1) {
  if(holes>1) {
    oval(c,x,y,13,13,'#365956',ink);
    oval(c,x,y,10.5,10.5,'#f7c069');
    for(let i=0;i<holes;i++) {
      const a=i*2*Math.PI/holes-Math.PI/2;
      oval(c,x+6*Math.cos(a),y+6*Math.sin(a),2,2,'#294e4a');
    }
    return;
  }
  oval(c,x,y,8,8,'#657574',ink);
  oval(c,x,y,4.6,4.6,'#f3d89f');
  oval(c,x,y,1.5,1.5,ink);
}

function cart(c, secondWheel, ribbon = 0, mint = false) {
  path(c,'M31 36 h64 l-6 21 H40Z',mint ? '#95ceb9' : '#cc8c6e',ink);
  if(mint) {
    path(c,'M40 38 L44 54 M86 38 L83 54',null,'#4c9889');
    path(c,'M30 35 h66 v4 H30Z','#fff2cb',ink);
  } else path(c,'M30 36 h66 M46 42 h35','#e4aa7d','#825c4d');
  path(c,'M93 43 l9 -16 h12',null,ink);
  wheel(c,46,61);
  if(secondWheel) wheel(c,83,61);
  if(ribbon) bow(c,102,28,ribbon,blue);
}

function bow(c,x,y,scale,color) {
  at(c,x,y,scale,() => {
    path(c,'M0 0 Q-15 -14 -13 1 Q-12 8 0 2 Q15 10 15 0 Q13 -11 0 0Z',color,ink);
    path(c,'M-1 1 l-5 11 l4 -2 l1 3 l2 -11 M1 1 l5 9 l-1 -5 l4 1Z',color,ink);
    oval(c,0,0,2,2,color===blue ? '#a8cede' : '#fab39d',ink);
  });
}

function wheelRepair(c,t) {
  cart(c,false);
  const k=ease(t,.1,.89);
  wheel(c,117-34*k,67-6*k-5*Math.sin(Math.PI*k));
}

function ribbonCart(c,t,level) {
  if(level==='challenge') {
    cart(c,true,ease(t,.5,.95));
    const k=ease(t,.04,.47);
    if(k) bow(c,43,34,k,red);
  } else cart(c,true,ease(t,.17,.83));
}

// The challenge has a fixed answer. Shuffled games keep only the grouping,
// so celebrate with plain pennants instead of showing a different answer.
function bunting(c,trip,step,t,level) {
  const q=level==='challenge' ? challengeAt(trip,step) : null;
  const row=q ? q.pattern.replace('??',q.options[q.answer[0]].pair) : '⚑'.repeat(trip===0 ? 6 : 9);
  const start=q ? q.pattern.indexOf('?') : trip===0 ? 4 : 3;
  const base=trip===0 ? 29 : 43;
  path(c,'M-30 '+base+' L-41 0 Q0 4 41 0 L28 '+base,null,ink);
  [...row].forEach((shape,i)=>{
    const k=i===start || i===start+1 ? ease(t,.03+.17*(i-start),.32+.17*(i-start)) : 1;
    if(!k) return;
    const group=row.length/3;
    const offset=28*(Math.floor(i/group)-1)+9*(i%group-(group-1)/2);
    at(c,offset,2*Math.sin(i*Math.PI/(row.length-1)),k,()=>{
      c.rotate(.1*Math.sin(t*8+i));
      if(shape==='⚑') path(c,'M-3.5 0 H3.5 V8 L0 6 L-3.5 8Z','#dda05f');
      else if(shape==='○') oval(c,0,3.6,3.6,3.6,'#408379');
      else path(c,'M0 0 L4 7 H-4Z','#cd6445');
    });
  });
}

function flags(c,t,level) {
  if(level!=='easy') {
    at(c,65,7,1,()=>bunting(c,0,3,t,level));
    cart(c,true,1);
    return;
  }
  cart(c,true,1);
  path(c,'M42 39 V12 M90 38 V13 M42 13 Q65 24 90 15',null,ink);
  [49,59,69,79,88].forEach((x,i) => {
    if(i===4 && t<.32) return;
    const y=17+Math.sin(i*Math.PI/4)*3;
    at(c,x,y,i===4 ? ease(t,.32,.75) : 1,() => {
      c.rotate(Math.sin(i*1.1+t*8)*.13);
      if(i%2) path(c,'M-3 0 h7 l-3 7Z','#dda05f',ink);
      else oval(c,0,3,3.5,3.5,'#dda05f',ink);
    });
  });
}

function apple(c,x,y,s = 1,color = red) {
  at(c,x,y,s,() => {
    path(c,'M0 -7 Q7 -12 10 -5 Q13 2 7 9 Q3 13 0 10 Q-4 13 -8 8 Q-14 -1 -9 -6 Q-6 -10 0 -7Z',color,color===red?'#a85d4f':'#487451');
    path(c,'M0 -7 q0 -4 3 -7',null,ink);
    path(c,'M2 -10 q7 -6 10 -4 q-2 6 -10 4',leaf);
  });
}

function fruitBasket(c,t,level) {
  path(c,'M53 56 Q55 16 85 29 Q96 33 99 56',null,'#967653');
  if(level==='challenge') {
    for(let i=0;i<2;i++) {
      const k=ease(t,.04+.3*i,.65+.3*i);
      apple(c,31+78*i+(32-60*i)*k,37+5*k-19*hop(k),.78);
    }
  } else {
    const k=ease(t,.06,.84);
    apple(c,36+36*k,37+10*k-19*Math.sin(Math.PI*k));
  }
  path(c,'M48 47 h55 l-8 20 H55Z','#ddb078','#967653');
  path(c,'M52 55 h47 m-45 6 h43 m-33 -14 l3 19 m8 -19 v19 m10 -19 l-3 19',null,'#ae855d');
}

function appleFlower(c,t) {
  oval(c,72,52,37,18,'#f5f2d9',ink);
  const k=ease(t,.12,.86);
  // Separate paths keep every apple countable throughout the animation.
  [[-15,0,-30,-16],[0,-13,-10,-28],[0,13,11,-9],[15,0,31,-22]].forEach(([dx,dy,sx,sy]) =>
    apple(c,72+sx*(1-k)+dx*k,49+sy*(1-k)+dy*k,.72));
}

function juice(c,t) {
  const k=ease(t,.36,.88);
  at(c,59,43,1,() => {
    c.rotate(-.6*Math.sin(t*Math.PI));
    path(c,'M-13 -14 h19 l6 6 l-5 2 l-1 14 q-10 6 -19 0Z','#e4b663',ink);
    path(c,'M-13 -10 q-13 -1 -8 9 q2 4 8 3',null,ink);
  });
  if(t>.22 && t<.84) path(c,'M67 37 Q75 37 83 52',null,'#e69e39');
  // Red is a property of the cup even before there is juice in it.
  cup(c,85,64,1.1,Math.max(.001,k));
}

const scarves = ['#36887f','#c1556e'];
const hop = k => k>0 && k<1 ? Math.sin(Math.PI*k) : 0;

function plate(c,x,y,scale) {
  at(c,x,y,scale,() => {
    oval(c,0,0,14,6,'#fff9e4',ink);
    oval(c,0,0,9,3,'#cfe4e0');
  });
}

function cookie(c,x,y,k) {
  if(!k) return;
  at(c,x,y-6*hop(k),k,()=>{
    oval(c,0,0,6,6,'#efb365','#ae6b3f');
    for(const [dx,dy] of [[-2,-2],[3,-1],[0,3]]) oval(c,dx,dy,1,1,'#884731');
  });
}

function compareApples(c,t) {
  for(const [y,n,fill] of [[29,7,'#f6b4a9'],[54,4,'#abd5a3']]) {
    oval(c,70,y,53,12,fill,ink);
    for(let i=0;i<n;i++) {
      const k=i<4 ? 1 : ease(t,.04+.2*(i-4),.5+.2*(i-4));
      if(k) apple(c,31+i*13,y-1-6*hop(k),.49*k);
    }
  }
}

function applePlatter(c,t) {
  // An apple on the lid, not a specific count from a random round.
  const k=ease(t,.04,.94);
  at(c,72,60-9*hop(k),.72+.28*k,()=>{
    plate(c,0,0,2.24);
    oval(c,0,-34,4,4,'#efb365',ink);
    path(c,'M-27 0 Q-27 -31 0 -31 Q27 -31 27 0 Q0 8 -27 0Z','#e8f3ec',ink);
    apple(c,0,-13,.82);
  });
}

function picnic(c,station,t,level) {
  if(station===0) return picnicCup(c,t,level);
  const challenge=level==='challenge';
  path(c,'M15 63 H126 L134 75 H8Z','#f9edc9');
  path(c,'M14 68 H128 M21 64 L17 74 M120 64 L124 74',null,'#e8ab90');
  if(station===2) fruitBasket(c,t,level);
  if(station===3) {
    if(challenge) return compareApples(c,t);
    if(level==='play') applePlatter(c,t);
    else appleFlower(c,t);
  }
  if(station===1 && challenge) {
    plate(c,72,25,1);
    cookie(c,72,21,ease(t,.62,1));
  }
  if(station===4) {
    if(challenge) {
      apple(c,63,66,.7);
      apple(c,81,66,.7);
    }
    const music = ease(t,.36,.95);
    if(music) at(c,71,32-7*music,music,()=>{
      path(c,'M-4 3 V-6 L6 -9 V0 M-4 -4 L6 -7',null,ink);
      oval(c,-6,3,2.6,1.9,ink);
      oval(c,4,0,2.6,1.9,ink);
    });
  }
  scarves.forEach((scarf,i)=>{
    const side = i ? 1 : -1;
    if(station===1) {
      const handout = ease(t,.04+i*.19,.49+i*.19);
      const walk = ease(t,.55,1);
      const x = 37+i*52+13*walk;
      const y = 61-4*Math.abs(Math.sin(walk*Math.PI*2+i*Math.PI/2)*hop(walk));
      duck(c,x,y,1.13,scarf);
      if(handout) plate(c,x+14,y+2-6*hop(handout),handout);
      if(level!=='easy') for(let j=0;j<2;j++) cookie(c,x+7+14*j,y-1,ease(t,.26+.17*i+.18*j,.56+.17*i+.18*j));
      return;
    }
    const dancing = station===4;
    const land = ease(t,.02+.1*i,.41+.1*i);
    const jump = dancing ? hop(ease(t,.45,.98)) : 0;
    const x = 72+side*(dancing ? 29 : 53);
    at(c,x,65-15*jump,dancing ? 1.19 : .86,()=>{
      c.scale(-side,1);
      c.rotate(.14*jump);
      duck(c,0,0,1,scarf);
      if(dancing) {
        if(land>0) peel(c,1-18*(1-land),-26-10*hop(land),.79*land,land);
        if(jump>0) path(c,'M-20 -5 l-3 5 M-15 1 l-1 4',null,'#af8351');
      }
    });
  });
}

function blossom(c,x,y,s,count,fill) {
  at(c,x,y,s,()=>{
    for(let i=0;i<count;i++) {
      const a=i*2*Math.PI/count-Math.PI/2;
      oval(c,4.6*Math.cos(a),4.6*Math.sin(a),3.9,3.9,fill);
    }
    oval(c,0,0,3.2,3.2,'#f6b342');
  });
}

function parade(c,station,t,level) {
  const march = station===4 ? ease(t,.36,1) : 0;
  const challenge=level==='challenge';
  at(c,station===4 ? -10+22*march : 0,station===4 ? 9 : 1,1,()=>{
    if(station===4 && level!=='easy') {
      at(c,62,-6,1,()=>bunting(c,2,4,t,level));
    } else if(station===4) {
      path(c,'M31 36 H26 V-5 Q61 -1 97 -5 V36',null,ink);
      if(march) at(c,16,48,march,()=>{
        path(c,'M-5 -1 H7 M0 5 H13 M-8 10 H2',null,'#8aa59b');
      });
      for(let i=0;i<5;i++) {
        const s = i===4 ? ease(t,.05,.42) : 1;
        if(!s) continue;
        at(c,34+14*i,-5+2*Math.sin(i*Math.PI/4),s,()=>{
          c.rotate(.18*Math.sin(t*11+i));
          if(i%2) path(c,'M-5 0 H5 L0 10Z','#efad58',ink);
          else oval(c,0,4.5,4.6,4.6,'#efad58',ink);
        });
      }
    }
    if(station>=2) {
      const ride = station===2 ? ease(t,.05,.9) : 1;
      const bounce = Math.sin(4*Math.PI*march);
      at(c,23+42*ride,65-30*ride-11*hop(ride)+bounce,station===4 ? .65 : .75,()=>{
        at(c,-10,-22,.76,()=>umbrella(c,0,0,1));
        duck(c,0,0);
      });
    }
    const ribbon = station===1 ? ease(t,.12,.79) : Number(station>=2);
    cart(c,station>0,station===1 && level!=='easy' ? ribbon*1.42 : ribbon,true);
    if(station===0) {
      const k = ease(t,.1,.87);
      wheel(c,119-36*k,67-6*k-7*hop(k),challenge ? 5 : 1);
    }
    if(station>=3) {
      for(let i=0;i<3;i++) {
        const k = station===3 ? ease(t,.04+.19*i,.52+.19*i) : 1;
        const x=46+17*i;
        if(station===3 && challenge && k) at(c,x,55,k,()=>{
          path(c,'M0 0 Q-7 0 -7 -5 Q0 -5 0 0 Q7 0 7 -5 Q0 -5 0 0',leaf);
        });
        const y=station===3 && challenge ? 41 : i===1 ? 43 : 46;
        const jump=station===3 && level==='play' ? 8*hop(k) : 0;
        if(k) blossom(c,x,y-jump,k,5,i===1 ? '#fff9e3' : '#f28293');
      }
    }
  });
}

function appleBalloon(c,flower) {
  path(c,'M0 -14 C16 -24 26 -8 18 8 Q12 20 0 15 Q-14 20 -19 6 C-25 -11 -14 -22 0 -14Z','#ed5b4e','#ad5144');
  path(c,'M0 -14 l-2 -9',null,ink);
  path(c,'M-1 -19 Q4 -26 13 -24 Q10 -17 -1 -19',leaf);
  path(c,'M-16 -6 q1 -5 6 -6',null,'#ffedd0');
  for(const side of [-1,1]) {
    oval(c,7*side,0,2.1,2.8,'#4d2f2a');
    oval(c,7*side-.5,-1,.83,.83,'#fff9e4');
    oval(c,11*side,4,3,1.7,'#ffb196');
  }
  path(c,'M-3 2 Q0 8 3 2',null,'#643328');
  if(flower) blossom(c,14,-13,.9*flower,4,'#fff6da');
}

function balancedApples(c,t,level) {
  if(level==='play') {
    // Only the equality is fixed. Keep one apple emblem on each scale pan.
    const tilt=8*(1-ease(t,.05,.86));
    path(c,'M44 61 V35 M32 61 H56 M18 '+(35+tilt)+' L70 '+(35-tilt),null,ink);
    for(const side of [-1,1]) {
      const x=44+23*side, y=34-tilt*side;
      plate(c,x,y,1.26);
      apple(c,x,y-7,.82);
    }
    return;
  }
  for(const y of [25,59]) oval(c,42,y,36,10,'#fff9e4',ink);
  for(let i=0;i<4;i++) apple(c,16+10*i,23,.43);
  for(let i=0;i<2;i++) {
    apple(c,16+10*i,57,.43);
    const k=ease(t,.04+i*.4,.48+i*.4);
    apple(c,56+10*i-20*k,23+34*k,.43);
  }
}

function balloon(c,station,t,level) {
  const flight = station===4 ? ease(t,.04,1) : 0;
  const x = station===1 ? 103 : 72-13*flight;
  const y = 36-8*flight;
  if(station===4) {
    const cloud = () => path(c,'M-17 0 Q-19 -7 -11 -7 Q-6 -19 4 -10 Q13 -12 12 -6 Q18 -6 18 0Z','#fff5e5');
    at(c,19-9*flight,32+8*flight,.87,cloud);
    at(c,127+6*flight,41+5*flight,.74,cloud);
  }
  if(station===1) {
    if(level==='easy') at(c,-9,16,.76,()=>appleFlower(c,Math.min(1,t*1.6)));
    else balancedApples(c,t,level);
  }
  if(station===0 && level!=='easy') {
    apple(c,22,58-16*hop(ease(t,0,.45)),.86,'#6ebd69');
    apple(c,119,58-16*hop(ease(t,.45,.9)),.86);
  }
  at(c,x,y,1,()=>{
    const awake = station===0 ? ease(t,.45,.97) : 1;
    if(station===0 && !awake && level==='easy') {
      const k=ease(t,0,.45);
      apple(c,-45+45*k,20+5*k-21*hop(k),.78);
    }
    if(awake) {
      path(c,'M-10 26 L-16 '+(26-18*awake)+' M10 26 L16 '+(26-18*awake),null,'#8d684c');
      const flower = station===1 ? ease(t,.56,1) : Number(station>=2);
      at(c,0,24*(1-awake),.4+.6*awake,()=>appleBalloon(c,flower));
    }
    if(station>=2) {
      const load = station===2 ? ease(t,.06,.88) : 1;
      if(station===2 && level!=='easy') {
        plate(c,-29,27-11*hop(ease(t,0,.45)),.67);
        cup(c,36,23-11*hop(ease(t,.45,.9)),1.22);
      } else cup(c,44*(1-load),26-11*hop(load),.53+.36*(1-load));
    }
    if(station>=3) {
      scarves.forEach((scarf,i)=>{
        const side = i ? 1 : -1;
        if(station===3) at(c,side*54,27,.84,()=>{
          c.scale(-side,1);
          duck(c,0,0,1,scarf);
        });
        if(station===3 && level!=='easy') {
          const n=level==='challenge' ? 4 : 3;
          for(let j=0;j<n;j++) cookie(c,side*(33+14*(j%2)),-22+14*Math.floor(j/2),ease(t,.15*j,.46+.15*j));
        }
        const wing = station===3 ? ease(t,.09+.17*i,.66+.17*i) : 1;
        at(c,side*(11+18*(1-wing)),27-4*hop(wing),.9,()=>{
          c.scale(side,1);
          c.rotate(-.28*wing+.35*Math.sin(4*Math.PI*flight));
          plate(c,14,0,1);
        });
      });
    }
    path(c,'M-13 25 H13 L9 36 H-9Z','#e7af55','#986744');
    path(c,'M-4 27 l1 8 M4 27 l-1 8 M-10 31 H10',null,'#c48347');
    path(c,'M-13 25 H13',null,'#815c43');
    if(station===4) {
      if(level!=='easy') cup(c,-38,32-13*hop(ease(t,.05,.5)),1.2,0,blue);
      const lift = 21-19*flight;
      path(c,'M18 8 Q24 17 31 '+lift,null,'#9a5944');
      at(c,39,lift,level==='easy' ? .97 : .77,()=>{
        cup(c,0,0,1,.002+.998*ease(t,.05,.48));
        path(c,'M-4 -13 l-4 -9 -4 -1',null,'#429b86');
      });
    }
  });
}

const chapters = [
  [flowers, umbrellaDuck, festival],
  [picnicCup, placeSettings, bananaHat],
  [wheelRepair, ribbonCart, flags],
  [fruitBasket, appleFlower, juice],
];

// The first walk keeps the original question illustrations. Later walks
// remember their own cast and props even when they reuse the same question.
const journeys = [null,picnic,parade,balloon];

export function drawStoryPicture(c, trip, step, time, outing = 0, station = 0, level = 'easy') {
  const backdrop = outing || trip;
  c.save();
  c.setTransform(c.canvas.width/144,0,0,c.canvas.height/86,0,0);
  c.fillStyle=sky[backdrop]; c.fillRect(0,0,144,86);
  path(c,'M0 67 Q28 54 57 62 T111 59 Q127 56 144 60 V86 H0Z',floor[backdrop]);
  oval(c,72,outing===2 && station===4 ? 77 : 70,42,3.5,'#465d4823');
  c.lineWidth=1.65; c.lineJoin='round'; c.lineCap='round';
  if (journeys[outing]) journeys[outing](c,station,time,level);
  else chapters[trip][step](c,time,level);
  // The small replay arrow is part of the illustration so it stays visible at narrow widths.
  path(c,'M129 12 a5 5 0 1 1 -1 6 M129 9 v4 h4',null,'#526a5d');
  c.restore();
}

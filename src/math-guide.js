import './math-guide.css';

function element(parent, tag, name, text = '') {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent, label, onTap) {
  const tile = element(parent, 'button', 'math-tile');
  tile.type = 'button';
  tile.setAttribute('aria-label', label);
  tile.onclick = () => onTap(tile);
  return tile;
}

// Each object contributes only once. Touching it again repeats its spoken count.
function countOnce(board, speak) {
  let total = 0;
  return (label, amount, reveal) => {
    let counted = 0;
    const tile = button(board, label, () => {
      if (!counted) {
        total += amount;
        counted = total;
        reveal(tile);
        tile.setAttribute('aria-pressed', 'true');
      }
      speak(counted);
    });
    tile.setAttribute('aria-pressed', 'false');
    return tile;
  };
}

function flowers(board, speak) {
  board.classList.add('math-flowers');
  for (let i = 0; i < 3; i++) element(board, 'span', 'math-existing', '🌷');
  const add = countOnce(board, speak);
  for (let i = 1; i <= 5; i++) {
    const slot = add('补上第' + i + '个空位', 1, tile => { tile.textContent = '🌷'; });
    slot.textContent = '＋';
  }
}

function serve(board, speak, station) {
  const [guests, gift, label] = {
    5: ['🏮🏮🏮', '⭐', '装星星'],
    7: ['🐥🐥🐰', '🍪', '分饼干'],
    14: ['🌸🌸🌸', 'leaf', '配叶子'],
  }[station];
  board.classList.add('math-serve');
  const add = countOnce(board, speak);
  [...guests].forEach((guest, i) => {
    const count = guest === '🐰' ? 1 : 2;
    const tile = add('给' + (guest === '🐰' ? '小兔' : '第' + (i + 1) + '位') + label, count, () => {
      for (const cell of slots.children) {
        if (gift === 'leaf') cell.classList.add('math-leaf');
        else cell.textContent = gift;
      }
    });
    element(tile, 'span', 'math-guest', guest);
    const slots = element(tile, 'span', 'math-gifts');
    for (let j = 0; j < count; j++) element(slots, 'span', 'math-dot');
  });
}

function matchApples(board, speak) {
  board.classList.add('math-match');
  // One broad target is easier to tap than seven miniature apple columns.
  let index = 0;
  const row = button(board, '上下配成一对', () => {
    const paired = index < 4;
    row.children[index].classList.add(paired ? 'math-paired' : 'math-extra');
    index++;
    if (index === 4) row.setAttribute('aria-label', '数一数多出来的苹果');
    speak(paired ? index : index - 4);
    if (index === 7) row.disabled = true;
  });
  for (let i = 0; i < 7; i++) {
    const cell = element(row, 'span', 'math-pair');
    element(cell, 'span', 'math-red', '🍎');
    element(cell, 'span', 'math-green', i < 4 ? '🍎' : '');
  }
}

function wheel(board, speak) {
  board.classList.add('math-wheel');
  // Trace the original three holes first, then fill the two dotted spaces.
  let counted = 0;
  const row = button(board, '数原来的孔', () => {
    row.children[counted].className = 'math-hole counted';
    counted++;
    if (counted === 3) row.setAttribute('aria-label', '多加一个孔');
    speak(counted);
    if (counted === 5) row.disabled = true;
  });
  for (let i = 0; i < 5; i++) element(row, 'span', i < 3 ? 'math-hole' : 'math-hole empty');
}

function balance(board, speak) {
  board.classList.add('math-balance');
  let moved = 0;
  const top = button(board, '', () => transfer(1));
  const bottom = button(board, '', () => transfer(-1));
  function transfer(delta) {
    moved += delta;
    draw();
    if (moved) speak(moved);
  }
  function draw() {
    for (const [tile, n, limit, icon, label] of [
      [top, 6 - moved, 0, '↓', '往下移一个苹果'],
      [bottom, 2 + moved, 2, '↑', '把一个苹果移回去'],
    ]) {
      tile.disabled = n === limit;
      tile.setAttribute('aria-label', n + '个苹果，' + label);
      tile.replaceChildren();
      for (let i = 0; i < n; i++) {
        element(tile, 'span', tile === bottom && i >= 2 ? 'math-moved' : '', '🍎');
      }
      element(tile, 'span', 'math-arrow', icon);
    }
    board.classList.toggle('math-equal', moved === 2);
  }
  draw();
}

function share(board, speak) {
  board.classList.add('math-share');
  const basket = element(board, 'div', 'math-basket');
  const portions = [0, 0];
  const ducks = portions.map((_, index) => button(board, '', () => {
    if (portions[index] < 4) {
      portions[index]++;
      draw();
    }
    speak(portions[index]);
  }));
  function draw() {
    basket.textContent = '🍪'.repeat(8 - portions[0] - portions[1]);
    ducks.forEach((tile, i) => {
      tile.disabled = portions[i] > portions[1 - i];
      tile.setAttribute('aria-label', (i ? '右边' : '左边') + '的小鸭有' + portions[i] + '块饼干');
      tile.replaceChildren();
      element(tile, 'span', 'math-guest', '🐥');
      const slots = element(tile, 'span', 'math-gifts');
      for (let j = 0; j < portions[i]; j++) element(slots, 'span', 'math-dot', '🍪');
    });
  }
  draw();
}

const guides = {1: flowers, 5: serve, 7: serve, 9: matchApples, 11: wheel, 14: serve, 17: balance, 19: share};

export function showMathGuide(cue, station, speakCount) {
  if (cue.querySelector('.math-guide[data-station="' + station + '"]')) return;
  cue.replaceChildren();
  const board = element(cue, 'div', 'math-guide');
  board.dataset.station = station;
  guides[station](board, speakCount, station);
}

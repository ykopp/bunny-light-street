import './shape-hints.css';

// The two rows share their columns so each touch makes one correspondence visible.
function showPairs(cue, {items, amounts, mode}, speakCount) {
  if (cue.querySelector('.pair-board')) return;
  const board = document.createElement('div');
  board.className = 'pair-board';
  board.dataset.mode = mode;
  const columns = Math.max(...amounts);
  board.style.setProperty('--columns', columns);
  let matched = 0;
  for (let column = 0; column < columns; column++) {
    const pair = column < Math.min(...amounts);
    const tile = document.createElement(pair ? 'button' : 'span');
    tile.className = 'pair-column';
    if (pair) {
      tile.type = 'button';
      tile.setAttribute('aria-pressed', 'false');
      tile.setAttribute('aria-label', mode === 'serve' ? '给第' + (column + 1) + '只小鸭摆盘子' : '点一点，把上下两个配起来');
      let order = 0;
      tile.onclick = () => {
        if (!order) {
          order = ++matched;
          tile.setAttribute('aria-pressed', 'true');
        }
        speakCount(order);
      };
    } else {
      tile.classList.add('leftover');
      tile.setAttribute('aria-label', '多出来的苹果');
    }
    items.forEach((symbol, row) => {
      const item = document.createElement('span');
      item.textContent = column < amounts[row] ? symbol : '';
      item.setAttribute('aria-hidden', 'true');
      tile.append(item);
    });
    board.append(tile);
  }
  cue.replaceChildren(board);
}

function showWheel(cue) {
  const wheel = document.createElement('button');
  wheel.type = 'button';
  wheel.className = 'trace-wheel';
  wheel.setAttribute('aria-label', '沿着轮子画一圈，或点一下看示范');
  const pointer = document.createElement('span');
  wheel.append(pointer);
  let dragged = false;
  let orbit;
  function demonstrate() {
    orbit?.cancel();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pointer.style.transform = '';
    orbit = pointer.animate([{transform:'rotate(0turn)'}, {transform:'rotate(1turn)'}], 1450);
  }

  wheel.onpointerdown = event => {
    if (!event.isPrimary) return;
    orbit?.cancel();
    dragged = false;
    wheel.setPointerCapture(event.pointerId);
  };
  wheel.onpointermove = event => {
    if (!wheel.hasPointerCapture(event.pointerId)) return;
    const rect = wheel.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    if (Math.hypot(dx, dy) < 8) return;
    dragged = true;
    pointer.style.transform = 'rotate(' + Math.atan2(dx, -dy) + 'rad)';
  };
  wheel.onclick = event => {
    if (dragged && event.detail) return;
    wheel.classList.add('traced');
    demonstrate();
  };
  cue.replaceChildren(wheel);
  demonstrate();
}

function showFlags(cue, pattern, play) {
  const row = document.createElement('div');
  row.className = 'flag-sequence';
  pattern.forEach((shape, index) => {
    const flag = document.createElement('button');
    flag.type = 'button';
    flag.dataset.shape = shape;
    const name = shape === 'circle' ? '圆形' : '三角形';
    flag.setAttribute('aria-label', '听第 ' + (index + 1) + ' 面旗，' + name);
    flag.onclick = () => {
      row.querySelector('.listening')?.classList.remove('listening');
      flag.classList.add('listening');
      play('shape-' + shape);
    };
    row.append(flag);
  });
  const blank = document.createElement('span');
  blank.textContent = '？';
  blank.setAttribute('aria-label', '下一面是什么形状');
  row.append(blank);
  cue.replaceChildren(row);
}

export function showLearningHint(cue, question, countGuide, speakCount, play) {
  const {count, swatch, pairs, trace, pattern} = question.learning;
  if (count) {
    countGuide(cue, count.length > 1 ? 'lantern' : 'flower');
  } else if (swatch) {
    const chip = document.createElement('span');
    chip.className = 'swatch-chip';
    chip.style.backgroundColor = swatch.color;
    cue.replaceChildren(chip, document.createTextNode(swatch.label + ' · ' + swatch.word));
    cue.classList.remove('hidden');
  } else if (pairs) {
    showPairs(cue, pairs, speakCount);
    cue.classList.remove('hidden');
  } else if (trace === 'wheel') {
    showWheel(cue);
  } else if (pattern) {
    showFlags(cue, pattern, play);
  }
}

// Keeping every fruit or bud at the same size lets children compare the sets.
export function makeOptionPicture(option) {
  const pic = document.createElement('span');
  pic.className = 'pic';
  pic.setAttribute('aria-hidden', 'true');
  if (option.shape) {
    pic.classList.add('colored-prop', option.shape);
    pic.style.setProperty('--prop-color', option.color);
  } else {
    const items = option.pic.split(/\s+/);
    if (items.length > 1) {
      pic.classList.add('group-pic');
      for (const item of items) {
        const glyph = document.createElement('i');
        glyph.textContent = item;
        pic.append(glyph);
      }
    } else {
      pic.textContent = option.pic;
    }
  }
  return pic;
}

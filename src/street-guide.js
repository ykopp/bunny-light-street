import {Vector3} from 'three';

// Project the active destination above the street, independent of the awnings.
// Both buttons stay on screen when the player walks back or rotates the device.
export function createStreetGuide(button, camera) {
  const point = new Vector3();
  let kind = '';
  function update(mode, marker, target, walking) {
    const next = mode === 'ready' ? 'cast' : mode === 'walking' && !walking ? 'walk' : '';
    if (next !== kind) {
      kind = next;
      button.hidden = !kind;
      button.dataset.kind = kind;
      button.setAttribute('aria-label', kind === 'cast' ? '点星星发光波' : '走到下一站');
      button.firstElementChild.textContent = kind === 'cast' ? '★' : '➜';
    }
    if (!kind) return;
    if (kind === 'cast') {
      point.copy(target);
      point.y += .84;
    } else {
      point.copy(marker);
      point.y = 1.22;
    }
    point.project(camera);
    const x = Math.max(40, Math.min(innerWidth - 40, (1 + point.x) * innerWidth / 2));
    // Above small landscape stalls the header would force the star right
    // onto the toy or lantern. Use the cabinet below the toy instead.
    const onCounter = kind === 'cast' && innerHeight <= 450 && target.y > 1;
    const y = onCounter ? innerHeight * .60 :
      Math.max(102, Math.min(innerHeight - 124, (1 - point.y) * innerHeight / 2));
    button.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }
  return {update};
}

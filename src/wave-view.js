import { Vector3 } from 'three';
import { createFrame, clearFrame, createFx, composite } from '../vendor/pixelfx/core/index.js';

const gatherTime = .14;
const travelTime = .42;

export function createWaveView(canvas, camera) {
  const context = canvas.getContext('2d');
  const stamp = document.createElement('canvas');
  const ink = stamp.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const projection = new Vector3();
  let wave;

  function resize() {
    const density = Math.min(1, 800 / Math.max(innerWidth, innerHeight));
    canvas.width = Math.max(1, Math.round(innerWidth * density));
    canvas.height = Math.max(1, Math.round(innerHeight * density));
    context.imageSmoothingEnabled = false;
    if (wave) wave.lastTarget = undefined;
  }

  function project(point) {
    projection.copy(point).project(camera);
    return {x: (projection.x + 1) * canvas.width / 2, y: (1 - projection.y) * canvas.height / 2};
  }

  function start(effect, origin, target, color, onImpact) {
    const {size, origin: pivot, duration, loop} = effect.meta;
    const fx = createFx(effect, {x: pivot[0], y: pivot[1], light: .75, seed: Math.floor(Math.random() * 99999)});
    stamp.width = size[0];
    stamp.height = size[1];
    wave = {
      fx, pivot, origin, target, color, onImpact, elapsed: 0, impacted: false,
      frame: createFrame(...size), image: ink.createImageData(...size),
      reduced: reducedMotion.matches, stamped: false,
      // Reproduce the whole authored one-shot, including its distinctive finish.
      sourceDuration: loop ? 1.65 : duration,
      duration: reducedMotion.matches ? .63 : loop ? 1.45 : Math.min(duration, 1.85),
    };
  }

  function clear() {
    wave = undefined;
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function glow(x, y, radius, color, opacity) {
    context.fillStyle = color;
    context.globalAlpha = opacity;
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }

  function drawFlight(origin, target, progress) {
    const unit = Math.min(canvas.width, canvas.height) / 320;
    if (progress <= 0) {
      const size = 2 + 4 * Math.min(1, wave.elapsed / gatherTime);
      glow(origin.x, origin.y, (size + 3) * unit, wave.color, .4);
      glow(origin.x, origin.y, size * unit, '#fff7d6', .95);
    } else {
      const bend = Math.min(20 * unit, Math.hypot(target.x - origin.x, target.y - origin.y) * .36);
      for (let index = 6; index >= 0; index--) {
        const t = Math.max(0, progress - index * .065);
        const x = origin.x + (target.x - origin.x) * t;
        const y = origin.y + (target.y - origin.y) * t - Math.sin(t * Math.PI) * bend;
        glow(x, y, (4.6 - index * .52) * unit, index ? wave.color : '#fff8de', 1 - index / 8);
      }
    }
    context.globalAlpha = 1;
  }

  function drawImpact(target, age) {
    const {fx, frame, image, pivot, duration, sourceDuration, reduced} = wave;
    // Keep each effect in its own native frame. The weather and tall effects
    // otherwise grow to the width of the whole phone and conceal the recipient.
    if (!reduced || !wave.stamped) {
      const sourceAge = (reduced ? .38 : Math.min(1, age / duration)) * sourceDuration;
      fx.update(Math.max(0, sourceAge - fx.t));
      clearFrame(frame);
      fx.draw(frame);
      composite(frame, image.data);
      ink.putImageData(image, 0, 0);
      wave.stamped = true;
    }

    const scale = Math.min(canvas.width * .45 / frame.w, canvas.height * .24 / frame.h, 206 * canvas.width / innerWidth / frame.w);
    const opacity = reduced ? .76 : Math.min(1, (duration - age) / .24);
    context.globalAlpha = Math.max(0, Math.min(.88, opacity));
    context.drawImage(stamp, target.x - pivot[0] * scale, target.y - pivot[1] * scale, frame.w * scale, frame.h * scale);
    context.globalAlpha = 1;
  }

  function update(delta) {
    if (!wave) return false;
    wave.elapsed += delta;
    const target = project(wave.target);
    const impactAt = wave.reduced ? 0 : gatherTime + travelTime;
    if (wave.elapsed < impactAt) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      drawFlight(project(wave.origin), target, (wave.elapsed - gatherTime) / travelTime);
      return false;
    }
    if (!wave.impacted) {
      wave.impacted = true;
      wave.onImpact?.();
    }
    const age = wave.elapsed - impactAt;
    if (age >= wave.duration) {
      clear();
      return true;
    }
    if (wave.reduced) {
      target.x = Math.round(target.x);
      target.y = Math.round(target.y);
      if (target.x === wave.lastTarget?.x && target.y === wave.lastTarget?.y) return false;
      wave.lastTarget = target;
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawImpact(target, age);
    return false;
  }

  resize();
  return {start, update, clear, resize};
}

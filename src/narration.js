import {assetURL} from './assets.js';

// One audio element lets a single start gesture unlock the whole outing on iOS.
export function createNarration(notice) {
  const audio = new Audio(assetURL('audio/silence.mp3'));
  audio.preload = 'auto';
  let timer;
  let current;
  function cancelGuide() {
    audio.onended = null;
    clearTimeout(timer);
    timer = undefined;
  }
  function stop() {
    current = undefined;
    cancelGuide();
    audio.pause();
    notice.hidden = true;
  }
  function speak(id, reportFailure = false) {
    stop();
    const request = {id};
    current = request;
    audio.src = assetURL('audio/' + id + '.mp3');
    audio.play().catch(() => {
      if (current !== request) return;
      current = undefined;
      if (reportFailure) notice.hidden = false;
    });
  }

  // Quietly wait for the current line and for the child to try the action.
  function guide(id, delay, stillWaiting, afterStart) {
    cancelGuide();
    function schedule() {
      timer = setTimeout(() => {
        if (!stillWaiting() || document.hidden) return;
        speak(id);
        afterStart?.();
      }, delay);
    }
    if (audio.paused || audio.ended) schedule();
    else audio.onended = schedule;
  }

  function confirming() {
    return current?.id.startsWith('ok') && !audio.ended && !audio.error;
  }
  function cast() {
    cancelGuide();
    // A fast tap should never interrupt the spoken name of the item just chosen.
    if (confirming()) return;
    speak('magic');
  }
  return {speak, stop, guide, cast, confirming, cancelGuide};
}

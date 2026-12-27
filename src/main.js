import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { renderRouteSign } from './route-sign.js';
import { getStreetMission, renderTripStory } from './gameplay.js';
import { makeOptionPicture, showLearningHint } from './learning-view.js';
import { STOPS_PER_OUTING } from './routes.js';
import { trips } from './questions.js';
import { challengeAt, playEnglishAt } from './challenges.js';
import { puzzleAt } from './puzzles.js';
import { renderPuzzle } from './puzzle-view.js';
import { journey } from './journey.js';
import { renderBank } from './bank-view.js';
import { renderChallenge } from './challenge-view.js';
import { createProgressStore } from './progress.js';
import { createStreetGuide } from './street-guide.js';
import { createFriendControls, joinsAt } from './travel-friends.js';
import { createNarration } from './narration.js';
import { assetURL } from './assets.js';
import { createNeighborhood } from './neighborhood.js';
import { createStreetScene } from './street-scene.js';
import { createWaveView } from './wave-view.js';
import * as ripple from '../vendor/pixelfx/fx/water/ripples.js';
import * as bloom from '../vendor/pixelfx/fx/nature/healing-bloom.js';
import * as ring from '../vendor/pixelfx/fx/holy/heal-aoe.js';
import * as sparkle from '../vendor/pixelfx/fx/pickups/collect-burst.js';
import * as feather from '../vendor/pixelfx/fx/holy/feather-burst.js';
import * as confetti from '../vendor/pixelfx/fx/ui/confetti.js';
import * as splash from '../vendor/pixelfx/fx/water/splash.js';
import * as frost from '../vendor/pixelfx/fx/ice/frost-nova.js';
import * as petals from '../vendor/pixelfx/fx/weather/cherry-blossoms.js';
import * as leaves from '../vendor/pixelfx/fx/nature/leaf-storm.js';
import * as magicCircle from '../vendor/pixelfx/fx/arcane/magic-circle-cast.js';
import * as starFall from '../vendor/pixelfx/fx/arcane/star-fall.js';
import './style.css';
import './journey.css';

const $ = id => document.getElementById(id);
$('startup-help').remove();
$('app').hidden = false;
const show = (id, visible) => $(id).classList.toggle('hidden', !visible);
// The gallery paints a dusk backdrop behind the petals. Use the petals alone over the street.
const transparentPetals = {meta: petals.meta, draw: petals.draw};
const effects = [ripple, bloom, ring, sparkle, feather, confetti, splash, frost,
  transparentPetals, leaves, magicCircle, starFall];
const storageError = () => show('storage-notice', true);
const classicStore = createProgressStore(effects.length, storageError);
const journeyStore = createProgressStore(effects.length, storageError, journey);
let store = classicStore;
const inJourney = () => store === journeyStore;
let progress = store.current;
$('retry').onclick = () => location.reload();

function showLoadError(message) {
  $('loading').textContent = message;
  show('retry', true);
}
const scene = new THREE.Scene();
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,120);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: false});
} catch {
  showLoadError('街道需要 WebGL 2。请开启浏览器的图形加速，或换个浏览器再试。');
}
if (renderer) initialize(renderer);

function initialize(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  $('world').appendChild(renderer.domElement);
  createNeighborhood(scene);
  const stops = Array.from({length: STOPS_PER_OUTING}, (_, step) => -1.5 - 4.5 * step);
  const street = createStreetScene(scene, stops);
  const stopApproach = step => stops[step] + 1.3;
  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(.47, .035, 8, 40),
    new THREE.MeshBasicMaterial({color: '#fff3a8'}),
  );
  marker.rotation.x = Math.PI / 2;
  marker.position.set(1.25, .035, stopApproach(0));
  scene.add(marker);
  const streetGuide = createStreetGuide($('street-target'), camera);
  const friendControls = createFriendControls($('friends'),camera);
  const narration = createNarration($('audio-notice'));
  const {speak, stop: stopAudio} = narration;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const waveView = createWaveView($('fx'), camera);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(.35, 32),
    new THREE.MeshBasicMaterial({color:'#7c5a46', transparent:true, opacity:.23, depthWrite:false}),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = .66;
  shadow.visible = false;
  scene.add(shadow);
  // The authored walk covers 0.54 m/s at a 0.945 m model height.
  const walkRate = 1.45;
  const streetHeight = 1.35;
  const walkSpeed = .54 * streetHeight / .945 * walkRate;
  const cameraDestination = new THREE.Vector3();
  const cameraFocus = new THREE.Vector3();
  const smoothedFocus = new THREE.Vector3();
  let actor, mixer, walk, idle, actorGroundOffset;
  let targetZ = street.home.z;
  let targetX = street.home.x;
  let walking = false;
  let mode = 'welcome';
  const clock = new THREE.Clock();
  let activeEffect;
  let completedTrip;
  let completedLevels;
  let completedRound;
  let puzzle;
  let flagPair;
  let closingTime = 0;
  const difficultyKey = 'bunny-light-street-level';
  const descriptions = {
    easy:'两张图选一张，认识物品和数量',
    play:'4～5 岁 · 找花、分饼干、听英语',
    challenge:'四张图选答案，试试两步英语和算术',
  };
  // Older versions left this preference unset when the family used the default.
  let level = store.hasSave ? 'challenge' : 'play';
  try {
    const saved = localStorage.getItem(difficultyKey);
    if (Object.hasOwn(descriptions,saved)) level=saved;
  } catch { /* session only */ }
  function displayLevel() {
    for (const id of Object.keys(descriptions)) $(id).setAttribute('aria-pressed', String(id === level));
    $('level-note').textContent = descriptions[level];
  }
  function rememberLevel() {
    try { localStorage.setItem(difficultyKey, level); } catch { storageError(); }
  }
  displayLevel();
  for (const id of Object.keys(descriptions)) {
    $(id).onclick = () => {
      if (mode !== 'welcome') return;
      level = id;
      displayLevel();
      rememberLevel();
    };
  }

  function placeActorOnGround() {
    const x = Math.abs(actor.position.x);
    const groundY = x >= 2.6 ? .08 : x <= 2.5 ? .015 : .057;
    actor.position.y = actorGroundOffset + groundY;
    shadow.position.set(actor.position.x, groundY + .009, actor.position.z);
  }


  new GLTFLoader().load(assetURL('models/bunny-walk.glb'), model => {
    actor = model.scene;
    const bounds = new THREE.Box3().setFromObject(actor);
    actor.scale.setScalar(streetHeight / bounds.getSize(new THREE.Vector3()).y);
    actorGroundOffset = .002 - bounds.setFromObject(actor).min.y;
    actor.position.x = targetX;
    actor.position.z = targetZ;
    placeActorOnGround();
    scene.add(actor);

    mixer = new THREE.AnimationMixer(actor);
    const walkClip = model.animations.find(clip => clip.name === 'Walk') || model.animations[0];
    const idleClip = model.animations.find(clip => clip.name === 'Idle');
    if (walkClip) walk = mixer.clipAction(walkClip).setEffectiveTimeScale(walkRate);
    if (idleClip) idle = mixer.clipAction(idleClip).play();
    shadow.visible = true;
    updateCamera(1);
    $('loading').textContent = '';
    show('start', true);
    show('journey', true);
    updateResume();
  }, undefined, () => showLoadError('小兔没能加载。请检查网络，或重新解压完整试玩包。'));

  function updateResume() {
    const {round,step} = journeyStore.sync();
    const done = round * STOPS_PER_OUTING + step;
    const total = journey.length * STOPS_PER_OUTING;
    const outing = journey[round];
    const chapter = ['找一找','想一想','小侦探'][outing?.tier-1];
    $('journey-title').textContent = outing ? (done ? '继续探险' : '开始探险') + ' · ' + chapter : '再探险一次';
    $('journey-note').textContent = outing ?
      '第 ' + (round+1) + '/' + journey.length + ' 趟 · 已完成 ' + done + '/' + total + ' 题' :
      total + ' 题都完成啦！从头再玩';
    const classic = classicStore.sync();
    const complete = classic.trip >= trips.length;
    const nextTrip = complete ? 0 : classic.trip;
    $('start').textContent = complete ? '再去逛逛 ➜' : classic.step ? '接着走 ➜' : '出发去玩 ➜';
    $('resume').textContent = complete ? '四趟都完成啦' :
      (classic.step ? '接着上次 · ' : '第 ' + (nextTrip + 1) + ' 趟 · ') + trips[nextTrip].title;
    $('invitation').textContent = getStreetMission(nextTrip, 0).invitation;
  }

  let offeredCastGuide = false;
  const waitingToWalk = () => mode === 'walking' && !walking;
  function inviteToWalk(introduce = false) {
    if (introduce && joinsAt(progress.trip, progress.step)) {
      narration.guide('friend-' + (progress.trip + 1), 150, waitingToWalk, () => {
        narration.guide('go-guide', 4000, waitingToWalk);
      });
      return;
    }
    const next = trips[progress.trip].questions[progress.step];
    narration.guide('go-' + next.audio, 1100, waitingToWalk, () => {
      narration.guide('go-guide', 4800, waitingToWalk);
    });
  }
  function setAnimation(isWalking) {
    if (!mixer) return;
    const from = isWalking ? idle : walk;
    const to = isWalking ? walk : idle;
    from?.fadeOut(.17);
    to?.reset().setEffectiveWeight(1).fadeIn(.17).play();
  }
  function updateRoute(trip, step) {
    const outing = step === STOPS_PER_OUTING ? completedRound : journey[progress.round];
    renderRouteSign($('route-sign'), outing?.title ?? trips[trip].title, step);
  }
  let taskTarget;
  function syncHud() {
    updateRoute(progress.trip, progress.step);
    marker.position.z = stopApproach(progress.step);
    street.setActive(progress.trip, progress.step, false);
    taskTarget = street.target(progress.step);
    $('walk-label').textContent = getStreetMission(progress.trip, progress.step).destination;
  }
  function withProgressLock(work) {
    const locks = navigator.locks;
    if (!locks) {
      work();
      return;
    }
    let entered = false;
    locks.request('bunny-light-street-save', () => {
      entered = true;
      work();
    }).catch(error => {
      if (entered) throw error;
      work();
    });
  }
  function begin(selectedStore) {
    if (mode !== 'welcome') return;
    mode = 'starting';
    store = selectedStore;
    if (!inJourney() && !store.hasSave) rememberLevel();
    speak('silence');
    withProgressLock(() => {
      progress = store.sync();
      if (progress.trip >= trips.length) {
        store.commit({trip: 0, step: 0, ...(inJourney() ? {round:0} : {})});
        progress = store.current;
      }
      if (progress.trip >= trips.length) {
        mode = 'welcome';
        updateResume();
        return;
      }
      enterStreet();
      if (progress.step) inviteToWalk(true);
      else {
        speak(progress.trip ? 'story-' + (progress.trip + 1) : 'outing-1');
        narration.guide('go-guide', 550, waitingToWalk);
      }
    });
  }
  function enterStreet() {
    offeredCastGuide = false;
    street.clear();
    flagPair = progress.flagPair;
    for (let i = 0; i < progress.step; i++) street.decorate(progress.trip, i, {immediate: true});
    if (flagPair) street.preview(3,{pattern:[...flagPair,...flagPair,...flagPair], start:4, step:2});
    if (progress.trip===0 && progress.challenges?.includes(3)) showChallengeFlags(challengeAt(0,3),2);
    for (const id of ['screen', 'finish', 'cast', 'question']) show(id, false);
    for (const id of ['walkbar', 'go']) show(id, true);
    show('hud', true);
    mode = 'walking';
    targetX = progress.step ? marker.position.x : street.home.x;
    targetZ = progress.step ? stopApproach(progress.step - 1) : street.home.z;
    actor.position.x = targetX;
    actor.position.z = targetZ;
    actor.rotation.y = 0;
    placeActorOnGround();
    updateCamera(1);
    syncHud();
  }
  function walkTo(x, z) {
    if (mode !== 'walking') return;
    // Keep the walking line in front of the counters and the waiting duck.
    const nextX = THREE.MathUtils.clamp(x, -3.95, 1.66);
    const nextZ = THREE.MathUtils.clamp(z, stops[progress.step], street.home.z);
    if (Math.hypot(nextX - actor.position.x, nextZ - actor.position.z) < .08) return;
    narration.cancelGuide();
    const atShop = Math.hypot(nextX - marker.position.x, nextZ - marker.position.z) < .85;
    targetX = atShop ? marker.position.x : nextX;
    targetZ = atShop ? marker.position.z : nextZ;
    if (!walking) setAnimation(true);
    walking = true;
    $('go').textContent = '走过去啦…';
    $('go').disabled = true;
  }
  function walkToNext() { walkTo(marker.position.x, marker.position.z); }
  function questionAt(trip, step, difficulty) {
    if (difficulty === 'play') return puzzleAt(trip,step) || playEnglishAt(trip,step);
    if (difficulty === 'challenge') return challengeAt(trip,step);
    return trips[trip].questions[step];
  }
  function clearPuzzle() {
    puzzle?.stop();
    puzzle = undefined;
  }
  function showChallengeFlags(q, filled) {
    const pattern = q.pattern.replace('??',q.options[q.answer[0]].pair);
    street.preview(q.station===4 ? 3 : 4, {
      pattern:[...pattern].map(s=>s==='○'?0:1), start:q.pattern.indexOf('?'), step:filled,
    });
  }
  function question() {
    mode = 'question';
    show('question', true);
    show('walkbar', false);
    const original = trips[progress.trip].questions[progress.step];
    const q = journey[progress.round]?.steps[progress.step] ?? questionAt(progress.trip,progress.step,level);
    $('question').classList.toggle('bank',q.mode==='bank');
    $('question').classList.toggle('challenge',Boolean(q.guide));
    $('question').classList.toggle('puzzle',Boolean(q.kind));
    delete $('question').dataset.solved;
    delete $('question').dataset.play;
    if ((q.mode ?? level)==='play') $('question').dataset.play=q.kind || 'english';
    delete $('question').dataset.hinted;
    document.querySelector('.question-card').scrollTop = 0;
    $('who').textContent = q.mode==='bank' ? '第 ' + (progress.round+1) + ' 趟 · ' + q.skill : original.who;
    $('prompt').textContent = q.text;
    $('feedback').textContent = '';
    const cue = $('scene-cue');
    cue.classList.remove('count-cue');
    cue.textContent = q.learning?.cue || '';
    show('scene-cue', Boolean(cue.textContent));
    function solve(board) {
      if (board?.pattern && progress.trip===0) flagPair=board.pattern.slice(0,2);
      if (q.pattern) showChallengeFlags(q,2);
      clearPuzzle();
      mode = 'ready';
      street.setActive(progress.trip, progress.step, true);
      show('question', false);
      show('cast', true);
      const words = document.createElement('strong');
      words.textContent = q.confirmation;
      $('cast-label').replaceChildren(words, document.createTextNode(getStreetMission(progress.trip, progress.step).cast));
      speak('ok' + q.audio);
      narration.guide('cast-guide', offeredCastGuide ? 4300 : 350,
        () => mode === 'ready', () => { offeredCastGuide = true; });
    }
    if (q.mode==='bank') {
      puzzle=renderBank(q, narration, () => mode === 'question', solve);
      return;
    }
    if (q.kind) {
      puzzle = renderPuzzle(q, narration, () => mode === 'question', solve,
        state=>street.preview(progress.step,state));
      return;
    }
    if (q.guide) {
      if (q.pattern) showChallengeFlags(q,0);
      renderChallenge(q, narration, () => mode === 'question', solve);
      return;
    }
    if (q.learning.count?.length === 2) showCountGuide(cue, 'lantern');
    const order = Math.random() < .5 ? [1, 0] : [0, 1];
    $('choices').replaceChildren(...order.map(index => {
      const option = q.options[index];
      const choice = document.createElement('button');
      choice.className = 'choice';
      choice.setAttribute('aria-label', option.label);
      const pic = makeOptionPicture(option);
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = option.label;
      choice.append(pic, name);
      choice.onclick = () => {
        if (mode !== 'question') return;
        if (index === q.answer) {
          solve();
        } else {
          giveHint(true);
        }
      };
      return choice;
    }));
    $('replay').onclick = () => speak(q.audio, true);
    function giveHint(retrying = false) {
      $('feedback').textContent = (retrying ? '试试看。' : '') + q.hint;
      showLearningHint(cue, q, showCountGuide, n => speak('count-' + n, true), id => speak(id, true));
      speak('h' + q.audio, true);
    }
    $('hint').onclick = () => giveHint();
    speak(q.audio, true);
  }

  function showCountGuide(cue, kind) {
    if (cue.classList.contains('count-cue')) return;
    cue.classList.add('count-cue');
    show('scene-cue', true);
    const lantern = kind === 'lantern';
    let count = 0;
    const items = [1, 2, 3].map(index => {
      const item = document.createElement('button');
      item.className = 'count-item';
      item.textContent = lantern ? '🏮' : '🌷';
      item.setAttribute('aria-label', (lantern ? '灯笼 ' : '花苞 ') + index);
      item.setAttribute('aria-pressed', 'false');
      let counted = 0;
      item.onclick = () => {
        if (mode !== 'question') return;
        if (!counted) {
          counted = ++count;
          const number = document.createElement('span');
          number.textContent = String(counted);
          item.append(number);
          item.setAttribute('aria-pressed', 'true');
        }
        speak('count-' + counted, true);
        if (count === 3) {
          $('feedback').textContent = lantern ? '我们数完了。现在一共有几盏灯？' :
            '一、二、三！选出有三个花苞的一盆。';
        }
      };
      return item;
    });
    if (lantern) {
      const plus = document.createElement('span');
      plus.textContent = '+';
      items.splice(2, 0, plus);
    }
    cue.replaceChildren(...items);
  }
  function fire() {
    if (mode !== 'ready') return;
    mode = 'effect';
    street.setActive(progress.trip, progress.step, false);
    show('cast', false);
    activeEffect = store.draw();
    // The authored hand is part of the body mesh. Use its resting position
    // in model space, so the flash follows her facing direction and scale.
    const palm = actor.localToWorld(new THREE.Vector3(-.177, .274, .028));
    const target = taskTarget;
    const color = ['#71cce4','#f7a9bb','#ffd16f'][activeEffect.index % 3];
    const {trip, step} = progress;
    waveView.start(effects[activeEffect.index], palm, target, color, () => {
      street.decorate(trip, step, {immediate: matchMedia('(prefers-reduced-motion: reduce)').matches});
    });
    narration.cast();
  }
  function finishWave() {
    if (mode !== 'effect' || !activeEffect) return;
    const effect = activeEffect;
    mode = 'committing';
    withProgressLock(() => {
      if (mode !== 'committing' || effect !== activeEffect) return;
      settleWave(effect);
    });
  }
  function settleWave({index, remaining}) {
    activeEffect = undefined;
    const {trip, step} = progress;
    const lastStop = step + 1 === trips[trip].questions.length;
    // A child can change level at home midway through a story. Replay the
    // actual spoken answer at each stop, including stops saved by older builds.
    const challenges = [...(progress.challenges || [])];
    const puzzles = [...(progress.puzzles || [])];
    const outing = journey[progress.round];
    const played = outing?.steps[step].mode ?? level;
    if (played==='challenge') challenges.push(step);
    if (played==='play') puzzles.push(step);
    const nextRound = outing ? progress.round + Number(lastStop) : undefined;
    const nextTrip = outing ? journey[nextRound]?.trip ?? trips.length : trip + 1;
    const applied = store.commit({
      ...(outing ? {round:nextRound} : {}),
      trip: lastStop ? nextTrip : trip,
      step: lastStop ? 0 : step + 1,
      challenges: lastStop ? [] : challenges,
      puzzles: lastStop ? [] : puzzles,
      flagPair: lastStop ? undefined : flagPair,
      waves: remaining,
      last: index,
    });
    progress = store.current;
    if (!applied) {
      if (progress.trip >= trips.length) {
        returnHome();
      } else {
        stopAudio();
        enterStreet();
        inviteToWalk();
      }
      return;
    }
    street.decorate(trip, step);
    if (lastStop) {
      street.setActive(null, null, false);
      mode = 'closing';
      completedTrip = trip;
      completedRound = outing;
      completedLevels = outing?.steps.map(q=>q.mode) ?? trips[trip].questions.map((_,i) =>
        challenges.includes(i) ? 'challenge' : puzzles.includes(i) ? 'play' : 'easy');
      closingTime = 1.7;
      updateRoute(trip, step + 1);
      $('walk-label').textContent = tripResult(trip);
      show('walkbar', true);
      show('go', false);
      return;
    }
    mode = 'walking';
    show('walkbar', true);
    syncHud();
    inviteToWalk(true);
  }

  function tripResult(trip) {
    return getStreetMission(trip,0).finale || trips[trip].questions.at(-1).result;
  }
  // Each chapter has a ten-sticker strip. Deriving the strip from progress
  // prevents a replay or a second tab from awarding an extra sticker.
  const stickers = [
    ['🌙','🐰','🥁','🧊','🐸','🍯','⛵','🍋','⭐','🐱'],
    ['🌻','🌈','👣','🐷','✈️','🔑','🕯️','🍒','🐻','🐯'],
    ['🦉','🐜','🎈','🍇','🌷','🌰','🦁','🍑','🎆','🏆'],
  ];
  function showStickers() {
    show('album',Boolean(completedRound));
    if (!completedRound) return;
    const sheet = stickers[completedRound.tier-1];
    const earned = (progress.round-1)%sheet.length+1;
    const album = $('album');
    album.setAttribute('aria-label','第 '+completedRound.tier+' 页，已收集 '+earned+' 张贴纸，共 '+sheet.length+' 张');
    album.replaceChildren(...sheet.map((art,i)=>{
      const stamp=document.createElement('span');
      if(i<earned) stamp.textContent=art;
      if(i===earned-1) stamp.className='new-stamp';
      return stamp;
    }));
  }
  function finishTrip(trip) {
    const result = tripResult(trip);
    showStickers();
    $('end-title').textContent = completedRound?.title ?? trips[trip].title;
    const badge = completedRound ? (progress.round===journey.length ? '全部探险完成啦！' :
      '已完成 ' + progress.round * STOPS_PER_OUTING + ' / ' + journey.length * STOPS_PER_OUTING + ' 题。') : '';
    $('end-text').textContent = badge + result + ' 点一幅图，再看一次。';
    renderTripStory($('trip-story'), trip, step => {
      if (mode !== 'finished') return;
      const q = completedRound?.steps[step] ?? questionAt(trip,step,completedLevels[step]);
      speak('ok' + q.audio);
    }, completedLevels, completedRound?.steps);
    returnHome('finished', () => {
      speak(trip === 0 ? 'festival-bye' : 'bye-' + (trip+1));
    });
  }

  function returnHome(destination = 'welcome', onReturn) {
    if (mode === 'returning' || mode === 'welcome') return;
    const alreadyHome = mode === 'finished';
    clearPuzzle();
    stopAudio();
    waveView.clear();
    activeEffect = undefined;
    if (walking) setAnimation(false);
    walking = false;
    mode = 'returning';
    street.setActive(null, null, false);
    for (const id of ['hud', 'question', 'cast', 'finish']) show(id, false);

    function reveal() {
      mode = destination;
      street.clear();
      street.setActive(Math.min(progress.trip,trips.length-1),0);
      street.setActive(null,null);
      actor.position.x = targetX = street.home.x;
      actor.position.z = targetZ = street.home.z;
      actor.rotation.y = 0;
      placeActorOnGround();
      updateCamera(1);
      $('go').disabled = false;
      $('go').innerHTML = '往前走 <span>➜</span>';
      show('walkbar', true);
      show('go', true);
      // Keep the notice in the card, clear of gameplay controls on small screens.
      $(destination === 'welcome' ? 'invitation' : 'finish-home').before($('storage-notice'));
      show('screen', destination === 'welcome');
      show('finish', destination === 'finished');
      updateResume();
      $('home-transition').classList.remove('active');
      onReturn?.();
    }

    if (alreadyHome || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveal();
      return;
    }
    $('home-transition').classList.add('active');
    setTimeout(reveal, 240);
  }
  $('start').onclick = () => begin(classicStore);
  $('journey').onclick = () => begin(journeyStore);
  $('go').onclick = walkToNext;
  $('street-target').onclick = () => {
    if (mode === 'ready') fire();
    else if (waitingToWalk()) walkToNext();
  };
  $('home').onclick = () => returnHome();
  $('finish-home').onclick = () => returnHome();
  $('fire').onclick = fire;
  const pointer = new THREE.Vector2();
  const pointerRay = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundPoint = new THREE.Vector3();
  renderer.domElement.addEventListener('pointerup', event => {
    if (mode !== 'walking' && mode !== 'ready') return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2,
    );
    pointerRay.setFromCamera(pointer, camera);
    if (mode === 'ready') {
      if (street.hitTest(pointerRay, progress.step)) fire();
      return;
    }
    if (street.hitTest(pointerRay, progress.step)) {
      walkToNext();
      return;
    }
    if (!pointerRay.ray.intersectPlane(ground, groundPoint)) return;
    if (Math.abs(groundPoint.x - marker.position.x) < .8 && Math.abs(groundPoint.z - marker.position.z) < .9) {
      walkToNext();
    } else if (Math.abs(groundPoint.x) <= 4.6 && groundPoint.z >= stops[progress.step] - .5 &&
               groundPoint.z <= street.home.z + 1) {
      walkTo(groundPoint.x, groundPoint.z);
    }
  });
  let questionCardHeight = 0;
  let welcomeHeight = 0;
  let endingHeight = 0;
  let viewOffsetY = 0;
  const card = $('question').querySelector('.question-card');
  new ResizeObserver(() => { questionCardHeight = card.offsetHeight; }).observe(card);
  const cover = $('screen').querySelector('.welcome');
  new ResizeObserver(() => { welcomeHeight = cover.offsetHeight; }).observe(cover);
  const ending = $('finish').querySelector('.end');
  new ResizeObserver(() => { endingHeight = ending.offsetHeight; }).observe(ending);

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(14)) / camera.aspect));
    camera.fov = Math.max(38, portraitFov);
    camera.updateProjectionMatrix();
    waveView.resize();
  }
  window.addEventListener('resize', resize);
  resize();

  function updateCamera(weight) {
    if (mode === 'welcome' || mode === 'finished') {
      cameraDestination.set(street.home.x + 2.4, 2.95, street.home.z + 5.7);
      cameraFocus.set(street.home.x + .8, 1.15, street.home.z - 1.3);
    } else if (mode !== 'walking' && mode !== 'starting') {
      // A closer view keeps the two actors in frame, clear of the question tray.
      const portrait = camera.aspect <= 1;
      const compact = innerWidth <= 640;
      const focusX = portrait ? 2.16 : compact ? -.56 : .82;
      const distance = portrait ? 7.16 : compact ? 7.12 : Math.max(6.34, 8.38 / camera.aspect);
      cameraDestination.set(focusX + (portrait ? -.18 : .58), 3.62, actor.position.z + distance);
      cameraFocus.set(focusX, 1.08, actor.position.z - .50);
    } else {
      cameraDestination.set(actor.position.x * .55, 5.5, actor.position.z + 9);
      cameraFocus.set(actor.position.x * .55, 1, actor.position.z - 2.1);
    }
    // Lift the street in portrait when a hands-on hint makes the dialogue taller.
    const clearSpace = camera.aspect < .60 ? .28 : .21;
    const portraitCover = mode === 'welcome' && camera.aspect <= 1;
    const portraitEnd = mode === 'finished' && camera.aspect <= 1;
    // In portrait, keep the child in the open space opposite the ticket or album.
    const lift = portraitCover ? innerHeight * .12 + welcomeHeight / 2 :
      portraitEnd ? -Math.max(0, endingHeight / 2 - innerHeight * .10) :
      mode === 'question' && camera.aspect <= 1 ? Math.max(0, questionCardHeight - innerHeight * clearSpace + 30) : 0;
    viewOffsetY = THREE.MathUtils.lerp(viewOffsetY, lift, weight);
    const offset = Math.round(viewOffsetY);
    const horizontal = portraitCover || portraitEnd ? -Math.round(innerWidth*.29) :
      mode === 'welcome' && innerWidth < 740 ? Math.round(innerWidth*.10) : 0;
    if (offset || horizontal || camera.view?.enabled) {
      if (offset || horizontal) camera.setViewOffset(innerWidth, innerHeight, horizontal, offset, innerWidth, innerHeight);
      else camera.clearViewOffset();
    }
    camera.position.lerp(cameraDestination, weight);
    if (weight === 1) smoothedFocus.copy(cameraFocus);
    else smoothedFocus.lerp(cameraFocus, weight);
    camera.lookAt(smoothedFocus);
    camera.updateMatrixWorld();
  }

  function moveActor(delta) {
    const dx = targetX - actor.position.x;
    const dz = targetZ - actor.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > .035) {
      const advance = Math.min(distance, delta * walkSpeed);
      actor.position.x += dx / distance * advance;
      actor.position.z += dz / distance * advance;
      const angle = Math.atan2(dx, dz);
      const turn = Math.atan2(Math.sin(angle - actor.rotation.y), Math.cos(angle - actor.rotation.y));
      actor.rotation.y += turn * (1 - Math.exp(-delta * 17));
      return;
    }
    walking = false;
    setAnimation(false);
    $('go').disabled = false;
    $('go').innerHTML = '往前走 <span>➜</span>';
    if (Math.hypot(actor.position.x - marker.position.x, actor.position.z - marker.position.z) < .85) {
      actor.rotation.y = Math.min(Math.PI / 2, Math.atan2(taskTarget.x - actor.position.x, taskTarget.z - actor.position.z));
      question();
    } else {
      inviteToWalk();
    }
  }

  function frame(delta, render = true) {
    mixer?.update(delta);
    if (actor) {
      if (walking) moveActor(delta);
      placeActorOnGround();
      if (mode !== 'returning') updateCamera(reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 6));
    }
    marker.visible = mode === 'walking';
    streetGuide.update(mode, marker.position, taskTarget, walking);
    street.update(delta, actor?.position.z, actor?.position.x);
    friendControls.update(mode === 'walking' ? street.friendTargets() : null);
    if (mode === 'closing') {
      if (completedTrip === 2 && !reducedMotion.matches) {
        const [x,,z] = street.friendState().position;
        const facing = Math.atan2(x-actor.position.x,z-actor.position.z);
        actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, facing, 7, delta);
      }
      closingTime -= delta;
      // Let the final answer finish even when reduced motion skips the flight.
      // A stalled audio download must not trap a child on the last street.
      if (closingTime <= 0 && !street.isAnimating() &&
          (!narration.confirming() || closingTime < -3)) finishTrip(completedTrip);
    }
    if (waveView.update(delta)) finishWave();
    if (render) renderer.render(scene, camera);
  }
  function animate() {
    requestAnimationFrame(animate);
    frame(Math.min(clock.getDelta(), .05));
  }
  window.render_game_to_text = () => JSON.stringify({
    mode, trip:(mode === 'closing' || mode === 'finished' ? completedTrip : progress.trip)+1,
    level:inJourney() && mode!=='welcome' ? 'journey' : level, puzzle:puzzle?.snapshot(),
    round:progress.round, questionId:mode==='question' ? journey[progress.round]?.steps[progress.step].audio : undefined,
    selected:mode==='question' && level!=='easy' ? [...$('choices').querySelectorAll('[aria-pressed="true"]')].map(b=>b.getAttribute('aria-label')) : undefined,
    saved: {trip:progress.trip,step:progress.step},
    coordinates:'metres, +x right, +y up, -z along the street',
    player:actor?.position.toArray(), walking,
    companion:street.friendState() || null,
    destination:mode==='walking' ? $('walk-label').textContent : undefined,
    prompt:mode==='question' ? $('prompt').textContent : undefined,
    controls:[...document.querySelectorAll('button')].filter(b=>!b.disabled && b.getClientRects().length)
      .map(b=>b.getAttribute('aria-label') || b.innerText),
  });
  // Manual time stepping is available only in an isolated developer preview.
  if(import.meta.env.DEV && new URLSearchParams(location.search).has('stepFrames')){
    window.advanceTime=ms=>{
      const n=Math.ceil(ms/(1000/60));
      // Simulate every frame but only present the final one during a manual seek.
      for(let i=0;i<n;i++)frame(ms/1000/n,i===n-1);
      clock.getDelta();
    };
  }
  animate();
}

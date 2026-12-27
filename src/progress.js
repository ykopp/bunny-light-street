import {routeQuestionIds, STOPS_PER_OUTING} from './routes.js';

function parse(value) {
  try {
    return JSON.parse(value) ?? {};
  } catch {
    return {};
  }
}

export function createProgressStore(effectCount, onUnavailable, journey) {
  const key = journey ? 'bunny-light-street-journey-v1' : 'bunny-light-street-v1';
  function read(suffix = '') {
    try {
      return globalThis.localStorage.getItem(key + suffix);
    } catch {
      onUnavailable();
      return undefined;
    }
  }

  const validNumber = (value, limit) => Number.isInteger(value) && value >= 0 && value < limit;
  const readNumber = value => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  const validWaves = waves => Array.isArray(waves) &&
    new Set(waves).size === waves.length && waves.every(index => validNumber(index, effectCount));

  const historyLimit = Math.min(STOPS_PER_OUTING - 1, effectCount - 1);

  function decode(saved) {
    const roundValid = journey && validNumber(saved.round, journey.length + 1);
    const round = roundValid ? saved.round : 0;
    // A repeated street number never identifies the child's place in a long route.
    const trip = journey ? (journey[round]?.trip ?? routeQuestionIds.length) : readNumber(saved.trip);
    const step = readNumber(saved.step);
    const validTrip = validNumber(trip, routeQuestionIds.length + 1);
    const completed = (!journey || roundValid) && validTrip && trip < routeQuestionIds.length && validNumber(step, STOPS_PER_OUTING) ? step : 0;
    const finishedSteps = list => Array.isArray(list)
      ? [...new Set(list.filter(index => validNumber(index, completed)))] : [];
    const challenges = finishedSteps(saved.challenges);
    const puzzles = finishedSteps(saved.puzzles).filter(index => !challenges.includes(index));
    const pair = saved.flagPair;
    const rememberFlags = trip === 0 && puzzles.includes(3) && Array.isArray(pair) &&
      pair.length===2 && pair[0]!==pair[1] && pair.every(value=>validNumber(value,3));
    const waves = Object.hasOwn(saved, 'waves') ? saved.waves : parse(read('-waves'));
    const last = Object.hasOwn(saved, 'last') ? saved.last : parse(read('-last'));
    const lastWave = validNumber(last, effectCount) ? last : null;
    const recent = validWaves(saved.recent) && saved.recent.at(-1) === lastWave
      ? saved.recent.slice(-historyLimit) : lastWave === null ? [] : [lastWave];
    return {
      ...(journey ? {round} : {}),
      trip: validTrip ? trip : 0,
      step: completed,
      ...(challenges.length ? {challenges} : {}),
      ...(puzzles.length ? {puzzles} : {}),
      ...(rememberFlags ? {flagPair:pair} : {}),
      waves: validWaves(waves) ? waves : [],
      last: lastWave,
      recent: historyLimit > 0 ? recent : [],
    };
  }

  let baseline = read();
  let saved = parse(baseline);
  let current = decode(saved);

  function sync() {
    const latest = read();
    // An inaccessible store must not overwrite progress already made in this tab.
    if (latest !== undefined && latest !== baseline) {
      baseline = latest;
      saved = parse(latest);
      current = decode(saved);
    }
    return current;
  }

  function commit(update) {
    const before = current;
    if (sync() !== before) return false;
    let recent = current.recent;
    if (Object.hasOwn(update, 'last')) {
      recent = validNumber(update.last, effectCount) && historyLimit > 0 ?
        [...recent.filter(index => index !== update.last), update.last].slice(-historyLimit) : [];
    }
    current = {...current, ...update, recent};
    const previousRevision = saved.revision;
    const revision = validNumber(previousRevision, Number.MAX_SAFE_INTEGER) ? previousRevision + 1 : 1;
    const record = {...current, revision};
    try {
      const encoded = JSON.stringify(record);
      globalThis.localStorage.setItem(key, encoded);
      baseline = encoded;
      saved = record;
    } catch {
      onUnavailable();
    }
    return true;
  }

  function draw() {
    const waves = [...current.waves];
    // A five-stop outing can straddle two bags of twelve. Keep its earlier
    // effects out of the draw even after a reload at that boundary.
    let next = waves.findIndex(index => !current.recent.includes(index));
    if (next === -1) {
      waves.length = 0;
      for (let i = 0; i < effectCount; i++) waves.push(i);
      for (let i = waves.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [waves[i], waves[j]] = [waves[j], waves[i]];
      }
      next = waves.findIndex(index => !current.recent.includes(index));
    }
    const [index] = waves.splice(next, 1);
    return {index, remaining: waves};
  }

  return {get current() { return current; }, get hasSave() { return baseline != null; }, sync, commit, draw};
}

import { Brew, BREW_METHODS, BrewMethod } from '../types';
import type { BrewStart } from './form';

// The brew timer (brew/timer): a stopwatch that marks stages as you go, then opens Log a Brew with
// the total time filled in. Only the total is saved; the stages are there while brewing.

/**
 * The stages each method goes through, in order. A `repeat` step happens as many times as the
 * brewer taps Next, numbered ("Pour 1", "Pour 2"), until they move on to the step after it.
 */
type PlanStep = string | { repeat: string };

const PLANS: Record<BrewMethod, PlanStep[]> = {
  'Pour Over': ['Bloom', { repeat: 'Pour' }, 'Drawdown'],
  'French Press': ['Bloom', 'Steep', 'Plunge'],
  Espresso: ['Pre-infusion', 'Extraction'],
  AeroPress: ['Bloom', 'Steep', 'Press'],
  'Cold Brew': ['Steep'],
  Other: [{ repeat: 'Stage' }],
};

export interface Stage {
  name: string;
  /** Milliseconds on the clock when it began */
  at: number;
  /** Which step of the method's plan it is (repeats share one) */
  step: number;
}

/**
 * The clock's time comes from timestamps rather than ticks, so it stays right while the app is in
 * the background: `banked` is the time run before the latest start or resume, `since` when that was.
 */
export interface TimerState {
  status: 'ready' | 'running' | 'paused';
  banked: number;
  since: number | null;
  stages: Stage[];
}

export const READY: TimerState = { status: 'ready', banked: 0, since: null, stages: [] };

export function elapsedMs(t: TimerState, now: number): number {
  return t.status === 'running' && t.since !== null ? t.banked + (now - t.since) : t.banked;
}

/** The stage that step `step` of the plan would be now, or null past the end. */
function stageFor(plan: PlanStep[], step: number, stages: Stage[]): Omit<Stage, 'at'> | null {
  const p = plan[step];
  if (p === undefined) return null;
  if (typeof p === 'string') return { name: p, step };
  return { name: `${p.repeat} ${stages.filter((s) => s.step === step).length + 1}`, step };
}

/**
 * What can begin next. `next` is the main button: the following stage, or another one while on a
 * repeat (another pour). `moveOn` is the stage after a repeat (Drawdown), only offered while on one.
 */
function choices(method: BrewMethod | null, stages: Stage[]) {
  const plan = PLANS[method ?? 'Other'];
  const last = stages[stages.length - 1];
  if (!last) return { next: stageFor(plan, 0, stages), moveOn: null };
  const following = stageFor(plan, last.step + 1, stages);
  return typeof plan[last.step] === 'string'
    ? { next: following, moveOn: null }
    : { next: stageFor(plan, last.step, stages), moveOn: following };
}

/** The names of what can begin next (see choices); null when there's no such stage. */
export function upNext(method: BrewMethod | null, stages: Stage[]): { next: string | null; moveOn: string | null } {
  const { next, moveOn } = choices(method, stages);
  return { next: next?.name ?? null, moveOn: moveOn?.name ?? null };
}

export function startTimer(now: number, method: BrewMethod | null): TimerState {
  const first = choices(method, []).next;
  return { status: 'running', banked: 0, since: now, stages: first ? [{ ...first, at: 0 }] : [] };
}

/** The next stage, or with 'moveOn' the one after the repeats, begins now. */
export function nextStage(
  t: TimerState,
  now: number,
  method: BrewMethod | null,
  which: 'next' | 'moveOn' = 'next',
): TimerState {
  const stage = choices(method, t.stages)[which];
  if (t.status !== 'running' || !stage) return t;
  return { ...t, stages: [...t.stages, { ...stage, at: elapsedMs(t, now) }] };
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  if (t.status !== 'running') return t;
  return { ...t, status: 'paused', banked: elapsedMs(t, now), since: null };
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  if (t.status !== 'paused') return t;
  return { ...t, status: 'running', since: now };
}

/** Each stage with when it began and how long it lasted; the last one runs to now. */
export function stageRows(t: TimerState, now: number): { name: string; start: number; duration: number }[] {
  const total = elapsedMs(t, now);
  return t.stages.map((s, i) => ({
    name: s.name,
    start: s.at,
    duration: (t.stages[i + 1]?.at ?? total) - s.at,
  }));
}

/** "3:05", or "12:05:07" past an hour. Rounded down, like a stopwatch. */
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** The brew time to save, in whole seconds, or null when the clock never got to a second. */
export function timerSeconds(t: TimerState, now: number): number | null {
  const seconds = Math.round(elapsedMs(t, now) / 1000);
  return seconds > 0 ? seconds : null;
}

/** The method the timer starts on: how this coffee was last brewed, else the latest brew's. */
export function defaultMethod(brews: Brew[], coffeeId: string | null): BrewMethod | null {
  const last = brews.find((b) => b.coffee_id === coffeeId) ?? brews[0];
  return last?.brew_method ?? null;
}

/**
 * Where Done goes: Log a Brew, or Brew Again when the timer was started from a past brew, with what
 * the timer knows in the link (timerStart reads it back). `coffeeId` null means a new coffee.
 */
export function afterTimerHref({ againId, coffeeId, method, seconds }: {
  againId?: string;
  coffeeId?: string | null;
  method: BrewMethod | null;
  seconds: number | null;
}): string {
  const params = [
    coffeeId !== undefined && `coffee=${coffeeId === null ? 'new' : encodeURIComponent(coffeeId)}`,
    method && `method=${encodeURIComponent(method)}`,
    seconds && `time=${seconds}`,
  ].filter(Boolean);
  const path = againId ? `/brew/again/${encodeURIComponent(againId)}` : '/brew/new';
  return params.length ? `${path}?${params.join('&')}` : path;
}

type Param = string | string[] | undefined;

const MAX_SECONDS = 7 * 24 * 3600; // a week, past any cold brew

/**
 * The brew form's starting values from the link the timer opened it with ("coffee=new": a new
 * coffee). Anything that isn't a real method or a whole number of seconds is left out, since anyone
 * can type a link.
 */
export function timerStart(params: { coffee?: Param; method?: Param; time?: Param }): BrewStart {
  const one = (p: Param) => (typeof p === 'string' && p ? p : undefined);
  const coffee = one(params.coffee);
  const method = BREW_METHODS.find((m) => m === one(params.method));
  const time = one(params.time);
  const seconds = time && /^\d+$/.test(time) ? Number(time) : undefined;
  return {
    ...(coffee ? { coffee_id: coffee === 'new' ? null : coffee } : {}),
    ...(method ? { brew_method: method } : {}),
    ...(seconds && seconds <= MAX_SECONDS ? { brew_time_s: seconds } : {}),
  };
}

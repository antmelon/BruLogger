import {
  afterTimerHref, defaultMethod, elapsedMs, formatClock, nextStage, pauseTimer, READY, resumeTimer,
  stageRows, startTimer, timerSeconds, timerStart, upNext,
} from '../lib/brewTimer';
import { BASE_BREW } from './fixtures';

const S = 1000;

describe('the clock', () => {
  it('reads zero before it starts', () => {
    expect(elapsedMs(READY, 5 * S)).toBe(0);
  });

  it('counts from when it started, so it keeps time while the app is in the background', () => {
    const running = startTimer(100 * S, 'Pour Over');
    expect(elapsedMs(running, 100 * S)).toBe(0);
    expect(elapsedMs(running, 145 * S)).toBe(45 * S);
  });

  it('stops counting while paused, and carries on from there', () => {
    const paused = pauseTimer(startTimer(0, 'Pour Over'), 30 * S);
    expect(paused.status).toBe('paused');
    expect(elapsedMs(paused, 90 * S)).toBe(30 * S);
    const resumed = resumeTimer(paused, 90 * S);
    expect(elapsedMs(resumed, 100 * S)).toBe(40 * S);
  });

  it('ignores pausing when it is not running and resuming when it is not paused', () => {
    const running = startTimer(0, 'Pour Over');
    expect(resumeTimer(running, 10 * S)).toBe(running);
    expect(pauseTimer(READY, 10 * S)).toBe(READY);
  });
});

describe('stages', () => {
  const names = (t: ReturnType<typeof startTimer>) => t.stages.map((s) => s.name);

  it("starts with the method's first stage", () => {
    expect(names(startTimer(0, 'Pour Over'))).toEqual(['Bloom']);
    expect(names(startTimer(0, 'Espresso'))).toEqual(['Pre-infusion']);
    expect(startTimer(0, 'Pour Over').stages[0].at).toBe(0);
  });

  it("goes through the method's stages, then has nothing next", () => {
    let t = startTimer(0, 'AeroPress');
    expect(upNext('AeroPress', t.stages)).toEqual({ next: 'Steep', moveOn: null });
    t = nextStage(t, 30 * S, 'AeroPress');
    t = nextStage(t, 90 * S, 'AeroPress');
    expect(names(t)).toEqual(['Bloom', 'Steep', 'Press']);
    expect(upNext('AeroPress', t.stages)).toEqual({ next: null, moveOn: null });
    expect(nextStage(t, 100 * S, 'AeroPress')).toBe(t);
  });

  it('numbers the pours of a pour over, as many as you like, then moves on to drawdown', () => {
    let t = startTimer(0, 'Pour Over');
    expect(upNext('Pour Over', t.stages)).toEqual({ next: 'Pour 1', moveOn: null });
    t = nextStage(t, 45 * S, 'Pour Over');
    expect(upNext('Pour Over', t.stages)).toEqual({ next: 'Pour 2', moveOn: 'Drawdown' });
    t = nextStage(t, 75 * S, 'Pour Over');
    t = nextStage(t, 105 * S, 'Pour Over');
    expect(upNext('Pour Over', t.stages)).toEqual({ next: 'Pour 4', moveOn: 'Drawdown' });
    t = nextStage(t, 135 * S, 'Pour Over', 'moveOn');
    expect(t.stages.map(({ name, at }) => [name, at / S])).toEqual([
      ['Bloom', 0], ['Pour 1', 45], ['Pour 2', 75], ['Pour 3', 105], ['Drawdown', 135],
    ]);
    expect(upNext('Pour Over', t.stages)).toEqual({ next: null, moveOn: null });
  });

  it('only moves on to drawdown from a pour', () => {
    const bloom = startTimer(0, 'Pour Over');
    expect(nextStage(bloom, 10 * S, 'Pour Over', 'moveOn')).toBe(bloom);
  });

  it('numbers the stages of a method without named ones, with no end', () => {
    let t = startTimer(0, 'Other');
    t = nextStage(t, 10 * S, 'Other');
    expect(names(t)).toEqual(['Stage 1', 'Stage 2']);
    expect(upNext('Other', t.stages)).toEqual({ next: 'Stage 3', moveOn: null });
    expect(names(startTimer(0, null))).toEqual(['Stage 1']);
  });

  it('only moves on while running', () => {
    const paused = pauseTimer(startTimer(0, 'Pour Over'), 10 * S);
    expect(nextStage(paused, 20 * S, 'Pour Over')).toBe(paused);
    expect(nextStage(READY, 20 * S, 'Pour Over')).toBe(READY);
  });

  it('lists each stage with when it began and how long it lasted, the last one still going', () => {
    let t = startTimer(0, 'AeroPress');
    t = nextStage(t, 30 * S, 'AeroPress');
    expect(stageRows(t, 100 * S)).toEqual([
      { name: 'Bloom', start: 0, duration: 30 * S },
      { name: 'Steep', start: 30 * S, duration: 70 * S },
    ]);
  });
});

describe('formatClock', () => {
  it('shows minutes and seconds, rounded down like a stopwatch', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(59_999)).toBe('0:59');
    expect(formatClock(185 * S)).toBe('3:05');
    expect(formatClock(25 * 60 * S)).toBe('25:00');
  });

  it('adds hours for a long steep', () => {
    expect(formatClock((12 * 3600 + 5 * 60 + 7) * S)).toBe('12:05:07');
  });
});

describe('timerSeconds', () => {
  it('is the whole seconds on the clock when Done is tapped', () => {
    const t = startTimer(0, 'Pour Over');
    expect(timerSeconds(t, 185_400)).toBe(185);
    expect(timerSeconds(t, 185_600)).toBe(186);
  });

  it('is nothing for a timer that never really ran', () => {
    expect(timerSeconds(READY, 0)).toBeNull();
    expect(timerSeconds(startTimer(0, 'Espresso'), 300)).toBeNull();
  });
});

describe('defaultMethod', () => {
  const brews = [
    { ...BASE_BREW, id: 'b3', coffee_id: 'c2', brew_method: 'Espresso' as const },
    { ...BASE_BREW, id: 'b2', coffee_id: 'c1', brew_method: 'AeroPress' as const },
    { ...BASE_BREW, id: 'b1', coffee_id: 'c1', brew_method: 'Pour Over' as const },
  ];

  it('is how this coffee was brewed last (brews come newest first)', () => {
    expect(defaultMethod(brews, 'c1')).toBe('AeroPress');
  });

  it('is the latest brew of any coffee for a coffee not brewed yet', () => {
    expect(defaultMethod(brews, 'c9')).toBe('Espresso');
    expect(defaultMethod(brews, null)).toBe('Espresso');
  });

  it('is nothing before the first brew', () => {
    expect(defaultMethod([], 'c1')).toBeNull();
  });
});

describe('afterTimerHref and timerStart', () => {
  it('opens Log a Brew with the coffee, method and time', () => {
    const href = afterTimerHref({ coffeeId: 'c1', method: 'Pour Over', seconds: 185 });
    expect(href).toBe('/brew/new?coffee=c1&method=Pour%20Over&time=185');
  });

  it('opens Brew Again for a timer started from a past brew', () => {
    const href = afterTimerHref({ againId: 'b1', coffeeId: 'c1', method: 'AeroPress', seconds: 90 });
    expect(href).toBe('/brew/again/b1?coffee=c1&method=AeroPress&time=90');
  });

  it('leaves out what the timer does not know', () => {
    expect(afterTimerHref({ method: null, seconds: null })).toBe('/brew/new');
  });

  it('says when the brew is of a new coffee, so the form starts on one', () => {
    expect(afterTimerHref({ coffeeId: null, method: 'Espresso', seconds: 28 }))
      .toBe('/brew/new?coffee=new&method=Espresso&time=28');
    expect(timerStart({ coffee: 'new' })).toEqual({ coffee_id: null });
  });

  it("reads the form's starting values back from the link", () => {
    expect(timerStart({ coffee: 'c1', method: 'Pour Over', time: '185' })).toEqual({
      coffee_id: 'c1', brew_method: 'Pour Over', brew_time_s: 185,
    });
    expect(timerStart({})).toEqual({});
  });

  it('ignores a method or time a link made up', () => {
    expect(timerStart({ method: 'Siphon', time: '-3' })).toEqual({});
    expect(timerStart({ time: '1.5' })).toEqual({});
    expect(timerStart({ time: 'abc' })).toEqual({});
    expect(timerStart({ time: '0' })).toEqual({});
    expect(timerStart({ time: String(8 * 24 * 3600) })).toEqual({});
  });

  it('ignores a repeated parameter', () => {
    expect(timerStart({ coffee: ['c1', 'c2'], method: ['Espresso'] })).toEqual({});
  });
});

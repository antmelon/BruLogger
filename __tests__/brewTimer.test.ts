import {
  afterTimerHref, defaultMethod, elapsedMs, formatClock, nextStage, nextStageName, pauseTimer, READY,
  resumeTimer, stageRows, startTimer, timerSeconds, timerStart,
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
  it("starts with the method's first stage", () => {
    expect(startTimer(0, 'Pour Over').stages).toEqual([{ name: 'Bloom', at: 0 }]);
    expect(startTimer(0, 'Espresso').stages).toEqual([{ name: 'Pre-infusion', at: 0 }]);
  });

  it("goes through the method's stages, then numbers any more", () => {
    let t = startTimer(0, 'Pour Over');
    expect(nextStageName('Pour Over', t.stages)).toBe('Pour');
    t = nextStage(t, 45 * S, 'Pour Over');
    expect(nextStageName('Pour Over', t.stages)).toBe('Drawdown');
    t = nextStage(t, 120 * S, 'Pour Over');
    expect(nextStageName('Pour Over', t.stages)).toBe('Stage 4');
    expect(t.stages).toEqual([
      { name: 'Bloom', at: 0 }, { name: 'Pour', at: 45 * S }, { name: 'Drawdown', at: 120 * S },
    ]);
  });

  it('numbers the stages of a method without named ones', () => {
    const t = startTimer(0, 'Other');
    expect(t.stages).toEqual([{ name: 'Stage 1', at: 0 }]);
    expect(nextStageName('Other', t.stages)).toBe('Stage 2');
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

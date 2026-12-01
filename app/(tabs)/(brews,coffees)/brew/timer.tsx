import { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { BREW_METHODS, BrewMethod } from '../../../../types';
import { NO_BREWS, NO_COFFEES, useBrews, useCoffees } from '../../../../lib/brewQueries';
import { pickerCoffees } from '../../../../lib/coffeeStats';
import {
  afterTimerHref, defaultMethod, elapsedMs, formatClock, nextStage, pauseTimer, READY, resumeTimer,
  stageRows, startTimer, timerSeconds, upNext,
} from '../../../../lib/brewTimer';
import { durationLabel } from '../../../../lib/a11y';
import { colors } from '../../../../lib/theme';
import { FormSection, SelectPills, formStyles } from '../../../../components/FormFields';
import { CoffeePicker } from '../../../../components/brewForm/CoffeeSection';

const KEEP_AWAKE_TAG = 'brew-timer';

/**
 * The brew timer: a stopwatch that marks each stage as you tap it. Done opens Log a Brew (or Brew
 * Again, from a past brew) with the coffee, method and total time filled in. The timing itself is
 * lib/brewTimer.ts. `?coffee=<id>` starts on that coffee, `?again=<brew id>` from a past brew.
 */
export default function BrewTimerScreen() {
  const params = useLocalSearchParams<{ coffee?: string; again?: string }>();
  const router = useRouter();
  const { data: brews = NO_BREWS } = useBrews();
  const { data: coffees = NO_COFFEES, isPending: coffeesPending } = useCoffees();
  const pastBrew = params.again ? brews.find((b) => b.id === params.again) : undefined;

  // Like the brew form, the coffee and method are derived until picked, since brews load later.
  // Brew Again's coffee is skipped once that bag is finished (lib/form.ts brewAgainFrom).
  const startCoffee = params.coffee ?? (pastBrew && !pastBrew.coffee.finished_at ? pastBrew.coffee_id : undefined);
  const coffeeOptions = useMemo(() => pickerCoffees(coffees, brews, startCoffee), [coffees, brews, startCoffee]);
  const [pickedCoffee, setPickedCoffee] = useState<string | null | undefined>(undefined);
  // null is a new coffee; undefined (coffees still loading) leaves it to the form
  const coffeeId = pickedCoffee !== undefined
    ? pickedCoffee
    : startCoffee ?? (coffeesPending ? undefined : coffeeOptions[0]?.id ?? null);
  const [pickedMethod, setPickedMethod] = useState<BrewMethod | null>(null);
  const method = pickedMethod ?? pastBrew?.brew_method ?? defaultMethod(brews, coffeeId ?? null);

  const [timer, setTimer] = useState(READY);
  const [now, setNow] = useState(() => Date.now());
  const started = timer.status !== 'ready';

  // Redraw the clock while it runs. The time itself comes from timestamps, not these ticks.
  useEffect(() => {
    if (timer.status !== 'running') return;
    const tick = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(tick);
  }, [timer.status]);

  // Keep the screen on from Start until the timer is reset or left
  useEffect(() => {
    if (!started) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {}); // not every browser can
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [started]);

  function act(change: (now: number) => typeof timer) {
    const at = Date.now();
    setNow(at);
    setTimer(change(at));
  }

  function next(which: 'next' | 'moveOn') {
    const name = upNext(method, timer.stages)[which];
    act((at) => nextStage(timer, at, method, which));
    // Web and Android read the stage line out (aria-live); VoiceOver needs telling
    if (name && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(name);
  }

  function done() {
    const seconds = timerSeconds(timer, Date.now());
    router.replace(afterTimerHref({ againId: params.again, coffeeId, method, seconds }));
  }

  const elapsed = elapsedMs(timer, now);
  const rows = stageRows(timer, now);
  const current = rows[rows.length - 1]?.name;
  const coming = upNext(method, timer.stages);
  const coffeeName = coffeeId === null ? 'New coffee' : coffees.find((c) => c.id === coffeeId)?.name;

  return (
    <ScrollView style={formStyles.container} contentContainerStyle={formStyles.content}>
      {/* A swipe back mid-brew would lose the time */}
      <Stack.Screen options={{ gestureEnabled: !started }} />

      {started ? (
        <Text style={styles.summary}>{[coffeeName, method].filter(Boolean).join(' · ')}</Text>
      ) : null}

      <View style={formStyles.section}>
        <Text
          style={styles.clock}
          role="timer"
          aria-label={`Brew time: ${durationLabel(elapsed)}`}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatClock(elapsed)}
        </Text>
        <Text style={styles.stage} aria-live="polite">
          {timer.status === 'ready' ? `Starts with ${coming.next}` : timer.status === 'paused' ? `Paused: ${current}` : current}
        </Text>

        {timer.status === 'ready' ? (
          <TimerButton label="Start" spoken="Start the timer" onPress={() => act((at) => startTimer(at, method))} primary />
        ) : timer.status === 'running' ? (
          <>
            {coming.next ? (
              <TimerButton label={`Next: ${coming.next}`} spoken={`Next stage: ${coming.next}`} onPress={() => next('next')} primary />
            ) : (
              <TimerButton label="Done" spoken="Done: log this brew" onPress={done} primary />
            )}
            {/* After the last pour */}
            {coming.moveOn ? (
              <View style={[styles.row, styles.moveOn]}>
                <TimerButton label={coming.moveOn} spoken={`Next stage: ${coming.moveOn}`} onPress={() => next('moveOn')} />
              </View>
            ) : null}
            <View style={styles.row}>
              <TimerButton label="Pause" onPress={() => act((at) => pauseTimer(timer, at))} />
              {coming.next ? <TimerButton label="Done" spoken="Done: log this brew" onPress={done} /> : null}
            </View>
          </>
        ) : (
          <>
            <TimerButton label="Resume" onPress={() => act((at) => resumeTimer(timer, at))} primary />
            <View style={styles.row}>
              <TimerButton label="Reset" spoken="Reset the timer" onPress={() => setTimer(READY)} />
              <TimerButton label="Done" spoken="Done: log this brew" onPress={done} />
            </View>
          </>
        )}
        {!started ? (
          <Text style={styles.hint}>Tap Next at each stage. Done opens Log a Brew with the time filled in.</Text>
        ) : null}
      </View>

      {rows.length > 0 ? (
        <FormSection title="Stages">
          <View role="list">
            {rows.map((r, i) => (
              <View
                key={i}
                style={[styles.stageRow, i > 0 && styles.stageRowBorder]}
                role="listitem"
                accessible
                aria-label={`${r.name}: ${durationLabel(r.duration)}, from ${formatClock(r.start)}`}
              >
                <Text style={styles.stageName}>{r.name}</Text>
                <Text style={styles.stageStart}>{formatClock(r.start)}</Text>
                <Text style={styles.stageDuration}>{formatClock(r.duration)}</Text>
              </View>
            ))}
          </View>
        </FormSection>
      ) : null}

      {!started ? (
        <>
          <FormSection title="The Coffee">
            {coffeesPending ? (
              <ActivityIndicator color={colors.primary} style={styles.loading} aria-label="Loading your coffees" />
            ) : (
              <CoffeePicker coffees={coffeeOptions} value={coffeeId ?? null} onChange={setPickedCoffee} />
            )}
          </FormSection>
          <FormSection title="Method">
            <SelectPills options={BREW_METHODS} value={method} onChange={setPickedMethod} label="Brew Method" />
          </FormSection>
        </>
      ) : null}
    </ScrollView>
  );
}

function TimerButton({ label, spoken, onPress, primary }: {
  label: string;
  spoken?: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <TouchableOpacity
      style={primary ? [formStyles.submitButton, styles.primary] : styles.secondary}
      onPress={onPress}
      activeOpacity={0.85}
      role="button"
      aria-label={spoken ?? label}
    >
      <Text style={primary ? formStyles.submitText : styles.secondaryText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  summary: { fontSize: 15, fontWeight: '600', color: colors.textMedium, textAlign: 'center', marginBottom: 12 },
  clock: {
    fontSize: 64,
    fontWeight: '300',
    color: colors.textDark,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  stage: { fontSize: 17, fontWeight: '600', color: colors.primary, textAlign: 'center', marginBottom: 20 },
  primary: { marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12 },
  moveOn: { marginBottom: 12 },
  secondary: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 13, color: colors.textLight, textAlign: 'center', marginTop: 4 },
  loading: { paddingVertical: 12 },
  stageRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
  stageRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  stageName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.textDark },
  stageStart: { fontSize: 14, color: colors.textLight, fontVariant: ['tabular-nums'] },
  stageDuration: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textDark,
    fontVariant: ['tabular-nums'],
    minWidth: 48,
    textAlign: 'right',
  },
});

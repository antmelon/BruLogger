import { StyleProp, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../lib/theme';
import { TimerIcon } from './icons';

/**
 * Opens the brew timer (brew/timer), beside the button that logs a brew without it: on My Brews, a
 * coffee's screen and a brew's (Brew Again). `query` starts the timer on a coffee or a past brew.
 */
export default function StartTimerButton({ query, spoken, style }: {
  query?: string;
  spoken: string;
  style?: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={() => router.push(query ? `/brew/timer?${query}` : '/brew/timer')}
      activeOpacity={0.85}
      role="button"
      aria-label={spoken}
    >
      <TimerIcon size={18} color={colors.primary} strokeWidth={2} />
      <Text style={styles.text}>Start Timer</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: colors.surface,
  },
  text: { color: colors.primary, fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});

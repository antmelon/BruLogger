import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors } from '../lib/theme';

/** The whole screen while its data loads. */
export function LoadingScreen() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** The whole screen as one line of text, e.g. for a brew that failed to load or doesn't exist. */
export function MessageScreen({ message }: { message: string }) {
  return (
    <View style={styles.centered}>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  message: { color: colors.textMedium, fontSize: 16 },
});

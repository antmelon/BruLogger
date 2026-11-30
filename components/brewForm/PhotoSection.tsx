import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { usePhotoUrl } from '../../lib/brewQueries';
import { colors } from '../../lib/theme';
import { FormSection, formStyles } from '../FormFields';
import { ImageIcon } from '../icons';

interface PhotoSectionProps {
  /** A newly picked photo on this device, not uploaded yet */
  uri: string | null;
  /** The saved photo being kept (its storage path), shown through a signed link */
  path: string | null;
  onChoose: () => void;
  onRemove: () => void;
}

/** The brew's photo with Change and Remove, or a button to add one. */
export default function PhotoSection({ uri, path, onChoose, onRemove }: PhotoSectionProps) {
  const { data: savedUrl } = usePhotoUrl(uri ? null : path);

  return (
    <FormSection title="Photo">
      {uri || path ? (
        <View>
          <Image source={{ uri: uri ?? savedUrl ?? '' }} style={styles.preview} resizeMode="contain" alt="Photo of this brew" />
          <View style={styles.actions}>
            <TouchableOpacity onPress={onChoose} style={styles.action} activeOpacity={0.7} role="button" aria-label="Change photo">
              <Text style={styles.actionText}>Change</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onRemove}
              style={[styles.action, styles.actionRemove]}
              activeOpacity={0.7}
              role="button"
              aria-label="Remove photo"
            >
              <Text style={[styles.actionText, styles.actionRemoveText]}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={onChoose} style={formStyles.addButton} activeOpacity={0.7} role="button">
          <ImageIcon size={28} color={colors.textLight} />
          <Text style={formStyles.addButtonText}>Add a photo of your brew</Text>
        </TouchableOpacity>
      )}
    </FormSection>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', height: 200, borderRadius: 12, backgroundColor: colors.background },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  action: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  actionRemove: { borderColor: colors.error },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.textMedium },
  actionRemoveText: { color: colors.error },
});

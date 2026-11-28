import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatDexNumber } from '@/data/dex/format';
import type { DexEntry } from '@/data/dex/types';
import { PressableScale } from '@/shared/components/PressableScale';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { CardArtwork, useArtworkState } from './CardArtwork';
import { TypeChip, typeLabel } from './TypeChip';

export function cardAccessibilityLabel(entry: DexEntry, artworkFailed = false): string {
  const types = entry.types.map(typeLabel).join(' and ');
  const base = `${entry.name}, number ${entry.number}, ${types} type`;
  return artworkFailed ? `${base}, artwork unavailable` : base;
}

export interface PokemonCardProps {
  entry: DexEntry;
}

/**
 * One grid card (FR-002, FR-003, FR-006): official artwork, #0000 number, name and type chips on a
 * primary-type tint. Fixed height so recycling never shifts layout.
 */
export const PokemonCard = memo(function PokemonCard({ entry }: PokemonCardProps) {
  const { typeColors } = useAppTheme();
  const colors = typeColors[entry.types[0]];
  const artwork = useArtworkState(entry.number);

  return (
    <PressableScale
      testID={`pokemon-card-${entry.number}`}
      accessibilityRole="button"
      accessibilityLabel={cardAccessibilityLabel(entry, artwork.failed)}
      accessibilityHint={artwork.failed ? 'Double-tap to retry loading the artwork' : undefined}
      // Navigation to a detail screen arrives with feature 002; until then a press only gives
      // feedback, or retries failed artwork.
      onPress={artwork.failed ? artwork.retry : undefined}
      style={[styles.card, { backgroundColor: colors.cardTint }]}>
      <Text style={[styles.number, { color: colors.onCardText }]}>{formatDexNumber(entry.number)}</Text>
      <CardArtwork number={entry.number} name={entry.name} textColor={colors.onCardText} artwork={artwork} />
      <Text style={[styles.name, { color: colors.onCardText }]} numberOfLines={1} ellipsizeMode="tail">
        {entry.name}
      </Text>
      <View style={styles.chips}>
        {entry.types.map((t) => (
          <TypeChip key={t} type={t} />
        ))}
      </View>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: {
    height: tokens.layout.cardHeight,
    borderRadius: tokens.radius.lg,
    padding: tokens.spacing.md,
    gap: tokens.spacing.xs,
  },
  number: tokens.typography.caption,
  name: tokens.typography.title,
  chips: { flexDirection: 'row', gap: tokens.spacing.xs },
});

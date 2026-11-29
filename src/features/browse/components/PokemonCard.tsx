import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatDexNumber } from '@/data/dex/format';
import type { DexEntry } from '@/data/dex/types';
import { PressableScale } from '@/shared/components/PressableScale';
import { composite } from '@/theme/contrast';
import { scaledText } from '@/theme/scaled';
import { tokens } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { CardArtwork, useArtworkState } from './CardArtwork';
import { TypeChip, typeLabel } from './TypeChip';

export function cardAccessibilityLabel(entry: DexEntry, artworkFailed = false): string {
  const types = entry.types.map(typeLabel).join(' and ');
  const base = `${entry.name}, number ${entry.number}, ${types} type`;
  return artworkFailed ? `${base}, artwork unavailable` : base;
}

/** ", 2 evolutions" suffix for a stacked base card (contracts/ui-browse.md, FR-031). */
export function evolutionsLabel(count: number): string {
  return count === 1 ? ', 1 evolution' : `, ${count} evolutions`;
}

export interface PokemonCardProps {
  entry: DexEntry;
  /**
   * Base-only mode (US4): card tints of the next line members, drawn as up to two card edges under
   * this card. Empty or omitted for no stack hint.
   */
  stackTints?: readonly string[];
  /** Base-only mode: how many evolutions this base holds (for the accessibility label). */
  evolutions?: number;
  /** Base-only mode: open this card's evolution stack (research R17). */
  onOpenStack?: (entry: DexEntry) => void;
  /** Hidden while its evolution stack is open (the stack shows it instead). */
  hidden?: boolean;
  /** Evolution stack: its own testID (`line-card-{n}`), position suffix and tap action (FR-032). */
  testID?: string;
  labelSuffix?: string;
  onPress?: () => void;
  /** Render at `size` × the grid card's size (evolution stack, FR-032). Default 1. */
  size?: number;
  /** Show artwork without the fade-in (transition snapshots, T117). */
  instantArtwork?: boolean;
}

/**
 * One grid card (FR-002, FR-003, FR-006): official artwork, #0000 number, name and type chips on a
 * primary-type tint. Fixed height so recycling never shifts layout. In base-only mode a base card
 * with evolutions shows stacked edges beneath it and opens its evolution stack (FR-031).
 */
export const PokemonCard = memo(function PokemonCard({
  entry,
  stackTints,
  evolutions = 0,
  onOpenStack,
  hidden = false,
  testID,
  labelSuffix = '',
  onPress: onPressOverride,
  size = 1,
  instantArtwork = false,
}: PokemonCardProps) {
  const { typeColors, colors: palette } = useAppTheme();
  const colors = typeColors[entry.types[0]];
  const artwork = useArtworkState(entry.number);
  const stacked = (stackTints?.length ?? 0) > 0 && onOpenStack !== undefined;
  const openStack = () => onOpenStack?.(entry);
  const sized = useMemo(() => sizedStyles(size), [size]);

  // Navigation to a detail screen arrives with feature 002. Until then a press gives feedback,
  // retries failed artwork, or (base-only mode) opens the evolution stack.
  const onPress = artwork.failed ? artwork.retry : (onPressOverride ?? (stacked ? openStack : undefined));
  const label =
    cardAccessibilityLabel(entry, artwork.failed) + (stacked ? evolutionsLabel(evolutions) : '') + labelSuffix;
  const hint = artwork.failed
    ? 'Double-tap to retry loading the artwork'
    : stacked
      ? 'Shows its evolution line'
      : undefined;

  return (
    <View style={hidden && styles.hidden}>
      {stacked && (
        <View testID={`pokemon-card-${entry.number}-stack`} style={styles.stack} pointerEvents="none">
          {stackTints?.slice(0, 2).map((tint, i) => (
            <View
              key={i}
              style={[
                styles.edge,
                {
                  // Shaded darker per step so the edges read as underneath (T127).
                  backgroundColor: composite(palette.shade, (i + 1) * tokens.motion.stackDimStep, tint),
                  top: (i + 1) * tokens.layout.stackPeek,
                  left: (i + 1) * tokens.spacing.sm,
                  right: (i + 1) * tokens.spacing.sm,
                  zIndex: -i,
                },
              ]}
            />
          ))}
        </View>
      )}
      <PressableScale
        testID={testID ?? `pokemon-card-${entry.number}`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPress={onPress}
        style={[sized.card, { backgroundColor: colors.cardTint }]}>
        <Text style={[sized.number, { color: colors.onCardText }]}>{formatDexNumber(entry.number)}</Text>
        <CardArtwork number={entry.number} name={entry.name} artwork={artwork} fade={!instantArtwork} />
        <Text style={[sized.name, { color: colors.onCardText }]} numberOfLines={1} ellipsizeMode="tail">
          {entry.name}
        </Text>
        <View style={sized.chips}>
          {entry.types.map((t) => (
            <TypeChip key={t} type={t} size={size} />
          ))}
        </View>
      </PressableScale>
    </View>
  );
});

/** Card styles at `size` × the grid card (1 = the grid card itself). */
function sizedStyles(size: number) {
  return StyleSheet.create({
    card: {
      height: tokens.layout.cardHeight * size,
      borderRadius: tokens.radius.card * size,
      padding: tokens.spacing.md * size,
      gap: tokens.spacing.xs * size,
    },
    number: scaledText(tokens.typography.caption, size),
    name: scaledText(tokens.typography.title, size),
    chips: { flexDirection: 'row', gap: tokens.spacing.xs * size },
  });
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  stack: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  edge: {
    position: 'absolute',
    height: tokens.layout.cardHeight,
    borderRadius: tokens.radius.card,
  },
});

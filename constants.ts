import { TileValue, Domino } from './types';

export const DOT_COLORS: Record<number, string> = {
  0: 'transparent', // Blank
  1: '#3b82f6', // Blue
  2: '#22c55e', // Green
  3: '#ef4444', // Red
  4: '#a855f7', // Purple
  5: '#f59e0b', // Amber
  6: '#ec4899', // Pink (or Gold visually)
};

export const generateDeck = (): Domino[] => {
  const deck: Domino[] = [];
  let idCounter = 0;
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      deck.push({
        id: `tile-${idCounter++}`,
        left: i as TileValue,
        right: j as TileValue,
      });
    }
  }
  return deck;
};

export const shuffleDeck = (deck: Domino[]): Domino[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

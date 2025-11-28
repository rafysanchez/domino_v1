import { Domino, PlayedDomino, TileValue } from '../types';

export const getBoardEnds = (board: PlayedDomino[]): { left: TileValue | null, right: TileValue | null } => {
  if (board.length === 0) return { left: null, right: null };
  const first = board[0];
  const last = board[board.length - 1];
  return { left: first.left, right: last.right };
};

export const canPlayTile = (tile: Domino, boardEnds: { left: TileValue | null, right: TileValue | null }): boolean => {
  if (boardEnds.left === null) return true; // Board empty, any tile plays
  return (
    tile.left === boardEnds.left ||
    tile.right === boardEnds.left ||
    tile.left === boardEnds.right ||
    tile.right === boardEnds.right
  );
};

export const getPlayableTiles = (hand: Domino[], board: PlayedDomino[]): Domino[] => {
  const ends = getBoardEnds(board);
  return hand.filter(tile => canPlayTile(tile, ends));
};

export const calculateHandValue = (hand: Domino[]): number => {
  return hand.reduce((sum, tile) => sum + tile.left + tile.right, 0);
};

// AI Strategy: Simple Greedy + Heavy
// 1. Try to play doubles first if possible.
// 2. Play the heaviest tile (highest sum) to minimize points in hand if blocked later.
export const findBestMove = (hand: Domino[], board: PlayedDomino[]): { tile: Domino, side: 'left' | 'right' } | null => {
  const ends = getBoardEnds(board);
  const playable = getPlayableTiles(hand, board);

  if (playable.length === 0) return null;

  // Sort by weight (descending)
  playable.sort((a, b) => (b.left + b.right) - (a.left + a.right));

  // Determine where to play the chosen tile
  const bestTile = playable[0];
  
  // Board empty logic
  if (ends.left === null) return { tile: bestTile, side: 'left' }; // Start game

  // Preference logic:
  // If can play on both sides, check where it fits best? 
  // For this simple AI, we just pick valid side.
  
  const fitsLeft = bestTile.left === ends.left || bestTile.right === ends.left;
  const fitsRight = bestTile.left === ends.right || bestTile.right === ends.right;

  if (fitsLeft) return { tile: bestTile, side: 'left' };
  if (fitsRight) return { tile: bestTile, side: 'right' };
  
  return null; // Should not happen if playable is not empty
};

export const normalizeMove = (
    tile: Domino, 
    side: 'left' | 'right', 
    boardEnds: { left: TileValue | null, right: TileValue | null }
): PlayedDomino => {
    
    // Create a copy to modify
    let left = tile.left;
    let right = tile.right;
    const isDouble = left === right;

    if (boardEnds.left === null) {
        // First move. No rotation needed usually, just place it.
        return { ...tile, isDouble, left, right };
    }

    if (side === 'left') {
        // We are attaching to the existing Left End.
        // The tile's RIGHT side must match the Board's LEFT end.
        // If tile is [A|B] and board is [B|...], we want [A|B][B|...] -> New Left is A.
        // If tile.right === boardEnds.left, good.
        // If tile.left === boardEnds.left, we must flip: [B|A][B|...]
        
        if (tile.left === boardEnds.left) {
            // Flip
            left = tile.right;
            right = tile.left;
        }
    } else {
        // Attaching to Right End.
        // The tile's LEFT side must match Board's RIGHT end.
        // Board [...|A], tile [A|B] -> [...|A][A|B] -> New Right is B.
        // If tile.left === boardEnds.right, good.
        // If tile.right === boardEnds.right, flip -> [...|A][B|A]
        
        if (tile.right === boardEnds.right) {
            // Flip
            left = tile.right;
            right = tile.left;
        }
    }

    return { 
        id: tile.id,
        left, 
        right, 
        isDouble
    };
}

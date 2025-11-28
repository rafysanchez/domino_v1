export type TileValue = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Domino {
  id: string;
  left: TileValue;
  right: TileValue;
}

export interface PlayedDomino extends Domino {
  isDouble: boolean;
  rotated?: boolean; // If true, visually rotate 90 degrees (for doubles usually) or 180 for connection
}

export type PlayerType = 'human' | 'ai';

export enum GameStatus {
  LOBBY = 'LOBBY',
  PLAYING = 'PLAYING',
  FINISHED = 'FINISHED'
}

export interface GameState {
  deck: Domino[];
  humanHand: Domino[];
  aiHand: Domino[];
  board: PlayedDomino[];
  turn: PlayerType;
  status: GameStatus;
  winner: PlayerType | 'draw' | null;
  log: string[];
}

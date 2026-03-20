export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export type Action = 'fold' | 'check' | 'call' | 'bet' | 'raise';

export type Street = 'preflop' | 'flop' | 'turn' | 'river';

export type Position = 'UTG' | 'CO' | 'BTN' | 'SB' | 'BB';

export interface Player {
  id: string;
  name: string;
  stack: number;
  position: Position;
  isFolded: boolean;
  isUser: boolean;
  lastAction?: Action;
  lastAmount?: number;
}

export interface GameState {
  players: Player[];
  playerHoleCards: [Card, Card];
  board: Card[];
  pot: number;
  currentBet: number;
  activePlayerIndex: number;
  street: Street;
  history: { street: Street; actor: string; action: Action; amount?: number }[];
}

export interface GtoAdvice {
  bestAction: Action;
  bestAmount?: number;
  evaluation: 'excellent' | 'good' | 'mediocre' | 'blunder';
  explanation: string;
  strategy: { action: Action; frequency: number }[];
}

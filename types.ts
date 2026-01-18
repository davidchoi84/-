export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  QUIZ = 'QUIZ',
  GAMEOVER = 'GAMEOVER',
  CLEAR = 'CLEAR'
}

export interface QuizItem {
  q: string;
  options: string[];
  a: number;
  msg: string;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  dy: number;
  jumpPower: number;
  gravity: number;
  grounded: boolean;
}

export type ObstacleType = 'PYRAMID' | 'ROCK' | 'WOLF';

export interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
  markedForDeletion: boolean;
}

export interface Obstacle extends GameObject {
  type: ObstacleType;
  color: string;
}

export interface BonusItem extends GameObject {}

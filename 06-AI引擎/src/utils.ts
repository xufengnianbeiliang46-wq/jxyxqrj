import type { Color, Position } from "./types.js";

export const BOARD_WIDTH = 9;
export const BOARD_HEIGHT = 10;

export function oppositeColor(color: Color): Color {
  return color === "red" ? "black" : "red";
}

export function samePosition(a: Position, b: Position): boolean {
  return a.x === b.x && a.y === b.y;
}

export function isInsideBoard(position: Position): boolean {
  return position.x >= 0 && position.x < BOARD_WIDTH && position.y >= 0 && position.y < BOARD_HEIGHT;
}

export function isInsidePalace(position: Position, color: Color): boolean {
  const insideFiles = position.x >= 3 && position.x <= 5;
  const insideRanks = color === "red" ? position.y >= 7 && position.y <= 9 : position.y >= 0 && position.y <= 2;

  return insideFiles && insideRanks;
}

export function hasCrossedRiver(position: Position, color: Color): boolean {
  return color === "red" ? position.y <= 4 : position.y >= 5;
}

export function isOwnSideOfRiver(position: Position, color: Color): boolean {
  return color === "red" ? position.y >= 5 : position.y <= 4;
}

export function positionKey(position: Position): string {
  return `${position.x},${position.y}`;
}

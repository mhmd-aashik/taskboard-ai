import { POSITION_GAP } from '../constants/ordering.js';

const MIN_POSITION = -2147483648;
const MAX_POSITION = 2147483647;

export function calculatePosition(
  previous?: number,
  next?: number,
): number | null {
  let position: number;

  if (previous === undefined && next === undefined) {
    position = 0;
  } else if (previous === undefined) {
    position = next! - POSITION_GAP;
  } else if (next === undefined) {
    position = previous + POSITION_GAP;
  } else {
    if (next - previous <= 1) {
      return null;
    }

    position = Math.floor(previous + (next - previous) / 2);
  }

  if (position < MIN_POSITION || position > MAX_POSITION) {
    return null;
  }

  return position;
}

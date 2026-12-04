/** World units. The world is drawn bottom-anchored; y grows downward. */
export const FIT_TOP = 130; // world y that always fits on screen
export const FIT_BOTTOM = 545; // world y that sits just above the tray
export const MIN_VIEW_W = 480; // narrowest world width we ever show
export const HORIZON_Y = 470; // where far things (house, trees) stand
export const FEET_Y = 500; // where the characters stand

export const SNOW_X = 1700; // the snowman spot
export const MAN_START_X = 0;
export const MAN_END_X = SNOW_X - 125;
export const HOUSE_X = SNOW_X + 172;
export const SANTA_X = SNOW_X + 105;
export const ROLL_X = SNOW_X - 80;

export const BALL_R = [52, 40, 30] as const;
export const BALL_MIN_R = [16, 14, 12] as const;
export const BALL_TAPS = [5, 4, 4] as const;

export type ItemKind = "eyes" | "nose" | "hat" | "scarf";
export const ITEM_ORDER: readonly ItemKind[] = ["eyes", "nose", "hat", "scarf"];

export type Phase = "title" | "walk" | "roll" | "decorate" | "celebrate" | "done";

export interface GameState {
  phase: Phase;
  balls: number;
  rollTaps: number;
  rollNeed: number;
  items: ItemKind[];
  progress: number;
}

export const INITIAL_STATE: GameState = {
  phase: "title",
  balls: 0,
  rollTaps: 0,
  rollNeed: BALL_TAPS[0],
  items: [],
  progress: 0,
};

export const STAR_COLORS = ["#ffd23f", "#ff6fb5", "#3fd0ff", "#ff9f1c", "#8be36f", "#b88cff", "#ffffff"];

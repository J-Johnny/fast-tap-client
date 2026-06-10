// Game type enum used to distinguish FastTap mini games.
export enum GameType {
  // First game mode.
  Game1 = 1,

  // Second game mode.
  Game2 = 2,
}

// Base API URL for the local FastTap backend service.
export const API_BASE_URL = 'http://localhost:8081';

// Item type for the continue card.
export const ITEM_CONTINUE_CARD = 'continue_card';

// Item type for the hint card.
export const ITEM_HINT_CARD = 'hint_card';

// Item type for the double reward card.
export const ITEM_DOUBLE_CARD = 'double_card';

// Item type for the no-ad card.
export const ITEM_NO_AD_CARD = 'no_ad_card';

// Reward reason for daily rank rewards.
export const REASON_DAILY_RANK_REWARD = 'daily_rank_reward';

// Reward reason for watching rewarded ads.
export const REASON_AD_REWARD = 'ad_reward';

// Reward reason for sign-in rewards.
export const REASON_SIGN_IN_REWARD = 'sign_in_reward';

// Reward reason for task completion rewards.
export const REASON_TASK_REWARD = 'task_reward';

// Reward reason for level completion rewards.
export const REASON_LEVEL_REWARD = 'level_reward';

export const ACHIEVEMENTS = [
  {
    id: 'first_guess',
    order: 1,
    title: 'First Guess',
    description: 'Make your first guess',
    icon: 'lightbulb',
  },
  {
    id: 'first_game',
    order: 2,
    title: 'First Game',
    description: 'Finish a game',
    icon: 'sports_esports',
  },
  {
    id: 'progress_bar_skip',
    order: 3,
    title: 'Yes, You Can Click That',
    description: 'Skip using the progress bar',
    icon: 'touch_app',
  },
  {
    id: 'most_improved',
    order: 4,
    title: 'Most Improved',
    description: 'Improve a lifetime average',
    icon: 'trending_up',
  },
  {
    id: 'streak_bonus',
    order: 5,
    title: 'Bonus',
    description: 'Earn bonus points through a 3 round streak',
    icon: 'local_fire_department',
  },
  {
    id: 'api_quota_skip',
    order: 6,
    title: 'Hey, the API Has a Quota',
    description: 'Skip 3 rounds in a row without a guess',
    icon: 'fast_forward',
  },
  {
    id: 'cheap_binary',
    order: 7,
    title: 'Cheap',
    description: 'Play a round with binary search (and be correct)',
    icon: 'call_split',
  },
  {
    id: 'i_wish',
    order: 8,
    title: 'I Wish',
    description: 'Make a guess with all highest options',
    icon: 'diamond',
  },
  {
    id: 'rgb_border',
    order: 9,
    title: 'R, G, or B',
    description: 'Trigger a round start border trace color change',
    icon: 'palette',
  },
  {
    id: 'know_it_by_heart',
    order: 10,
    title: 'Know It by Heart',
    description: 'Retire a game',
    icon: 'favorite',
  },
]

export const ACHIEVEMENT_BY_ID = new Map(
  ACHIEVEMENTS.map((item) => [item.id, item])
)

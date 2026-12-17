# Spec Guesser

---

## Notes

- The base game is relatively simple.
- It is designed for users to learn to play simply by playing, with achievements to guide them.

> ***Some features are not immediately visible and requires playing and getting achievements to unlock.***
>
> ***To help with grading, the following commands will allow you to experience the features without playing for too long.***

---

## Console Commands - Case Insensitive

> - **To activate - Press Backtick (`` ` ``) - The Key Left of 1**
> - **Type in a command and press enter**
> - **Use Up and Down arrows to navigate command history (limit 10)**

| Command | Description |
| :--- | :--- |
| `Cheats` | Opens debug menu with correct answers |
| `Prefill` | Fills (overwrites) localStorage with some data <br/>(Locked Games & Lifetime Averages) <br/> (triggers a relevant achievement, but does not overwrite achievements) |
| `SetAffinity r` | Sets round start trace color to red, <br/>but if further guesses are made before next round start, <br/>the set color might change to something different |
| `SetAffinity g` | Green |
| `SetAffinity b` | Blue |
| `Achieve 5` | Grants the first 5 achievements |
| `Achieve 10` | Grants all achievements |
| `Achieve 0` | Resets achievements and active theme |
| `Clear` | Clears all localStorage data |

---

## Implemented Features

- 5, 10, & Infinite Round Modes (Visible)
- Casual, Normal, & Hard Difficulties (Visible)
- Minimum & Recommended Spec Tiers (Visible)
- 6-Phase Progressive Clue Reveal (Visible)
- Clickable Phase Progress Bar Skip (Visible)
- Interactive Media Filmstrip & Video Trailers (Visible)
- Searchable GPU Selector & Brand Filter Tabs (Visible)
- Cross-Brand Equivalent GPU Matching & Tooltip (Visible)
- Per-Spec Exact Match Lock-In (Visible)
- Assisted Slider & GPU Range Narrowing (Visible)
- Hardware Distance Accuracy Scoring (Visible)
- Decreasing Phase Step Deduction (Visible)
- Round Timer Deduction (Visible)
- 3-Round Streak Bonus (Visible)
- Partial Score Cash-Out on Round Skip (Visible)
- AI Phase 5 Game Facts (Visible)
- AI Wrong-Spec Snark Roasts (Visible)
- Phase 1/2 Game Retirement Vault (Visible)
- Per-Mode Lifetime Score Averages (Visible)
- Background 3-Game Queue Preloading (Visible)
- Mobile & Touch Responsive Layout (Visible)
- 10 Achievements & Toast Notifications (Visible)
- Pulsing Theme Unlock Breadcrumb Trail (Unlock)
- Christmas Theme Reskin & Dynamic Favicon (Unlock)
- Snow Theme, Accumulating Snowfall, & Dynamic Favicon (Unlock)
- Binary Search ASCII Binary Labels (Unlock)
- GPU Brand Affinity R/G/B Border Trace (Unlock)
- Backtick Developer Console & Command History (Hidden)

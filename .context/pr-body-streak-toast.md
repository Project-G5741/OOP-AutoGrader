## Summary
- Streak celebration toast (`Day X streak. +N points`) now fires only when **streak day count increases**, not when reward points jump from gacha cashback or other non-streak updates.
- Follow-up to merged gacha economy work (#210) so gacha rolls no longer trigger a misleading daily-streak toast.

## Test plan
- [ ] Complete or refresh streak normally — toast still appears when streak day advances.
- [ ] Spend gacha tickets / receive point cashback — points update without streak toast.
- [ ] Switch accounts and repeat — no cross-user toast bleed.
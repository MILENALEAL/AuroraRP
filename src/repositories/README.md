# Data architecture

The UI must never call `localStorage` or Supabase directly for domain data.
Use a repository from `src/repositories` instead.

Current flow:

`screen/component -> repository -> mock adapter (localStorage)`

Target production flow:

`screen/component -> repository -> Supabase adapter -> Postgres/RLS`

The repository contracts are intentionally domain-oriented so the future
Supabase implementation can replace the mock without changing screens.

## Planned domains

- `admissions`: whitelist letters, review decisions, interviews, admission history.
- `school`: subjects, classes/events, notices, teachers and future grades/attendance.
- `identity/access`: Discord identity, profile, house, staff role and permissions.
- `work`: applications for professor/moderation/lore-maker and their review history.

## Navigation architecture

The public shell uses the same `AppHotbar` on `/` and `/staff`.
Public sections are represented by `/?tab=...`, while `/staff` is the protected
team shell. This keeps links bookmarkable today and leaves room to turn each
section into a real route later without changing the visual navigation.

## Supabase rules to preserve later

- Never trust the role sent by the browser.
- Staff/Admin authorization must be enforced with database/RLS policies.
- Students may read public school content but cannot write it.
- Professors may manage only the school capabilities assigned to them.
- Staff may review admissions/work applications and manage school content.
- Admin may manage staff permissions and final admission/house assignment.
- Keep application history immutable rather than overwriting previous attempts.

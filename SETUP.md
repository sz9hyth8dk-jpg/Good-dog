# Good Boy — setup

This is the first working PWA scaffold. The UI is implemented; shared family data needs a Supabase project.

## 1. Create the shared database
1. Create a free project at https://supabase.com.
2. In Authentication → Providers, enable **Anonymous Sign-Ins**.
3. Open SQL Editor and run the contents of `supabase.sql`.
4. In Project Settings → API, copy the Project URL and anon/public key.
5. Copy `.env.example` to `.env` and fill in those two values.

## 2. Run locally

```bash
npm install
npm run dev
```

## 3. Build and publish

```bash
npm run build
```

Publish the generated `dist/` folder on a static host such as Vercel or Netlify, and add the same environment variables in the host's project settings.

## Important account model note

Family members create a profile with a display name and avatar. There is no email or password. The app uses Supabase anonymous authentication behind the scenes so it can write to a shared database. The selected family profile is remembered on each device. This is a convenience-based family tracker, not identity verification: anyone with the app link can create a profile or select an existing one. For a private household app, share the link only with family.

## Current MVP behaviour

- One meal record per meal slot and one walk record per walk slot per day.
- The time is recorded automatically when Confirm is pressed.
- The currently selected family profile is attached to each activity.
- Notes are optional.
- Activity and profile changes sync through Supabase Realtime.
- The History tab shows recorded activities grouped by date.

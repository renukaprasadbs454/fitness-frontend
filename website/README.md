# FitNerve website

The public website for FitNerve: home, services, plans, about, contact and policies. It is a separate Next.js site and shares nothing with the mobile app in the folder above.

## Run it

Needs Node 20.9 or newer.

```bash
cd website
npm install
npm run dev
```

Then open http://localhost:3000.

## Before launch

Everything the founders may need to change is in [`lib/site.ts`](lib/site.ts): company details, founders, trainers, prices, session packs and the refund rule.

A value set to `null` shows a yellow "To add" label on the site. While any are left, the site also asks search engines not to list it.

```bash
npm run check:launch   # lists what is still missing
```

- Keep plan names and prices the same as **Memberships** in the admin panel. They are not read from it automatically.
- Have the privacy policy, terms and refund policy reviewed before launch.
- The photos in `public/img` are cropped from the app's workout covers. Confirm you may use them on a public website.

## Deploy on Vercel

Create a new Vercel project from this repository, separate from the app's own project.

| Setting | Value |
|---|---|
| Root Directory | `website` |
| Framework Preset | Next.js |
| Build, output and install commands | Leave as they are |
| Environment variables | None |

## Where things are

- `lib/site.ts`: company details and prices
- `lib/content.ts`: services, programmes, steps and questions
- `components/NerveRunner.tsx`: the runner on the home page
- `components/Motion.tsx`: scroll and pointer effects, all off when a visitor asks for reduced motion
- `components/Phone.tsx`: the drawn app screens

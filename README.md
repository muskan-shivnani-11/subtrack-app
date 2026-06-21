# SubTrack

SubTrack is a mobile subscription tracker built with Expo and React Native. It lets you store subscriptions locally, see your monthly spend in a chosen global currency, and schedule reminders for renewals and trial endings.

The repo contains:

- `subtrack/`: the Expo mobile app
- `subtrack-backend/`: a small backend endpoint for AI-powered "Magic Add" parsing with Gemini

## Features

- Track recurring subscriptions with amount, currency, billing cycle, notes, and reminders
- Store data locally with SQLite
- Show a monthly spend total with currency conversion across USD, INR, GBP, and EUR
- Schedule renewal reminders and trial-ending notifications
- Add subscriptions manually or by describing them in plain English with "Magic Add"

## Tech Stack

- Expo
- React Native
- Expo Router
- Expo SQLite
- Expo Notifications
- Vercel serverless API
- Google Gemini API

## Project Structure

```text
subtrack-app/
├── README.md
├── .gitignore
├── subtrack/
│   ├── app/
│   ├── components/
│   ├── utils/
│   └── package.json
└── subtrack-backend/
    ├── api/gemini.js
    └── package.json
```

## Prerequisites

- Node.js 18+
- npm
- Expo Go or an iOS/Android simulator
- A Gemini API key if you want to use "Magic Add"

## Frontend Setup

```bash
cd subtrack
npm install
npm start
```

Useful commands:

```bash
npm run ios
npm run android
npm run web
```

## Backend Setup

The backend currently exposes one endpoint at `/api/gemini` and is intended to run as a Vercel serverless function.

Install dependencies:

```bash
cd subtrack-backend
npm install
```

Set the required environment variable:

```bash
GEMINI_API_KEY=your_key_here
```

Optional:

```bash
GEMINI_MODEL=gemini-2.5-flash
```

## Magic Add

The mobile app includes a "Magic Add" input that sends natural-language text to the backend and expects structured subscription data in return.

Examples:

- `Netflix for $15/month`
- `Spotify trial for 3 months`
- `Notion yearly plan for €96`

In development, the app tries to reach the backend on port `3000` using the current Expo host machine. In production, `subtrack/components/MagicAdd.tsx` should point to your deployed backend URL.

## Notifications

The app schedules local reminders using Expo Notifications:

- Trial reminders at 7, 5, 3, 2, 1, and 0 days before the end date
- Renewal reminders based on the `remindDaysBefore` field for normal subscriptions

## Data Storage

Subscriptions and app settings are stored locally in SQLite in `subtrack.db`. The app currently creates:

- `subscriptions`
- `app_settings`

## Publishing This Repo

After reviewing the files, create the initial commit and push:

```bash
git add .
git commit -m "Initial commit"
gh auth login -h github.com
gh repo create subtrack-app --public --source=. --remote=origin --push
```

Use `--private` instead of `--public` if you do not want the repo visible publicly.

## Notes

- `subtrack-backend/node_modules/` is ignored at the repo root and should not be committed.
- The backend package does not currently define a local dev script.
- The Expo starter README inside `subtrack/README.md` is still present and can be replaced later if you want a more app-specific one there too.

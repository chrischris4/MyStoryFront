# Flun — AI-illustrated stories for kids

> A mobile app that turns a child and their favorite characters into the heroes of a fully illustrated story, generated in under two minutes. Available in French and English.

[![Google Play](https://img.shields.io/badge/Google_Play-Download-414141?logo=googleplay)](https://play.google.com/store/apps/details?id=com.flun.app)
![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react)
![Expo](https://img.shields.io/badge/Expo-SDK_54-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)

<!-- 🎬 Demo video: drag & drop flun-demo.mp4 here when editing this file on github.com -->

<p align="center">
  <img src="docs/screenshots/reader.jpg" width="800" alt="Full-screen story reader" />
</p>

<p align="center">
  <img src="docs/screenshots/home.jpg" width="180" alt="Home" />
  <img src="docs/screenshots/character.jpg" width="180" alt="Character creation" />
  <img src="docs/screenshots/create.jpg" width="180" alt="Story options" />
  <img src="docs/screenshots/story.jpg" width="180" alt="Story page" />
  <img src="docs/screenshots/night.jpg" width="180" alt="Night mode" />
</p>

**Backend repository:** [MyStoryBack](https://github.com/chrischris4/MyStoryBack) (NestJS · PostgreSQL · Prisma)

---

## What it does

1. **Create characters**: a child, a pet or a cuddly toy, described by appearance (age, hair, eyes, clothing, animal type…).
2. **Describe a story idea**, then pick a visual style (classic, watercolor, manga), an age group and a number of pages.
3. **AI writes and illustrates the story** in the background. The user gets a push notification when it is ready.
4. **Read it full screen** with background music, share it with family groups or publish it to the community feed.

## Highlights

- **Shipped to production**: published on Google Play, with real users, in-app purchases and subscriptions.
- **End-to-end ownership**: mobile app, REST API, database, cloud storage, CI build pipeline and store releases.
- **Consistent characters across pages**: character descriptions and seeds are reused on every illustration.
- **Asynchronous generation**: story creation returns immediately; the app polls the status and gets notified on completion or failure, and coins are refunded automatically if generation fails.
- **Monetization**: StoryCoins (consumable packs) and three subscription tiers through Google Play Billing.

---

## Features

| Area | Details |
|---|---|
| Story creation | Custom prompt, 1–12 pages, 3 visual styles, 4 age groups, multi-character stories |
| Characters | Human or animal characters with detailed visual attributes, reusable across stories |
| Reader | Full-screen reader, page navigation, background music, brightness and frame settings |
| Social | Family/friends groups with invitations, public feed, favorites, reporting |
| Gamification | Challenges and badges; coins earned by sharing stories |
| Notifications | Push notifications (story ready/failed, invitations, coins credited), in-app notification center with unread badge, user settings |
| Monetization | Coin packs and subscriptions (Google Play Billing via `react-native-iap`) |
| Auth | Email/password with JWT access and refresh tokens, Google Sign-In |
| i18n | French and English (i18next), including localized push notifications |
| Voice narration *(in progress)* | Read-aloud with a narrator voice or a distinct voice per character (Fish Audio TTS) |

---

## Architecture

```mermaid
flowchart LR
    App["📱 Flun app<br/>React Native / Expo"] -->|REST + JWT| API["NestJS API<br/>(Railway)"]
    API --> DB[("PostgreSQL<br/>Prisma")]
    API -->|story text| OpenAI["OpenAI<br/>GPT-4o-mini"]
    API -->|illustrations| Replicate["Replicate<br/>Flux"]
    API -->|images & audio| R2["Cloudflare R2"]
    API -->|push| Expo["Expo Push API"]
    App -->|purchases| Play["Google Play Billing"]
    API -->|receipt validation| Play
```

---

## Tech stack

| Category | Technology |
|---|---|
| Framework | React Native 0.81, Expo SDK 54 |
| Language | TypeScript (strict) |
| Styling | NativeWind (Tailwind CSS) |
| Server state | TanStack Query v5 |
| Client state | Zustand, React Context |
| Navigation | React Navigation (native stack + bottom tabs) |
| Forms | Formik + Yup |
| Media | expo-audio, Lottie, Reanimated |
| Notifications | expo-notifications |
| Payments | react-native-iap (Google Play Billing) |
| i18n | i18next (FR / EN) |
| CI / Build | EAS Build run in GitHub Actions, producing a release `.aab` |

---

## Project structure

```
src/
├── components/     # Reusable UI (story reader, modals, pickers…)
├── context/        # Auth, theme, sound providers
├── hooks/          # Data hooks (React Query) and feature logic
├── i18n/           # FR / EN translations
├── navigation/     # Stack and tab navigators, navigation ref
├── screens/        # App screens
├── services/       # API client
├── store/          # Zustand stores
└── types.ts        # Shared types
```

---

## Getting started

```bash
npm install
# create a .env file with the variables below
npx expo start
```

```env
EXPO_PUBLIC_API_BASE_URL=https://your-api-url.com
EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB=...
EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS=...
EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID=...
```

Native modules (in-app purchases, Google Sign-In) require a development build:

```bash
npx expo run:android
```

## Production build

Android builds run in GitHub Actions (`.github/workflows/build-android.yml`) with EAS Build and produce a signed `.aab` artifact, which is uploaded to the Play Console.

```bash
eas build --platform android --profile production
```

---

## License

Private project. All rights reserved.

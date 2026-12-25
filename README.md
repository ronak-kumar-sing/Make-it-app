# Make-it

[![CI](https://github.com/ronak-kumar-sing/Make-it-app/actions/workflows/ci.yml/badge.svg)](https://github.com/ronak-kumar-sing/Make-it-app/actions/workflows/ci.yml)

A study planner for students: tasks, exams, a Pomodoro timer and study streaks in one app, built with React Native and Expo. Everything is stored on the device. AI study notes are optional and use your own Gemini API key.

Built by [Ronak Kumar Singh](https://github.com/ronak-kumar-sing).

| Dashboard | Tasks | Focus timer | Streaks |
| --- | --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Task list](docs/screenshots/tasks.png) | ![Focus timer](docs/screenshots/timer.png) | ![Study streaks](docs/screenshots/streaks.png) |

Screenshots are from the web build with sample data.

## Features

- **Tasks** with subject, priority, due date and time, progress, filters and archiving.
- **Reminders** for tasks and exams, as local notifications.
- **Focus timer** with short and long breaks. It stores the end time, so it stays correct after the app has been closed.
- **Streaks and analytics:** a daily study goal, a calendar of study days and charts by day, subject and hour.
- **Exams** with a countdown, and **resources** for notes, files and links.
- **Achievements** for streaks, study time, tasks and focus sessions.
- **AI study notes and flashcards** from a topic you type (Gemini).
- **Backup** to a JSON file and restore from it.
- Light and dark themes.

## Run it

You need Node.js 22 and npm.

```bash
git clone https://github.com/ronak-kumar-sing/Make-it-app.git
cd Make-it-app
npm ci
npm run web       # in a browser
npm run android   # on a device or emulator (needs Android Studio and JDK 17)
```

On the web, reminders are off and the API key is forgotten on reload.

### AI features (optional)

Create a key in [Google AI Studio](https://aistudio.google.com/apikey), then enter it in the app under **Settings > AI Features**. It is kept in the device's secure storage and is not part of backups. The topic you type is sent to Google.

While developing you can use a file instead:

```bash
cp .env.example .env.local
# .env.local
EXPO_PUBLIC_GEMINI_API_KEY=your-gemini-api-key
```

Release builds ignore this variable, so your key is not shipped inside an APK.

## Check it

```bash
npm run typecheck
npm run lint
npm test
```

CI runs these three, a web export and an Android release build on every pull request.

## Get an APK

Open a successful run under [Actions](https://github.com/ronak-kumar-sing/Make-it-app/actions/workflows/ci.yml) and download the `make-it-apk` artifact (you need to be signed in to GitHub). The APK is for 64-bit devices and is signed with the Android debug key, which is fine for trying it out but not for the Play Store.

## Layout

```
app/               Expo Router entry: providers and navigators
src/screens/       One file per screen
src/state/         Data types, reducer, storage and backup format
src/timer/         Timer logic
src/services/      Gemini, reminders, files and the API key
__tests__/         Jest tests
```

The `android/` and `ios/` projects are not committed. Expo generates them from `app.json` (`npm run android` does it for you, or run `npx expo prebuild`).

## Not yet verified

- Reminders, the timer alert and file attachments on a physical phone.
- AI requests against the live Gemini API (tests use a fake server).
- iOS: no iOS build has been made.

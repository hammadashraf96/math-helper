<div align="center">

<p align="center"><img src="docs/banner.webp" alt="Math Helper: snap a math problem, get a step-by-step solution" width="100%"></p>

**Snap a photo of any math problem — get instant AI-powered solutions.**

[![Preview](https://img.shields.io/badge/Live%20Preview-GitHub%20Pages-6C63FF?style=for-the-badge&logo=github)](https://hammadashraf96.github.io/math-helper/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?style=for-the-badge&logo=react)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?style=for-the-badge&logo=expo)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Claude](https://img.shields.io/badge/Claude-API-D97757?style=for-the-badge&logo=anthropic)](https://platform.claude.com/)

</div>

---

## ✨ Features

- **📸 Scan & Solve** — Take a photo or upload any math problem (handwritten or printed). AI returns step-by-step solutions with difficulty ratings (Easy / Medium / Hard / Advanced).
- **📚 Structured Lessons** — Browse a full curriculum from Elementary to Advanced college math — Algebra, Geometry, Calculus, Statistics, Trigonometry, and more.
- **🧩 Practice Quizzes (in progress)** — The screen for picking a category and a difficulty is there. The questions aren't yet, and the scores and streak on it are examples.
- **🔖 Save & Revisit** — Save scanned problems to your personal library and track stats: scans saved, problems solved, topics covered.
- **⚙️ Settings** — Customize your experience with app preferences.

---

## 🔁 How it works

```mermaid
flowchart LR
    A["📸 Photo or upload<br/>handwritten or printed"] --> B["🧠 Claude vision<br/>reads the problem"]
    B --> C["🪜 Step-by-step solution<br/>+ difficulty rating"]
    C --> D[("🔖 Saved library<br/>AsyncStorage")]
```

---

## 📱 App Preview

> **[👉 View the live preview here](https://hammadashraf96.github.io/math-helper/)**

<div align="center">
  <img src="img/app-dashboard.webp" alt="Dashboard" width="240" /> <img src="img/app-learn.webp" alt="Learn" width="240" /> <img src="img/app-quiz.webp" alt="Quiz" width="240" />
</div>

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| React Native 0.81 | Core mobile framework |
| Expo 54 + Expo Router | App bundling & file-based navigation |
| TypeScript | Type safety |
| Claude API | AI math analysis from photos |
| AsyncStorage | Persistent local storage for saved scans |
| Expo Image Picker | Camera & gallery access |
| Expo Vector Icons | UI icons |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- A Claude API key from the [Claude Console](https://platform.claude.com/), kept on the server, never in the app
- Expo Go app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Installation

The app never holds the Claude key. It sends each photo or lesson topic to a small server function
(`netlify/functions/math.mts`) that holds the key, builds one of two fixed requests, caps their size
and limits how often each address can ask.

```bash
# 1. Clone the repository
git clone https://github.com/hammadashraf96/math-helper.git
cd math-helper

# 2. Install dependencies
npm install

# 3. Run the server function locally with your key (Netlify CLI)
ANTHROPIC_API_KEY=your_key_here npx netlify dev --port 8888

# 4. In another terminal, point the app at it and start the dev server
# (on a phone, use your computer's address on the Wi-Fi instead of localhost)
echo "EXPO_PUBLIC_API_URL=http://localhost:8888" > .env
npm start
```

To publish, deploy this repository on Netlify (it reads `netlify.toml`), add `ANTHROPIC_API_KEY` under
**Site configuration → Environment variables**, and set `EXPO_PUBLIC_API_URL` to the site's address when you build the app.
A web build served from another address also needs that address in `ALLOWED_ORIGIN`.

`npm test` bundles the function and checks its guards with the Claude API faked (no key needed).
`node --test test/solve.test.mjs test/layout.test.mjs test/read.test.mjs` checks the website's solver, rods and handwriting reader.

Then scan the QR code with your phone's camera (iOS) or the Expo Go app (Android).

### Run on specific platforms

```bash
npm run android   # Android emulator / device
npm run ios       # iOS simulator (macOS only)
npm run web       # Browser
```

---

## 📂 Project Structure

```
math-helper/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx       # Dashboard — scan & recent saves
│   │   ├── learn.tsx       # Structured curriculum browser
│   │   ├── quiz.tsx        # Practice quizzes
│   │   ├── saved.tsx       # Saved problem library
│   │   └── settings.tsx    # App settings
│   └── _layout.tsx
├── components/
│   ├── LessonViewer.tsx    # Lesson content renderer
│   └── MathResults.tsx     # AI result display
├── constants/
│   ├── Colors.ts           # App color palette
│   ├── MockData.ts         # Quiz & user mock data
│   └── lessonData/         # Curriculum content by level
├── services/
│   ├── claude.ts           # Claude API client
│   ├── mathImage.ts        # Photo analysis
│   └── lessons.ts          # Lesson service helpers
├── store/
│   └── savedProblems.tsx   # AsyncStorage state for saved scans
└── *.html, site/           # The website
```

---

## 🌐 GitHub Pages Setup

To enable the live preview page, go to your repository **Settings → Pages**, set the source to the `main` branch and `/ (root)` folder, and save. Your preview will be live at:

```
https://hammadashraf96.github.io/math-helper/
```

---

## 📄 License

© 2026 Hammad Ashraf. Free for a person or freelancer (paid work included), a company of 3 people or fewer, and a nonprofit. A company of 4 or more needs a license: $25 a month for each person who uses it, no minimum. [Write to buy one](https://hammadashraf96.github.io/#contact). The full terms are in [LICENSE](LICENSE). Copies released earlier under the MIT License stay under it.

## Credits

The website (the `.html` pages and `site/`) is my own design, drawings and code: the painted rods, the equation
solver, the animation and the handwriting reader. It uses these, under their own licenses:

- Fonts: [National Park](https://fonts.google.com/specimen/National+Park) and [STIX Two Text](https://fonts.google.com/specimen/STIX+Two+Text), both SIL Open Font License (texts in `site/fonts/`)
- The reader learned its digits from the [MNIST](https://en.wikipedia.org/wiki/MNIST_database) collection of handwritten digits (LeCun, Cortes and Burges). The x, the signs and the brackets were learned from strokes made for this project

The app is built with React Native, Expo, KaTeX and the Claude API; the full list is in `package.json`.

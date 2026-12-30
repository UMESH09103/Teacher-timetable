# Vidyamandir Rajapur — React Native (Expo) Mobile App

Phase 1 mobile app built with **Expo SDK 53 + Expo Router** connecting directly to your existing **Express + MongoDB backend** (`backend/`).

## What's Included (Phase 1)
- **Animated Login Screen** (`app/login.jsx`) with school campus background, emblem float animation, error shake, password eye toggle, help tip, and Marathi / English switcher.
- **Secure JWT Auth** (`src/context/AuthContext.jsx` + `src/services/api.js`) using `expo-secure-store`.
- **Teacher Bottom Tabs** (`app/(teacher)/`):
  - **Home**: Greeting hero, live today/weekly lecture counts, quick actions, and today's schedule.
  - **Timetable**: Day-wise selector (`Mon`–`Sat`) with Saturday morning timing support and pull-to-refresh.
  - **Attendance**: Live class category strength overview fetched from `/category-strength/my-class`.
  - **More**: Profile, language switcher, logout, and Phase 2 module list.
- **Principal Bottom Tabs** (`app/(principal)/`):
  - **Dashboard**: School-wide grand total, active classes, and category breakdown from `/category-strength/all`.
  - **More**: Admin profile, language switcher, logout, and Phase 3 module list.

## 1. Setup & Run Locally (Expo Go)
```powershell
cd mobile
copy .env.example .env
# Edit .env and set EXPO_PUBLIC_API_URL to your deployed Vercel URL
# Example: EXPO_PUBLIC_API_URL=https://your-app.vercel.app/api

npm install
npx expo start
```
Scan the QR code with the **Expo Go** app on your Android phone (or press `a` for Android emulator).

## 2. Build Installable Android `.apk` (for Teachers' Phones)
```powershell
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
EAS will build and give you a direct download link for the `.apk` file to share with teachers on WhatsApp.

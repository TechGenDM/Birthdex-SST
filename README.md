# 🎂 Birthdex | SST

A birthday management and tracking web application built for the **End-Term Project** at SST. Birthdex allows students, faculty, and administrators to easily browse upcoming birthdays, search by name or year, and get timely reminders — all powered by a real-time Firebase backend.

---

## 📌 Problem Statement

Managing and remembering the birthdays of hundreds of students across multiple years is a challenge for any institution. Birthdex solves this by providing a centralized, searchable, and visually engaging birthday directory — accessible publicly for browsing and privately for management through an admin panel.

---

## ✨ Features

- 🎉 **Live Birthday Feed** — Browse all student birthdays, sorted by proximity to today
- 🔍 **Smart Search** — Search by name instantly; press `/` to focus the search bar from anywhere
- 📅 **View Filters** — Filter by Today, This Week, This Month, or All
- 🎓 **Year Filters** — Narrow results to 1st, 2nd, 3rd, or 4th Year students
- 🏆 **Next Celebration Card** — Always shows the nearest upcoming birthday at a glance
- 🎊 **Confetti Animation** — Automatically fires for students whose birthday is today
- 📊 **Birthday Insights Modal** — Bar chart of birthdays per month, most popular month, and shared birthday count
- 🔐 **Secure Admin Panel** — Firebase Authentication-protected CRUD interface
- ➕ **Add / Edit / Delete** students directly from the admin panel
- 📱 **Fully Responsive** — Works on mobile, tablet, and desktop
- ⚡ **Fast Pagination** — 12 students per page with smooth navigation

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **React 19** + **Vite** | Frontend framework & build tool |
| **Firebase Auth** | Admin authentication |
| **Cloud Firestore** | Real-time NoSQL database |
| **Tailwind CSS v3** | Utility-first styling |
| **Chart.js** + **react-chartjs-2** | Birthday statistics bar chart |
| **canvas-confetti** | Birthday confetti animation |
| **React Router v7** | Client-side routing |
| **firebase-admin** | Server-side data upload script |

---

## ⚙️ Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd Birthdex
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create a Firebase project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project
   - Enable **Firestore Database** (start in test mode or configure rules)
   - Enable **Authentication** → Email/Password provider
   - Create an admin user in Authentication → Users

4. **Configure environment variables**
   - Copy `.env` and fill in your Firebase config values:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

5. **Create Firestore Composite Index**
   - Run the dev server (`npm run dev`) and visit the home page
   - Firestore will log an error with a direct link to auto-create the required composite index for `dobMonth` + `dobDay`
   - Click the link and wait ~1 minute for the index to build

6. **Start the development server**
   ```bash
   npm run dev
   ```

---

## 📤 How to Upload Data

The `data.json` file in the project root contains all student records. To upload them to Firestore:

1. Go to **Firebase Console → Project Settings → Service Accounts**
2. Click **Generate new private key** and download the file
3. Rename the file to `serviceAccountKey.json` and place it in the **project root**
4. Run the upload script:
   ```bash
   npm run upload
   ```
5. ✅ The script will batch-upload all students (499 per batch) and log progress
6. 🗑️ **Delete `serviceAccountKey.json`** after uploading — it's already in `.gitignore`

> ⚠️ Run this script **only once**. Re-running it will create duplicate records.

---

## 🚀 Deployment (Vercel)

1. Push your project to a GitHub repository

2. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import your repo

3. Set the following **Environment Variables** in Vercel project settings:
   ```
   VITE_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN
   VITE_FIREBASE_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID
   VITE_FIREBASE_APP_ID
   ```

4. Deploy — the `vercel.json` rewrite config is already included so React Router routes work correctly after deployment

---

## 📁 Project Structure

```
Birthdex/
├── public/
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx
│   ├── config/
│   │   └── firebase.js
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── hooks/
│   │   └── useAuth.js
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── AdminPanel.jsx
│   │   └── NotFound.jsx
│   ├── scripts/
│   │   └── uploadData.cjs
│   ├── App.jsx
│   └── main.jsx
├── data.json
├── vercel.json
├── .env
└── package.json
```

---

*© Birthdex | SST. Built for End-Term Project.*

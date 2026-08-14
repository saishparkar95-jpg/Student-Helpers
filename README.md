# 🎓 StudentsHelper — Micro-Help Network

> A student-powered platform connecting nearby peers for instant academic, technical, and day-to-day campus assistance.

---

## 🌟 Overview

**StudentsHelper** connects students who need quick help (notes, tutoring, hardware assistance, campus guidance) with fellow students nearby who have the required skills.

---

## 📁 Repository Structure

```
├── .vscode/               # Workspace editor settings
├── backend/               # SQL schemas and database migrations
│   ├── final_migration.sql
│   └── README.md
├── docs/                  # Project documentation & screenshots
│   └── screenshots/
├── frontend/              # Web application client files
│   ├── css/               # UI stylesheets & themes
│   ├── js/                # Client logic, Supabase auth, PWA Service Worker
│   ├── icon-192.svg       # App icons
│   ├── manifest.json      # Progressive Web App manifest
│   ├── index.html         # Landing page
│   ├── login.html         # User authentication
│   ├── register.html      # Account creation & skills onboarding
│   ├── dashboard.html     # Main student dashboard
│   ├── request-help.html  # Help request creation
│   ├── help-others.html   # Smart skill-matched requests
│   ├── map.html           # Interactive Leaflet map of nearby requests
│   ├── analytics.html     # Analytics and insights
│   ├── chat.html          # Real-time messaging
│   └── profile.html       # Student profile & stats
├── scripts/               # Helper utilities & scripts
├── .gitignore             # Git ignore configuration
└── README.md              # Project documentation
```

---

## ✨ Features

- 🎯 **Smart Match System**: Match requests with peers based on skill tags (Math, Coding, Notes, Tutoring, etc.).
- 📍 **Location-Based Map**: Discover nearby help requests on an interactive Leaflet map.
- 💬 **Real-Time Chat**: Direct messaging between requester and helper.
- 📱 **Progressive Web App (PWA)**: Installable on mobile and desktop with offline support.
- 📊 **Analytics Dashboard**: Live insights, trends, and leaderboard using Chart.js.
- 🔒 **Trust & Verification**: Verified badges and peer review system.

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/saishparkar95-jpg/Student-Helpers.git
cd Student-Helpers
```

### 2. Run the frontend
Open `frontend/index.html` in your browser or serve it locally using any static web server:
```bash
npx serve frontend
```

### 3. Database Setup (Supabase)
1. Set up a Supabase project at [supabase.com](https://supabase.com).
2. Execute `backend/final_migration.sql` in the Supabase SQL Editor.
3. Configure your API keys in `frontend/js/supabase.js`.

---

## 📄 License
This project is open-source under the MIT License.

# Fitwise AI Gym Planning & Assistant — Setup Guide 🚀

Fitwise is an AI-powered gym workout and diet planning assistant designed for gyms and fitness facilities with automated lead notification email delivery via **Nodemailer with Gmail SMTP** and zero persistent database overhead.

---

## 🏗️ Architecture

```
User Browser
    │ (Port 5173)
    ▼
React 19 + Tailwind CSS Frontend
    │ (Interactive Form Intake, Multilingual UI, 1-Click Print & PDF View)
    │
    ▼ Proxy /api
Node.js + Express API Backend (Port 5000)
    │ (Stateless — Zero Database Storage)
    ├── Google Gemini AI Engine (Plan Generation)
    └── Nodemailer SMTP Engine (Automatic Lead Notification to Gym Inbox)
            │
            ▼
    Gym Destination Email (Configured via GYM_EMAIL or gym/gym.json)
```

---

## 1. System Requirements

- **Node.js**: `v18.0.0` or higher (tested on Node v20/v24)
- **npm**: `v9.0.0` or higher
- **Google Gemini API Key**: From [Google AI Studio](https://aistudio.google.com/)
- **Gmail Account & App Password**: Free standard Gmail account (no paid domain or third-party service required!)
- **Database**: None needed! (Zero database installation required)

---

## 2. Backend Setup (Node.js & Express)

### Step 1: Install Dependencies
```bash
cd backend
npm install
```

### Step 2: Configure Environment Variables
Create or verify `backend/.env`:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here

# Gmail SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASS=your_16_character_app_password
GYM_EMAIL=owner@yourgym.com
```

### Step 3: Start the Backend Server
```bash
npm run dev
```
Backend runs on `http://localhost:5000`.

---

## 3. Frontend Setup (React & Vite)

### Step 1: Install Dependencies
```bash
cd frontend
npm install
```

### Step 2: Start Vite Dev Server
```bash
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 4. Gym Branding & Customization (`gym/gym.json` & `gym/logo.png`)

Fitwise reads gym details directly from `gym/gym.json`:
```json
{
  "gymName": "PulseFit Fitness Hub",
  "appName": "Fitwise",
  "tagline": "Official AI Gym Nutrition & Training Blueprint",
  "email": "keyurkhant001@gmail.com",
  "phone": "+1 (555) 019-2834",
  "website": "www.pulsefitgym.example",
  "deskLocation": "Front Desk & Trainer Station, Ground Floor",
  "hours": "Mon – Sat: 6:00 AM – 10:00 PM | Sun: 8:00 AM – 2:00 PM",
  "accentColor": "#10b981",
  "primaryColor": "#16A34A",
  "textColor": "#171A17"
}
```

- **Recipient Email Resolution**: `GYM_EMAIL` in `backend/.env` is the source of truth. If `GYM_EMAIL` is not set, Fitwise falls back to `"email"` in `gym/gym.json`.
- **`logo.png`**: Gym logo image used for gym branding.

---

## 5. Gmail SMTP & Google App Password Setup Guide

Fitwise uses **Nodemailer with Gmail SMTP**, allowing any gym to self-host and send lead notifications to any inbox without requiring a paid domain or external email delivery service.

### Step-by-Step Google App Password Generation:
1. Log in to your Gmail / Google Account at [https://myaccount.google.com/](https://myaccount.google.com/).
2. In the left navigation, select **Security**.
3. Under "How you sign in to Google", ensure **2-Step Verification** is turned **ON**.
4. In the search bar at the top or under Security, search for **App passwords** (direct URL: [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)).
5. Enter an app name, e.g. `Fitwise Lead Notifier`, and click **Create**.
6. Google will display a **16-character passcode** (e.g. `abcd efgh ijkl mnop`).
7. Copy this 16-character code into `backend/.env` as `SMTP_PASS`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=your_account@gmail.com
   SMTP_PASS=abcdefghijklmnop
   GYM_EMAIL=recipient_inbox@gmail.com
   ```

### Local Testing:
- If `SMTP_USER` and `SMTP_PASS` are left empty, Fitwise automatically runs in **Simulation Mode** — logging the prepared lead notification to the server terminal without throwing an error.
- Once configured, submitting any diet or workout form triggers an automatic email containing strictly the lead's **Name**, **Email address**, and **Mobile number** to `GYM_EMAIL`.

---

## 6. End-to-End Flow

1. Customer completes the intake form with their goals, physical metrics, and preferences.
2. Fitwise validates inputs and generates nutrition targets & 7-day plan via Gemini AI.
3. Fitwise Express backend automatically sends a lead notification email with subject **`New Fitwise Lead`** containing strictly the customer's **name**, **email address**, and **mobile number** to the gym's destination inbox.
4. Customer immediately receives their personalized workout or diet plan on-screen.

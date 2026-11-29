# Fitwise 🏋️🥗✉️

**Fitwise** is an AI-powered gym planning and membership lead assistant designed for gyms and fitness centers. It helps gym staff and prospective members create personalized workout and diet blueprints without requiring a traditional database or complex membership software.

Customers enter their baseline physical stats, fitness goals, and dietary/exercise preferences. Fitwise calculates deterministic nutritional targets and uses Gemini AI to generate customized **7-day workout and meal blueprints**. As soon as the form is submitted, Fitwise automatically dispatches a lead notification email with the customer's contact details (name, email address, mobile number) directly to the gym's configured inbox using **Nodemailer with Gmail SMTP**.

---

### ✨ Key Features

* 🏋️ **AI Workout Planner** — Generates structured 7-day workout routines based on goals, experience, equipment, and schedule.
* 🥗 **AI Diet Planner** — Creates customized 7-day meal plans with deterministic macro targets and dietary preference filtering.
* ✉️ **Nodemailer Gmail SMTP Lead Delivery** — Automatically sends customer intake contact info (name, email, mobile number) directly to the gym's destination email upon form submission.
* 🖨️ **1-Click Print & PDF Export** — Members can view, interact with, print, or save their generated plan as a PDF immediately in their browser.
* 🏢 **Gym Customization** — Easily brandable via `gym/gym.json` and `gym/logo.png` for customized gym names, contact details, and visual styling.
* 🔒 **Zero Database Overhead** — Operates completely in-memory with privacy-first stateless architecture; customer data is never permanently stored in a database.

---

### 🏗️ Architecture

```
React 19 + Tailwind CSS (Vite Frontend)
   │
   ├── Customer intake form
   ├── Interactive 7-Day Plan view
   └── 1-Click Print & PDF view
             │
             ▼ Proxy /api
   Node.js + Express Stateless Backend
             │
             ├── Deterministic Nutrition Engine
             ├── Gemini AI Plan Generation
             └── Nodemailer SMTP Lead Delivery
                       │
                       ▼
             Gym Destination Email (GYM_EMAIL or gym/gym.json)
```

---

### 🚀 Quick Start

#### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [Google Gemini API Key](https://aistudio.google.com/)
- Standard Gmail Account & 16-character [Google App Password](https://myaccount.google.com/apppasswords)

#### 2. Backend Setup

```bash
cd backend
npm install
```

Configure `backend/.env`:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here

# Gmail SMTP Email Delivery Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASS=your_16_character_google_app_password
GYM_EMAIL=owner@yourgymdomain.com
```

Start the backend:
```bash
npm run dev
```

#### 3. Frontend Setup

```bash
cd ../frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

### ⚙️ Gym Customization (`gym/gym.json` & `gym/logo.png`)

To customize Fitwise for your gym, edit `gym/gym.json` and place your logo in `gym/logo.png`:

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

* **`email`**: The fallback gym inbox where customer leads are delivered if `GYM_EMAIL` is not set in `.env`.
* **`logo.png`**: Gym logo image used in branding and print templates.

---

### 📧 Gmail SMTP Setup & Google App Password

1. Enable **2-Step Verification** on your Google Account: [https://myaccount.google.com/security](https://myaccount.google.com/security).
2. Go to [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
3. Create an App password (e.g. `Fitwise Lead Notifier`).
4. Copy the 16-character password into `backend/.env` as `SMTP_PASS`.
5. Set `SMTP_USER` to your Gmail address and `GYM_EMAIL` to the gym inbox.
6. When form submissions occur, lead notifications with subject **`New Fitwise Lead`** containing the customer's name, email, and mobile number are dispatched immediately.

---

### 📄 License
ISC

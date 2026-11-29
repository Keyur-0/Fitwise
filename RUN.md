# 🚀 Fitwise App — Terminal Commands Cheat Sheet

Every command you need to run Fitwise (Stateless Backend and React Frontend) directly on your machine.

---

## ⚡ Quick Start: 2 Terminals (Zero Database Needed!)

### 🖥️ Terminal 1: Backend Server (Port 5000)

**Windows PowerShell:**
```powershell
cd "d:\Dev\Fitwise\backend"
npm install
npm run dev
```

**macOS / Linux:**
```bash
cd backend
npm install
npm run dev
```

---

### 🖥️ Terminal 2: Frontend Client (Port 5173)

**Windows PowerShell:**
```powershell
cd "d:\Dev\Fitwise\frontend"
npm install
npm run dev
```

**macOS / Linux:**
```bash
cd frontend
npm install
npm run dev
```

---

## 🌐 Open in Your Browser

| Page | URL | Description |
| :--- | :--- | :--- |
| **Fitwise Workout & Diet Planner** | [http://localhost:5173](http://localhost:5173) | Main customer intake & plan viewer |
| **Backend Health Check** | [http://localhost:5000/api/health](http://localhost:5000/api/health) | API status, SMTP email status & Gemini AI check |
| **Gym Configuration** | [http://localhost:5000/api/gym-config](http://localhost:5000/api/gym-config) | Gym branding and destination email from `gym/gym.json` |

---

## 🔍 Verification & Health Check Commands

**Check Backend Status (PowerShell):**
```powershell
Invoke-RestMethod -Uri "http://localhost:5000/api/health"
```

**Check Backend Status (cURL):**
```bash
curl http://localhost:5000/api/health
```

---

## 🛠️ Troubleshooting & Port Management

### Free Port 5000 (Backend)
**Windows PowerShell:**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue).OwningProcess -ErrorAction SilentlyContinue | Stop-Process -Force
```

### Free Port 5173 (Frontend)
**Windows PowerShell:**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue).OwningProcess -ErrorAction SilentlyContinue | Stop-Process -Force
```
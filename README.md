# ISTV — India States TV

A React + Vite + Express regional news website powered by GNews API.

## Coverage

The server only exposes news classified for:
- Delhi
- Bihar
- Uttar Pradesh
- Rajasthan

Categories:
- Latest
- Politics
- Crime
- Education
- Business
- Technology
- Sports
- Health
- Entertainment

## 1. Install

Open PowerShell in this project folder:

```powershell
npm install
```

## 2. Add the GNews API key

Copy `.env.example` to `.env` and put your key in:

```env
GNEWS_API_KEY=YOUR_REAL_KEY
PORT=5000
CACHE_MINUTES=5
```

Never put the API key in React files or commit `.env` to GitHub.

## 3. Run

```powershell
npm run dev
```

Open:

http://localhost:5173

The React app talks to the local Express server at `/api/news`. Vite proxies that request to port 5000.

## API examples

```text
/api/news?state=all&category=latest
/api/news?state=delhi&category=politics
/api/news?state=bihar&category=education
/api/news?state=uttarpradesh&category=sports
/api/news?state=rajasthan&category=business
```

## Production build

```powershell
npm run build
```

For production, deploy the React frontend and Express API as server-side components so the GNews API key remains private.

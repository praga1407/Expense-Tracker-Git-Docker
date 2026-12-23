# Expense Tracker (Git & Docker Automation)

Full-stack expense tracking application built with **React (Vite)**, **Node.js / Express**, **SQLite**, **Docker**, and **GitHub Actions**.

- **Repository:** `https://github.com/26sakthi/Expense-Tracker-Git-Docker`
- **Container Image:** `<DOCKERHUB_USERNAME>/expense-tracker:latest`
- **Local URL:** `http://localhost:8080` (`8080:3000`)

## Folder Structure

```text
Expense-Tracker-Git-Docker/
├── .github/
│   └── workflows/
│       └── docker-publish.yml
├── backend/
│   ├── package.json
│   ├── db.js
│   └── server.js
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── components/
│       │   ├── ExpenseForm.jsx
│       │   ├── ExpenseList.jsx
│       │   ├── TotalCard.jsx
│       │   └── SummaryCharts.jsx
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── .dockerignore
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Features

- Add, edit, and delete expenses with title, amount, category, date, and optional notes
- Filter by month, category, and search query
- Summary KPI cards (total spent, transaction count, average expense, top category)
- Interactive SVG donut chart (by category) and daily/monthly spending trend bar chart
- Persistent SQLite storage with WAL mode and automatic table initialization
- Multi-stage Docker build serving the compiled Vite frontend from Express
- Automated Docker Hub publishing via GitHub Actions on pushes to `main` and `v*` tags

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/expenses` | List expenses and total `{ expenses, total }` (optional `?month=YYYY-MM&category=...&search=...`) |
| `GET` | `/api/expenses/summary` | Aggregate totals, category breakdown, daily & monthly series |
| `GET` | `/api/summary/category` | Category-wise totals (`GROUP BY category`, optional `?month=YYYY-MM`) |
| `GET` | `/api/summary/monthly` | Monthly totals (`GROUP BY strftime('%Y-%m', date)`, optional `?year=YYYY`) |
| `GET` | `/api/expenses/:id` | Fetch a single expense |
| `POST` | `/api/expenses` | Create a new expense |
| `PUT` | `/api/expenses/:id` | Update an existing expense |
| `DELETE` | `/api/expenses/:id` | Delete an expense |

## Run Locally (Without Docker)

Start the backend API on port `3000`:

```bash
cd backend
npm install
npm run dev
```

In a second terminal, start the Vite frontend on port `5173` (proxying `/api` to `localhost:3000`):

```bash
cd frontend
npm install
npm run dev
```

## Run With Docker Compose

```bash
docker compose up --build -d
```

Open `http://localhost:8080`. SQLite data persists in the named volume `expense_sqlite_data` mounted at `/app/data`.

To stop the container (keeping data):

```bash
docker compose down
```

## Push to GitHub & Automate Docker Hub

1. Initialize Git and push to your repository:

```bash
cd Expense-Tracker-Git-Docker
git init -b main
git add .
git commit -m "Initial Expense Tracker app with Docker and CI"
git remote add origin https://github.com/26sakthi/Expense-Tracker-Git-Docker.git
git push -u origin main
```

2. In GitHub **Settings → Secrets and variables → Actions**, add two repository secrets:
   - `DOCKERHUB_USERNAME` — your Docker Hub username
   - `DOCKERHUB_TOKEN` — a Docker Hub access token with Read & Write permissions

Every push to `main` builds the image and publishes `<DOCKERHUB_USERNAME>/expense-tracker:latest` (plus a `sha-*` tag). Pull requests run a build-only verification step.

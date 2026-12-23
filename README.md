# Expense Tracker (Git & Docker Automation)

Full-stack expense tracking application built with **React (Vite)**, **Node.js / Express**, **SQLite**, **Docker**, and **GitHub Actions**. 

- **Repository:** `https://github.com/praga1407/Expense-Tracker-Git-Docker`
- **Container Image:** `<DOCKERHUB_USERNAME>/expensetracker:latest`
- **Local URL:** `http://localhost:3000` (`3000:3000`)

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

## Quick Start — Download & Run

You can run this project either by **cloning the GitHub repository** (to edit or build locally) or by **pulling the ready-made image from Docker Hub** (fastest way to run without downloading the source code).

### Option 1: Download from GitHub

**Prerequisites:** Git, plus either Docker Desktop or Node.js `>= 20`.

```bash
git clone https://github.com/praga1407/Expense-Tracker-Git-Docker.git
cd Expense-Tracker-Git-Docker
```

#### 1a. Build and run with Docker Compose (recommended)

```bash
docker compose up --build -d
```

- Opens at **http://localhost:3000** (container name: `ConExpenseTracker`)
- Health check: **http://localhost:3000/api/health**
- SQLite data persists in the named volume `expense_data` mounted at `/app/data`

To stop the container (keeping saved data):

```bash
docker compose down
```

#### 1b. Run locally without Docker (for development)

Start the backend API on port `3000`:

```bash
cd backend
npm install
npm run dev
```

In a second terminal, start the Vite frontend on port `5173` (proxies `/api` to `http://localhost:3000`):

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

### Option 2: Download & Run from Docker Hub (No Source Code Needed)

**Prerequisites:** Docker Desktop installed and running.

Replace `YOUR_USERNAME` with your Docker Hub username (do **not** keep angle brackets). If the repository is private, run `docker login` first.

These single-line commands work in **CMD**, **PowerShell**, and **Bash**:

```bash
# Optional: remove any existing container using port 3000
docker rm -f ConExpenseTracker

# Pull the latest image from Docker Hub
docker pull YOUR_USERNAME/expensetracker:latest

# Run the container with persistent SQLite storage
docker run -d --name ConExpenseTracker --restart unless-stopped -p 3000:3000 -v expense_data:/app/data YOUR_USERNAME/expensetracker:latest
```

Open **http://localhost:3000** in your browser.

#### Or run the Docker Hub image via Docker Compose

If you already cloned the repository and want Compose to pull the published image instead of building:

- **PowerShell:**
  ```powershell
  $env:DOCKERHUB_USERNAME = "YOUR_USERNAME"
  docker compose pull
  docker compose up -d --no-build
  ```
- **CMD:**
  ```bat
  set DOCKERHUB_USERNAME=YOUR_USERNAME
  docker compose pull
  docker compose up -d --no-build
  ```
- **Bash (macOS / Linux):**
  ```bash
  DOCKERHUB_USERNAME=YOUR_USERNAME docker compose pull
  DOCKERHUB_USERNAME=YOUR_USERNAME docker compose up -d --no-build
  ```

### Useful Docker Commands

```bash
docker ps                          # Check container status and ports
docker logs -f ConExpenseTracker   # View live application logs
docker stop ConExpenseTracker      # Stop the container (keeps data)
docker start ConExpenseTracker     # Start the stopped container
docker rm -f ConExpenseTracker     # Remove the container (keeps expense_data volume)
```

## Push to GitHub & Automate Docker Hub

1. Initialize Git and push to your repository:

```bash
cd Expense-Tracker-Git-Docker
git init -b main
git add .
git commit -m "Initial Expense Tracker app with Docker and CI"
git remote add origin https://github.com/praga1407/Expense-Tracker-Git-Docker.git
git push -u origin main
```

2. In GitHub **Settings → Secrets and variables → Actions**, add two repository secrets:
   - `DOCKERHUB_USERNAME` — your Docker Hub username
   - `DOCKERHUB_TOKEN` — a Docker Hub access token with Read & Write permissions

Every push to `main` builds the image and publishes `<DOCKERHUB_USERNAME>/expensetracker:latest` (plus a `sha-*` tag). Pull requests run a build-only verification step.

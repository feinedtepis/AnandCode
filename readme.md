# AnandCode

AnandCode is a company-wise coding practice project. It lets a learner search interview problems, read problem descriptions, browse questions by company or topic, and run a C++ program with custom input.

The code is organized so students can follow the request flow from the browser to the API, database, and back.

## Technologies

- **Node.js and Express** — backend HTTP API
- **PostgreSQL** — problem, company, and relationship data
- **React and Vite** — browser frontend
- **GCC/G++** — compile and run C++ locally
- **Python `datasets` package** — optional helper for downloading the descriptions dataset

## Folder map

```text
AnandCode/
├── src/
│   ├── app.js                       # Configure Express and register routes
│   ├── server.js                    # Start the backend HTTP server
│   ├── config/                      # PostgreSQL connection and shared constants
│   ├── controllers/                 # Validate HTTP requests and send responses
│   ├── middleware/                  # Async forwarding and common error responses
│   ├── repositories/                # SQL queries sent to PostgreSQL
│   ├── routes/                      # Map URLs to controller functions
│   ├── services/                    # Connect controller work to repository/executor
│   └── utils/                       # Shared query parsing and response formatting
├── frontend/
│   ├── src/
│   │   ├── components/               # Code runner UI
│   │   ├── services/api.js           # Browser fetch calls to backend
│   │   ├── styles/                   # Responsive CSS
│   │   ├── App.jsx                   # Main catalogue and detail screen
│   │   └── main.jsx                  # React entry point
│   ├── index.html
│   └── vite.config.js                # Local API proxy to Express
├── migrations/
│   ├── schema.sql                    # Tables for a fresh database
│   └── add_description.sql           # Add descriptions to an existing database
├── dataset/                          # Local company CSV files (not committed)
├── db.js                             # Compatibility export for older scripts
├── executor.js                      # Compatibility export for older scripts
├── import.js                        # Import company CSVs
├── download_dataset.py              # Download descriptions data to JSONL
├── inspect_dataset.py               # Inspect downloaded dataset fields
├── check_overlap.js                 # Count links that match the dataset
├── import_description.js            # Add matching descriptions to PostgreSQL
├── test.js                           # Database summary/integrity queries
├── test_db.js                        # Compatibility name for the old test script
├── test-exec.js                      # C++ timeout test
├── requirements.txt                  # Python dataset helper dependency
└── .env                              # Your local database settings (never commit)
```

## Requirements

Install Node.js/npm and PostgreSQL. To run C++ code, install GCC/G++ and make sure `g++` works in a terminal:

```powershell
node --version
npm --version
g++ --version
```

Python is optional unless you want to download/inspect the descriptions dataset. On Windows, use the Python launcher if `python` is not available:

```powershell
py --version
```

## Install and configure

### 1. Install backend dependencies

Run at the repository root:

```powershell
npm install
```

### 2. Configure PostgreSQL

Create a database named `anandcode` (or update `DB_NAME` to use another name). Create a root `.env` file with your own values:

```env
DB_USER=postgres
DB_PASSWORD=your_local_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=anandcode
PORT=3000
```

Never paste real credentials into source code, screenshots, issues, or Git commits. `.env` is ignored by Git.

### 3. Create or update tables

For a brand-new database, run the complete schema:

```powershell
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/schema.sql
```

For a database that already has the original tables, add the new `description` column without deleting existing rows:

```powershell
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/add_description.sql
```

Use pgAdmin's Query Tool if `psql` is not on PATH. Select the `anandcode` database before running the SQL.

### 4. Import company problem rows

The importer expects a local `dataset/` directory with one folder per company and an `all.csv` (or numbered `all.csv`) file in each folder. If needed, obtain the company-wise dataset separately and place it in `dataset/`.

```powershell
node import.js
```

It inserts/updates companies, problems, and company-to-problem links. It does not download the dataset itself.

### 5. (Optional) Download and import problem descriptions

The helper reads the `tkeskin/leetcode-solutions` Hugging Face dataset and saves it as local `solutions.jsonl`. Review that dataset's license and terms before using or redistributing its contents.

Install the Python package:

```powershell
py -m pip install -r requirements.txt
```

Download and inspect:

```powershell
py download_dataset.py
py inspect_dataset.py
```

Check how many database problem links match complete dataset records:

```powershell
npm run dataset:overlap
```

Fill only database rows whose `description` is currently empty:

```powershell
npm run import:descriptions
```

`solutions.jsonl` is local and Git-ignored. If Python or the dataset is unavailable, the main problem catalogue and code runner can still be used; descriptions will show as not imported.

### 6. Check database data

```powershell
npm run test:db
```

This runs summary and integrity queries. The old `node test_db.js` command remains supported.

## Start the application

Open two terminals at the project root.

Terminal 1 — backend:

```powershell
npm start
```

Backend URL: `http://127.0.0.1:3000`

Terminal 2 — frontend:

```powershell
npm run frontend:dev
```

Frontend URL: `http://127.0.0.1:5173`

The Vite development server forwards API requests to the backend. The frontend uses real API responses; it does not have mock problem data. Keep both terminals running while using the site.

To make a production frontend bundle:

```powershell
npm run frontend:build
```

The generated `frontend/dist/` directory is a build output, not the source code.

## How the project works

1. A learner uses the React page to set search/filter/sort options or select a problem.
2. `frontend/src/services/api.js` sends a `fetch` request to the matching backend URL.
3. Vite proxies that request to Express while developing locally.
4. The route file selects the relevant controller. The controller validates input and calls a service.
5. A repository builds parameterized SQL and gets records from PostgreSQL.
6. Express returns JSON, and React updates the page with the result.
7. For code execution, React sends source and custom input to `POST /execute`; the backend's C++ executor compiles and runs it with a timeout.

## Backend API

All paths are intentionally simple and unversioned.

| Method and path | Purpose |
|---|---|
| `GET /health` | Confirm backend and database connection |
| `GET /problems` | Search/filter/sort/page through problems |
| `GET /problems/:id` | Get one problem, including description and companies |
| `GET /companies` | List companies; accepts `search`, `page`, and `limit` |
| `GET /companies/:id` | Get one company and its problem count |
| `GET /companies/:id/problems` | Browse a company's problems with filters |
| `GET /topics` | Return distinct comma-separated topics |
| `POST /execute` | Compile/run C++ code with custom input |

Problem list query options include `search`, `company`, `difficulty`, `topic`, `sortBy`, `order`, `page`, and `limit`. For example:

```text
/problems?search=cache&difficulty=MEDIUM&topic=Hash%20Table&sortBy=title&order=asc&page=1&limit=20
```

Allowed general sort fields: `title`, `difficulty`, `acceptanceRate`, and `frequency`. Difficulty values: `EASY`, `MEDIUM`, `HARD`. Page size is at most 100.

Example code execution request:

```json
{
  "code": "#include <iostream>\\nint main(){ int n; std::cin >> n; std::cout << n * 2; }",
  "input": "21"
}
```

This executes custom input; it does not compare the output against official test cases or provide an online-judge verdict.

## Testing

- Backend JavaScript syntax: `node --check` on files under `src/`.
- Database connectivity and reports: `npm run test:db` (requires configured PostgreSQL and imported data).
- C++ timeout behavior: `npm run test:executor` (requires G++).
- Frontend compilation: `npm run frontend:build`.
- In the browser, test search, company/difficulty/topic filters, sorting, pagination, problem descriptions, and C++ custom input.
- Health endpoint: `http://127.0.0.1:3000/health`.

## Security and limitations

The C++ executor runs local child processes. A timeout and temporary working directory do not create a secure sandbox and do not enforce memory isolation. The API binds to `127.0.0.1`; do not expose it publicly or execute untrusted public submissions until proper isolation and resource restrictions are implemented.

Descriptions are optional and depend on a separate dataset import. External data licensing and accuracy must be reviewed by the project team.

## Git workflow

Work on the feature branch and push only to that branch:

```powershell
git switch api-folder-restructure
git status
git add <files-you-reviewed>
git commit -m "Integrate problem descriptions and add frontend"
git push origin api-folder-restructure
```

Do not commit `.env`, dataset files, or `node_modules`.

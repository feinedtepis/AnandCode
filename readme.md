# AnandCode

A company-wise coding practice backend with a PostgreSQL problem catalogue, CSV importer, and local C++ execution API.

## Tech stack

- Node.js (CommonJS)
- PostgreSQL
- Express.js
- GCC/G++

## Prerequisites

Install Node.js/npm, PostgreSQL, and GCC/G++. Ensure `g++` is available on `PATH`:

```powershell
node --version
npm --version
g++ --version
```

## Setup

### 1. Install dependencies

```powershell
npm install
```

### 2. Configure PostgreSQL

Create a PostgreSQL database (the example below uses `anandcode`). Create `.env` in the project root:

```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=anandcode
```

Use your own local credentials. Do not commit or share `.env`.

### 3. Create the database tables

For a fresh database, apply `migrations/schema.sql`:

```powershell
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/schema.sql
```

This creates `companies`, `problems`, and `problem_company`. Existing databases may need a separately prepared migration if their schema differs.

### 4. Prepare and import the dataset

The importer expects a `dataset` directory with one subdirectory per company. Each company directory should contain an `all.csv` or numbered `all.csv` file. This directory is git-ignored. Obtain and place the dataset there separately, and verify its licensing/redistribution terms.

```powershell
node import.js
```

The importer upserts companies, problems, and company-problem relationships. It requires PostgreSQL, a valid `.env`, the schema, and CSV data to be present.

### 5. Check database contents

```powershell
node test.js
```

This runs read-only summary and integrity queries.

## Start the API

```powershell
npm start
```

The API listens on `http://127.0.0.1:3000`. Run `npm start` for normal startup or `npm run dev` for Node watch mode. The old `node server.js` command remains supported. All routes are intentionally unversioned (no `/v1` prefix). The database-backed routes require PostgreSQL and imported data. The code execution route requires local GCC/G++ but does not query PostgreSQL.

## API endpoints

### Health

```http
GET /health
```

Checks the API and PostgreSQL connection. Returns HTTP `503` if the database is unavailable.

### List, search, filter, sort, and paginate problems

```http
GET /problems
```

Optional query parameters:

| Parameter | Description | Example |
|---|---|---|
| `search` | Case-insensitive title substring | `?search=two%20sum` |
| `company` | Case-insensitive company-name match | `?company=Google` |
| `difficulty` | `EASY`, `MEDIUM`, or `HARD` (case-insensitive) | `?difficulty=EASY` |
| `topic` | Exact topic match, case-insensitive | `?topic=Array` |
| `sortBy` | `title`, `difficulty`, `acceptanceRate`, or `frequency` | `?sortBy=frequency` |
| `order` | `asc` or `desc` | `?order=desc` |
| `page` | 1-based page number; defaults to `1` | `?page=2` |
| `limit` | Page size from 1 to 100; defaults to `20` | `?limit=10` |

Parameters can be combined:

```http
GET /problems?search=two%20sum&company=Google&difficulty=EASY&topic=Array&sortBy=title&order=asc&page=1&limit=20
```

Response shape:

```json
{
  "data": [
    {
      "id": 42,
      "title": "Two Sum",
      "difficulty": "EASY",
      "link": "https://example.com/problem",
      "acceptanceRate": "49.2",
      "topics": ["Array", "Hash Table"],
      "companies": [{ "id": 1, "name": "Google" }]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

### Get one problem

```http
GET /problems/:id
```

Example: `GET /problems/42`. Returns `404` if the problem does not exist.

### List companies

```http
GET /companies?search=goo&page=1&limit=20
```

`search`, `page`, and `limit` are optional. Results include each company's problem count.

### Get one company

```http
GET /companies/:id
```

Example: `GET /companies/1`. Returns company details and problem count, or `404` if not found.

### List a company's problems

```http
GET /companies/:id/problems?difficulty=MEDIUM&topic=Array&search=tree&sortBy=frequency&order=desc&page=1&limit=20
```

All query parameters are optional. `sortBy` supports `title`, `difficulty`, `acceptanceRate`, and `frequency`.

### List topics

```http
GET /topics
```

Returns distinct topics parsed from the comma-separated `problems.topics` text column. Dataset topics are comma-separated (for example, `Hash Table, Linked List`), and topic matching trims whitespace and compares each topic as a whole value.

### Run C++ with custom input

```http
POST /execute
Content-Type: application/json
```

Request:

```json
{
  "code": "#include <iostream>\\nint main(){ int x; std::cin >> x; std::cout << x * 2; }",
  "input": "21"
}
```

`input` is optional and defaults to an empty string. A successful response includes `status: "SUCCESS"`, `stdout`, `stderr`, and `executionTimeMs`. This only runs custom input; it does not evaluate official test cases or produce an online-judge verdict.

## Error behavior

Invalid query parameters/request bodies return HTTP `400`. Missing problem/company IDs return `404`. Database or unexpected server errors return a generic `500` response; database internals are logged server-side rather than returned to clients.

## Test the API in PowerShell

Start the server in one terminal:

```powershell
node server.js
```

In a second terminal, try:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/health
Invoke-RestMethod 'http://127.0.0.1:3000/problems?difficulty=EASY&sortBy=title&order=asc&page=1&limit=5'
Invoke-RestMethod http://127.0.0.1:3000/companies
Invoke-RestMethod http://127.0.0.1:3000/topics
```

Test code execution with:

```powershell
$body = @{
    code = @"
#include <iostream>
using namespace std;
int main() {
    int a, b;
    cin >> a >> b;
    cout << a + b;
    return 0;
}
"@
    input = "10 20"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri http://127.0.0.1:3000/execute `
  -Method Post `
  -Body $body `
  -ContentType "application/json"
```

The included executor test intentionally runs an infinite loop and should time out:

```powershell
node test-exec.js
```

## Current files

```text
AnandCode/
├── dataset/                 # Local, git-ignored CSV dataset
├── migrations/
│   └── schema.sql           # Initial PostgreSQL schema
├── src/
│   ├── app.js                # Express app setup and middleware registration
│   ├── server.js             # HTTP server entry point
│   ├── config/               # Database connection and shared constants
│   ├── controllers/          # HTTP request validation and response handling
│   ├── middleware/           # Async wrapper and centralized error handling
│   ├── repositories/         # PostgreSQL queries
│   ├── routes/               # Endpoint-to-controller mapping
│   ├── services/             # Business logic and C++ executor
│   └── utils/                # Shared query parsing and response mapping
├── db.js                     # Legacy compatibility export for database pool
├── executor.js               # Legacy compatibility export for C++ executor
├── import.js                 # Import company CSV files into PostgreSQL
├── server.js                 # Compatibility entry point (npm start preferred)
├── test-exec.js              # Executor timeout test
├── test.js                   # Database verification queries
├── package.json
├── package-lock.json
└── readme.md
```

## Database tables

| Table | Purpose |
|---|---|
| `companies` | Company names |
| `problems` | Problem title, difficulty, link, acceptance rate, and topics |
| `problem_company` | Many-to-many company/problem mapping and frequency |

## Security warning

The executor is suitable only for trusted local code. A timeout and temporary directory do **not** create a secure sandbox or enforce memory isolation. The API binds to loopback (`127.0.0.1`); do not expose it publicly or run untrusted code until strong process isolation and resource restrictions are implemented.

## Development notes

- Keep database credentials and local datasets out of Git.
- For database changes, add a corresponding SQL migration under `migrations/` and update setup documentation.
- Routes are currently unversioned by design. If a future breaking API change is needed, coordinate the route migration rather than silently changing response contracts.
- Prefer feature branches and pull requests rather than pushing unfinished work directly to `main`.

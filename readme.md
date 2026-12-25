# AnandCode

A company-wise coding practice backend with a PostgreSQL problem catalogue, a CSV importer, and a local C++ execution API.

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

From the repository root:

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

For a fresh database, apply the schema in `migrations/schema.sql`:

```powershell
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/schema.sql
```

This creates `companies`, `problems`, and `problem_company`. The repository currently has no `migrations/add_column.sql`; use the schema file for fresh setup. If you already have an older database, inspect its schema and make a suitable migration before changing it.

### 4. Prepare the dataset

The importer expects a `dataset` directory containing one subdirectory per company, with an `all.csv` (or numbered `all.csv`) file in each company directory. The `dataset/` directory is git-ignored. If it is not present, obtain the dataset separately and place it there. Check its source licensing and redistribution terms.

### 5. Import CSV data

```powershell
node import.js
```

The importer reads company CSV files and upserts companies, problems, and company-problem relationships. It uses a transaction for each company. It requires PostgreSQL to be running, a valid `.env`, the schema to be initialized, and the dataset to be present.

### 6. Check database contents

```powershell
node test.js
```

This runs read-only summary/integrity queries and prints company/problem counts and related reports. It requires the database connection to work.

## Run and test the C++ execution API

### Start the API

In the project root, run:

```powershell
node server.js
```

It listens on `127.0.0.1:3000`. Keep this terminal open. The API currently exposes `POST /execute` and runs C++ using the local `g++` installation. It does not require the PostgreSQL database.

### Send a successful test request

Open a second PowerShell window in the project root and run:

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

Expected response has `status` set to `SUCCESS` and `stdout` set to `30` (execution time varies).

### Run the executor timeout test

The included `test-exec.js` intentionally runs an infinite loop to check timeout handling:

```powershell
node test-exec.js
```

It should report `TIME_LIMIT_EXCEEDED`. This test calls the executor directly; it does not start the HTTP server.

## Current files

```text
AnandCode/
├── dataset/                 # Local, git-ignored CSV dataset
├── migrations/
│   └── schema.sql           # Initial PostgreSQL schema
├── db.js                    # PostgreSQL connection pool
├── executor.js              # Compile/run C++ in temporary directories
├── import.js                # Import company CSV files into PostgreSQL
├── server.js                # Express POST /execute endpoint
├── test-exec.js             # Executor timeout test
├── test.js                  # Database verification queries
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

## Execution statuses

The executor may return `SUCCESS`, `COMPILATION_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`, or `OUTPUT_LIMIT_EXCEEDED`.

## Security warning

The executor is for trusted local code only. A timeout and temporary directory do **not** provide a secure sandbox or memory/resource isolation. Do not expose this endpoint publicly or run untrusted submissions until proper isolation and resource limits are implemented.

## Development notes

- Keep database credentials and local datasets out of Git.
- For database changes, add a corresponding SQL migration under `migrations/` and update the schema/setup documentation.
- Prefer feature branches and pull requests rather than pushing unfinished work directly to `main`.

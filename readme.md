# AnandCode

A company-wise coding practice platform with a custom online judge, concurrent execution workers and a performance dashboard.

The project aims to explore practical database engineering, asynchronous programming, concurrency, operating systems and backend development.

## Tech Stack

- Node.js
- Express.js
- PostgreSQL
- React (planned)
- C++ execution engine (planned)

## Current Progress

- [x] Relational database design
- [x] Company-wise problem dataset
- [x] Automated CSV importer
- [x] PostgreSQL connection pooling
- [x] Database transactions and UPSERT operations
- [x] Database verification queries

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/feinedtepis/AnandCode.git
cd AnandCode
```

### 2. Install dependencies

Ensure Node.js and PostgreSQL are installed.

```bash
npm install
```

### 3. Download the problem dataset

If the dataset directory is not already present:

```bash
git clone https://github.com/liquidslr/leetcode-company-wise-problems.git dataset
```

### 4. Configure PostgreSQL

Create a local PostgreSQL database and configure a `.env` file in the project root.

```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=anandcode
```

Change these values according to your PostgreSQL installation.

The database currently requires three main tables:

- `problems`
- `companies`
- `problem_company`

Run `schema.sql` if available. Otherwise, create the schema based on the queries in the importer.

### 5. Import the data

```bash
node import.js
```

**Important:** The current importer skips Google because it was previously imported manually. Remove that filter when setting up a fresh database.

### 6. Verify the database

```bash
node test.js
```

This displays database statistics, company-wise problem counts and integrity checks.

## Project Structure

```text
AnandCode/
├── dataset/
├── db.js
├── import.js
├── test.js
├── schema.sql
├── .env
├── .gitignore
├── package.json
└── README.md
```

Some files listed above may still need to be added.

## Features Yet to Be Implemented

### Database and Data Engineering

- [ ] Complete, reproducible SQL schema
- [ ] Reference solutions table
- [ ] Test cases and expected outputs
- [ ] Topic-based problem classification
- [ ] Indexing and query optimization

### Backend

- [ ] REST API endpoints
- [ ] Searching, filtering and pagination
- [ ] User authentication
- [ ] Submission history and progress tracking

### Online Judge

- [ ] C++ compilation and execution
- [ ] Test harness generation
- [ ] Output validation
- [ ] Time and memory limits
- [ ] Secure execution sandbox
- [ ] Persistent job queue
- [ ] Concurrent execution workers
- [ ] Failure recovery and retries

### Frontend

- [ ] Company-wise problem catalogue
- [ ] Code editor
- [ ] Submission results
- [ ] User analytics dashboard
- [ ] Real-time execution status

## Solutions and Test Case Sources

Potential datasets to investigate:

- https://huggingface.co/datasets/tkeskin/leetcode-solutions
- https://huggingface.co/datasets/newfacade/LeetCodeDataset
- https://github.com/walkccc/LeetCode

Verify dataset correctness and licensing before redistribution.

## Contributions

If you are reading this repository and would like to contribute, feel free to implement any unfinished feature listed above.

Please work on a separate branch, document your changes and submit a pull request.

The project prioritizes understanding the underlying engineering concepts. Avoid unnecessary abstractions, use raw SQL where practical, and do not commit database credentials or API keys.

## Contributors

- Ayush
- Shashwat
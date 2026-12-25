# AnandCode

A company-wise coding practice platform with a custom C++ execution engine, automated solution evaluation and a planned performance dashboard.

AnandCode aims to provide a practical interview preparation platform while exploring database engineering, asynchronous programming, concurrency, operating systems and backend development.

## Tech Stack

- Node.js
- PostgreSQL
- C++ (GCC/G++)
- Express.js (planned)
- React (planned)

## Current Progress

### Database and Data Engineering

- [x] Relational database design
- [x] Company-wise problem dataset
- [x] Automated CSV importer
- [x] PostgreSQL connection pooling
- [x] Database transactions and UPSERT operations
- [x] Database verification queries
- [x] Reproducible SQL schema
- [x] Problem topics
- [x] Manual SQL migrations
- [ ] Automated migration execution
- [ ] Reference solutions and test cases

### Code Execution Engine

- [x] Custom C++ executor
- [x] Compilation using Node.js child processes
- [x] Asynchronous execution
- [x] Standard input, output and error handling
- [x] Compilation and execution timeouts
- [x] Execution time measurement
- [x] Unique temporary directories
- [x] Automatic temporary file cleanup
- [x] Compilation and runtime error handling
- [x] Output size limits
- [ ] Memory limits
- [ ] Secure execution isolation

## Local Setup

### 1. Prerequisites

Ensure the following are installed:

- Git
- Node.js 22 or compatible version
- PostgreSQL
- GCC/G++ compiler

Verify the installations:

```bash
node --version
npm --version
g++ --version
```

Make sure the C++ compiler is available in your system PATH.

### 2. Clone the repository

```bash
git clone https://github.com/feinedtepis/AnandCode.git
cd AnandCode
```

### 3. Install dependencies

```bash
npm install
```

### 4. Download the dataset

If the dataset directory does not already exist:

```bash
git clone https://github.com/liquidslr/leetcode-company-wise-problems.git dataset
```

The importer uses the All CSV file from each company folder.

### 5. Configure PostgreSQL

Create a PostgreSQL database named `anandcode`.

Create a `.env` file in the project root:

```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=anandcode
```

Modify these values according to your local PostgreSQL configuration.

### 6. Initialize the database

For a fresh installation, execute `schema.sql` through pgAdmin or the PostgreSQL command-line client:

```bash
psql -U postgres -h localhost -p 5432 -d anandcode -f schema.sql
```

For older installations that do not have the `topics` column, execute the existing migration:

```bash
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/add_column.sql
```

Database migrations allow contributors to update their existing database structures without deleting existing records.

### 7. Import the data

```bash
node import.js
```

The importer:

- Traverses all company directories.
- Parses CSV files asynchronously.
- Inserts companies and problems.
- Prevents duplicate records using UPSERT operations.
- Updates company-specific problem frequencies.
- Uses transactions to ensure atomic imports.

### 8. Verify the database

```bash
node test.js
```

This displays database statistics, company-wise problem counts, difficulty distributions and integrity checks.

### 9. Test the execution engine

```bash
node test-executor.js
```

The executor accepts C++ source code, standard input and an execution timeout.

Example usage:

```javascript
const executeCpp = require('./executor');

async function main() {
    const result = await executeCpp(sourceCode, "10 20", 2000);
    console.log(result);
}

main().catch(console.error);
```

Example response:

```json
{
    "status": "SUCCESS",
    "stdout": "30",
    "stderr": "",
    "executionTime": 15.24
}
```

Execution time is measured in milliseconds and includes process startup overhead.

## Project Structure

```text
AnandCode/
├── dataset/
├── migrations/
│   └── add_column.sql
├── db.js
├── schema.sql
├── import.js
├── test.js
├── executor.js
├── test-executor.js
├── .env
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Database Architecture

The current database consists of three primary tables:

| Table | Purpose |
|---|---|
| `problems` | Problem metadata, difficulty, links and topics |
| `companies` | Company information |
| `problem_company` | Many-to-many relationships and question frequencies |

```mermaid
erDiagram
    COMPANIES ||--o{ PROBLEM_COMPANY : asks
    PROBLEMS ||--o{ PROBLEM_COMPANY : belongs_to
```

## Execution Engine

The custom execution engine uses Node.js child processes to compile and execute C++ programs.

```mermaid
flowchart TD
    A[Source Code and Input] --> B[Create Temporary Directory]
    B --> C[Write C++ Source File]
    C --> D[Compile using G++]
    D --> E{Compilation Successful?}
    E -->|Yes| F[Execute Program]
    E -->|No| G[Compilation Error]
    F --> H[Capture Output and Execution Time]
    H --> I[Clean Up Temporary Files]
    G --> I
    I --> J[Return Result]
```

Supported execution statuses:

- `SUCCESS`
- `COMPILATION_ERROR`
- `RUNTIME_ERROR`
- `TIME_LIMIT_EXCEEDED`
- `OUTPUT_LIMIT_EXCEEDED`

### Security Notice

The current executor is intended for trusted local code only. Timeouts and temporary directories are not substitutes for a secure execution sandbox.

Do not expose the executor to untrusted public submissions until proper isolation and resource restrictions are implemented.

## Development Roadmap

### Database and Data Engineering

- [ ] Reference solution storage
- [ ] Test case and expected output storage
- [ ] Match external datasets with existing problem records
- [ ] Test case validation
- [ ] Topic normalization where required
- [ ] Automated database migrations
- [ ] Indexing and query optimization where necessary

### Online Judge

- [ ] Test harness generation
- [ ] Execution against multiple test cases
- [ ] Expected output validation
- [ ] Submission verdict generation
- [ ] Persistent submission results
- [ ] Memory restrictions
- [ ] Secure execution sandbox
- [ ] Additional programming languages

### Backend

- [ ] REST API endpoints
- [ ] Problem searching, filtering and pagination
- [ ] Code submission endpoint
- [ ] Submission status endpoint
- [ ] User authentication
- [ ] User progress tracking
- [ ] Concurrent submission management
- [ ] Background jobs and persistent queues if required
- [ ] Failure recovery and retry mechanisms

### Frontend

- [ ] Company-wise problem catalogue
- [ ] Difficulty and topic filters
- [ ] Interactive code editor
- [ ] Custom test case execution
- [ ] Submission results and history
- [ ] User progress dashboard
- [ ] Execution performance statistics

## Current Development Responsibilities

| Contributor | Area |
|---|---|
| Ayush | Code execution engine, backend infrastructure and database integration |
| Shashwat | Reference solutions, test case datasets and problem evaluation data |

## External Datasets

Potential sources for reference solutions and test cases:

- [Company-wise problems](https://github.com/liquidslr/leetcode-company-wise-problems)
- [LeetCode Solutions Dataset](https://huggingface.co/datasets/tkeskin/leetcode-solutions)
- [LeetCodeDataset](https://huggingface.co/datasets/newfacade/LeetCodeDataset)
- [Walkccc LeetCode Solutions](https://github.com/walkccc/LeetCode)

Verify dataset correctness, licensing and redistribution permissions before incorporating external content.

## Database Migrations

Whenever the database structure changes, create a corresponding SQL migration inside the `migrations/` directory.

- `schema.sql` is intended for fresh installations.
- Migration files are intended for upgrading existing installations.
- Avoid deleting and recreating tables unnecessarily.
- Document schema changes in the corresponding pull request.

## Engineering Principles

- Keep the architecture simple and maintainable.
- Introduce technologies only when justified by actual requirements.
- Prefer raw SQL where practical.
- Prioritize data integrity and correctness.
- Keep components modular and replaceable.
- Test functionality before optimizing performance.
- Never commit credentials, API keys, datasets or installed dependencies.

## Contributions

Contributions are welcome. If you are reading this repository and would like to contribute, feel free to pick an unfinished feature from the development roadmap.

Before starting work, update your local repository:

```bash
git switch main
git pull origin main
```

Create a separate feature branch:

```bash
git switch -c feature/feature-name
```

After implementing and testing your changes:

```bash
git add .
git commit -m "Implement feature"
git push -u origin feature/feature-name
```

Open a pull request describing your changes, implementation decisions and testing.

Avoid pushing unfinished changes directly to the main branch.

## Contributors

- Ayush
- Shashwat

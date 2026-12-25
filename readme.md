# AnandCode

A company-wise coding practice platform built using Node.js, Express, PostgreSQL and a custom C++ execution engine.

## Prerequisites

- Git
- Node.js and npm
- PostgreSQL
- Python
- GCC/G++ (available on PATH)

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/feinedtepis/AnandCode.git
cd AnandCode
npm install
```

### 2. Configure PostgreSQL

Create a database named `anandcode` using pgAdmin or psql.

Create a `.env` file in the project root:

```env
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=anandcode
```

Update the credentials according to your PostgreSQL configuration.

### 3. Set up the database

Execute the SQL files in the following order:

```bash
psql -U postgres -d anandcode -f migrations/schema.sql
psql -U postgres -d anandcode -f migrations/add_description.sql
```

Alternatively, execute both files in the same order using the pgAdmin Query Tool.

### 4. Import company-wise problems

Download the company-wise problem dataset:

```bash
git clone https://github.com/liquidslr/leetcode-company-wise-problems.git dataset
```

Import the dataset into PostgreSQL:

```bash
node import.js
```

### 5. Import problem descriptions

Install the required Python dependency:

```bash
python -m pip install datasets
```

Download the solutions dataset for authorized local use:

```bash
python download_dataset.py
```

Import the problem descriptions into PostgreSQL:

```bash
node import_description.js
```

### 6. Start the server

```bash
node server.js
```

The backend runs at:

```
http://127.0.0.1:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/problems` | Retrieve problems |
| GET | `/problems?search=coin` | Search problems by title |
| GET | `/problems/:id` | Retrieve problem details |
| POST | `/execute` | Compile and execute C++ code |

## Testing

Verify database contents:

```bash
node test.js
```

Test the C++ executor:

```bash
node test-exec.js
```

Test the API using curl:

```bash
curl http://127.0.0.1:3000/problems
```

```bash
curl "http://127.0.0.1:3000/problems?search=coin"
```

```bash
curl http://127.0.0.1:3000/problems/1
```

## Contributing

Pull the latest changes and create a feature branch:

```bash
git switch main
git pull origin main
git switch -c feature/your-feature
```

Commit your changes and open a pull request.

- Keep database migrations inside `migrations/`.
- Do not commit `.env`, `node_modules/` or downloaded datasets.
- The execution engine is intended for trusted local code only. Do not expose it publicly without proper sandboxing and resource isolation.

## Contributors

- Ayush
- Shashwat
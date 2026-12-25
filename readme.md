# AnandCode

A company-wise coding practice platform built using Node.js, Express, PostgreSQL and a custom C++ execution engine.

## Prerequisites

Make sure you have the following installed:

- Git
- Node.js
- PostgreSQL
- Python
- GCC/G++ (added to PATH)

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

Change the credentials and port according to your PostgreSQL installation.

### 3. Initialize the database

Run the initial schema:

```bash
psql -U postgres -h localhost -p 5432 -d anandcode -f migrations/schema.sql
```

Alternatively, execute the SQL file using pgAdmin.

For existing databases, apply any pending SQL migrations from the `migrations/` folder.

### 4. Import company-wise problems

Download the dataset:

```bash
git clone https://github.com/liquidslr/leetcode-company-wise-problems.git dataset
```

Import it into PostgreSQL:

```bash
node import.js
```

### 5. Import problem descriptions

For authorized local dataset use, install the Python dependency:

```bash
python -m pip install datasets
```

Download the dataset and import the descriptions:

```bash
python download_dataset.py
node import_descriptions.js
```

Ensure the description column exists before importing. If necessary, execute `migrations/add_description.sql`.

### 6. Start the server

```bash
node server.js
```

The backend is available at:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/problems` | Retrieve problems |
| GET | `/problems?search=coin` | Search problems by title |
| GET | `/problems/:id` | Retrieve a specific problem and its description |
| POST | `/execute` | Execute C++ code |

### Code Execution Example

Send a POST request to `/execute` with the following JSON body:

```json
{
    "code": "#include <iostream>\nint main() { std::cout << 10 + 20; }",
    "input": ""
}
```

The executor is currently intended for trusted local code only.

## Testing

```bash
node test.js
node test-executor.js
```

## Contributing

Pull the latest changes before starting work:

```bash
git switch main
git pull origin main
git switch -c feature/your-feature
```

Implement your changes, commit them and open a pull request.

Keep database changes inside the `migrations/` directory. Do not commit `.env`, downloaded datasets or `node_modules/`.

## Contributors

- Ayush
- Shashwat
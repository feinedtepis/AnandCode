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
psql -U postgres -d anandcode -f migrations/add_testcases.sql
```

Alternatively, execute all three files in the same order using the pgAdmin Query Tool.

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

### 6. Import test cases

Keep your downloaded `solutions.jsonl` in the project root.

```bash
node import_testcases.js
```

If you already have your database and problem descriptions from the original project,
you only need to run `migrations/add_testcases.sql` (in pgAdmin or psql) and then
`node import_testcases.js`. There is no need to recreate the database.

The first five supported problems are Two Sum, Add Two Numbers, Longest
Substring Without Repeating Characters, Median of Two Sorted Arrays, and
Longest Palindromic Substring. Each has its own input format, output format,
constraints and checker type. The importer reads the dataset line by line,
validates both the input and expected output, skips invalid cases and avoids
inserting an existing input/output pair again.

Other problems remain available for practice but have `judge_ready: false`
until we add their formats and validation in `import_testcases.js`. The full
100 MB dataset is not bundled; use your existing local copy.

### 7. Start the server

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
| POST | `/submit` | Judge a complete C++ program against stored test cases |

## Submit a solution

1. Search for the problem using `GET /problems?search=Two%20Sum`.
2. Use its real database `id`, not its LeetCode question number.
3. Retrieve `GET /problems/:id` for its input format, output format and constraints.
   Only problems with `judge_ready: true` can be submitted.
4. Use Postman, curl or your frontend to send a JSON body to `POST /submit`.
   The program must contain its own includes and main function. The server does
   not add any wrapper code. Print only the required answer.

Example body (replace the example ID with your actual database ID):

```json
{
  "problemId": 1,
  "code": "#include <iostream>\n#include <vector>\nusing namespace std;\nint main() { int n, target; cin >> n; vector<int> nums(n); for(int i=0;i<n;i++) cin>>nums[i]; cin>>target; for(int i=0;i<n;i++) for(int j=i+1;j<n;j++) if(nums[i]+nums[j]==target){cout<<i<<\" \"<<j; return 0;} return 0; }"
}
```

Two Sum expects the array length, all elements and the target via cin. The
checker accepts the two correct indices in either order. The judge compiles
once, runs the same executable separately for each test case and deletes the
temporary files when judging finishes. The response contains passed/total counts
and individual statuses; hidden input and expected output are not returned.
Reference solutions are never executed during submissions.

## Checker types

| Type | Expected program output |
|---|---|
| EXACT | Exact text, allowing an optional final newline |
| ORDERED_ARRAY | Space-separated values in the correct order |
| UNORDERED_ARRAY | Space-separated values in any order, preserving duplicates |
| OUTER_UNORDERED | JSON nested array; outer order ignored, inner order preserved |
| FULLY_UNORDERED | JSON nested array; inner and outer order ignored |
| FLOAT_TOLERANCE | One finite decimal number, within absolute tolerance 0.00001 |
| PREFIX_MATCH | Space-separated output; compare against the stored expected prefix |
| OPERATION_SEQUENCE | JSON array of operation results in order |
| CUSTOM_VALIDATOR | Manually implemented rules for a particular problem |

For median, use sufficient output precision (for example, fixed and setprecision(5)).
The generic text/array checkers use the documented token format; the JSON nested
array checker supports strings and safe integers. Large JSON integers and other
advanced cases require a specialist checker before enabling those problems.
The current custom validator checks that a longest palindromic substring is
present in the original string and has the verified optimal length. Other
custom problems must be implemented and verified before being enabled.

## Testing

Run the local checker and judge tests (no PostgreSQL required):

```bash
node test-judge.js
```

Optionally run all supported, validated cases from your local dataset as well:

```bash
node test-judge.js solutions.jsonl
```

These tests use complete C++ programs and also verify wrong answers,
compilation errors, runtime errors and time limits. They do not connect to
PostgreSQL or exercise the HTTP endpoints.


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
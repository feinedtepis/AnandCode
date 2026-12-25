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
psql -U postgres -d anandcode -f migrations/add_general_import.sql
```

Alternatively, execute all four files in the same order using the pgAdmin Query Tool.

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

### 6. Import the original five problems

Keep your downloaded `solutions.jsonl` in the project root.

```bash
node import_testcases.js
```

If you already have your database and problem descriptions from the original project,
run any missing migrations, including `migrations/add_general_import.sql` (in pgAdmin or psql), and then
`node import_testcases.js`. There is no need to recreate the database.

The first five supported problems are Two Sum, Add Two Numbers, Longest
Substring Without Repeating Characters, Median of Two Sorted Arrays, and
Longest Palindromic Substring. Each has its own input format, output format,
constraints and checker type. The importer reads the dataset line by line,
validates both the input and expected output, skips invalid cases and avoids
inserting an existing input/output pair again.

The full 100 MB dataset is not bundled; use your existing local copy.

### 7. General importer for the remaining dataset

If you are upgrading a working copy with the original five judged problems,
run only the new migration `migrations/add_general_import.sql` before starting
this version of the server. It preserves the existing rows and adds
`judge_quality` to problems and `source` to test cases.

Run the preparation script using the local dataset:

```powershell
python prepare_dataset.py
```

It reads `solutions.jsonl`, creates `prepared_testcases.jsonl` and writes a
per-question audit to `judge_coverage.csv`. This uses Python's standard library
only. It does not execute the downloaded C++, Python code or test assertions.
It reads ordinary literal values, checks types/basic constraints, selects
a supported checker, and formats the input and expected output. Where a
problem description includes a parseable example, it prioritizes that example.
Some mutation/peak/course questions have explicit answer rules.

On the supplied dataset, 3,563 records were scanned. The five existing problems
are preserved. The general preparation produced 2,628 additional questions
and 247,714 prepared cases: 7,525 description-example/rule-checked cases and
240,189 dataset-only cases. There were 12,138 malformed, type/constraint-invalid
or conflicting cases filtered. A further 930 records require missing data or
manual checker/format work. The audit lists reasons. Counts may change with
another dataset version.

**Recommended import (lower-risk, fewer cases):**

```powershell
node import_general_testcases.js --add-missing
```

This imports only parseable examples from the problem statement and cases
with implemented answer checks. These are not an independent proof of all
constraints, optimality, or complete test coverage. 2,580 additional problems
in this dataset have at least one such case.

**Optional broad import (more cases, lower confidence):**

```powershell
node import_general_testcases.js --add-missing --dataset-tests
```

This explicitly includes dataset-only candidates. They have passed format/type
checks, not independent algorithmic verification. Some expected answers or
constraints may still be wrong, and automatic checker selection may miss
problem-specific alternate answers. Use this mode only for provisional local
practice. The response includes `judgeQuality: "dataset_unverified"` when
unverified tests are involved. It is not an official judge.

The optional `--add-missing` flag adds prepared problems that do not exist in
the company-wise database. It does not invent company relationships. A missing
company reported by the original test script is expected for these new rows.
Omit this flag to restrict importing to problems already in your database.
If any of the original five are missing, use
`node import_testcases.js --add-missing` after the migrations.

Re-running the importer avoids duplicate inputs for general problems and
does not replace already stored expected answers or the original five
settings. Running the lower-risk mode after the broad mode will not delete
existing dataset-only test cases or change their quality to checked.
Use a separate database for the broad mode if you want to keep the original
checked cases separate.

### General question formats

The original five problems keep exactly the same plain-text formats and checker
settings. Other problems have automatically generated input and output format
instructions in `GET /problems/:id`.

- Scalars: one value per line (integers, booleans as 0/1, decimals).
- Strings and characters: one whole line; use getline.
- Numeric arrays: first line is the count; next line contains the elements.
- Nested arrays: outer count, then each inner count and its elements.
- String arrays: count, then one whole line per string.
- Binary trees: number of level-order entries, then those entries separated by
  spaces, with `null` for missing nodes. Linked lists use length + values.
- Numeric scalar outputs: print the answer, with adequate decimal precision.
- Most new array outputs: print a JSON array with brackets and commas
  (quote strings); no C++ JSON library is required for simple numeric arrays.
- Mutation problems: print the modified array or the kept prefix as instructed.
- Full C++ programs are always required. No wrapper is generated.

For a mixture of strings and numeric fields, read explicit lines using getline
and parse numeric lines with istringstream, keeping empty lines. Reading a
string via cin can lose spaces. For example, House Robber reads `4\n1 2 3 1\n`
and prints `4`. Valid Parentheses reads the full string and prints true/false
or 1/0. 3Sum prints a nested JSON array such as `[[-1,-1,2],[-1,0,1]]`.

Checkers now include precise integer text comparison (BigInt), booleans,
relative floating-point comparison, JSON arrays, unordered JSON arrays, tree
serialization, mutation output checks, alternate peak indices and topological
orders. General JSON arrays reject unsafe large integer values; use the
ordinary integer checker for single 64-bit integer results. Advanced return
values, missing C++ data, interactive problems and detected unresolved
multiple-answer cases stay unready.

### 8. Start the server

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

For the expanded checkers and full prepared file:

```powershell
node test-general.js prepared_testcases.jsonl
```

This verifies checker compatibility for all prepared output values and executes
several complete example C++ programs. It does not prove dataset-provided
answers are correct or exercise a real PostgreSQL connection. The existing
local tests below are still available.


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
import json

with open("solutions.jsonl", encoding="utf-8") as f:
    rows = [json.loads(line) for line in f]

print("Total problems:", len(rows))

for field in ["task_id", "cpp", "input_output",
              "problem_description", "entry_point"]:
    print(field, ":", sum(bool(row[field]) for row in rows))

complete = [
    row for row in rows
    if all(row[field] for field in [
        "task_id",
        "cpp",
        "input_output",
        "problem_description",
        "entry_point"
    ])
]

print("Complete problems:", len(complete))
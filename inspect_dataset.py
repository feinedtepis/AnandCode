// Print a quick summary of the downloaded JSONL dataset before importing it.
import json


def main():
    with open("solutions.jsonl", encoding="utf-8") as dataset_file:
        rows = [json.loads(line) for line in dataset_file if line.strip()]

    print("Total records:", len(rows))

    fields = ["task_id", "cpp", "input_output", "problem_description", "entry_point"]
    for field in fields:
        count = sum(bool(row.get(field)) for row in rows)
        print(f"{field}: {count}")

    required_fields = ["task_id", "cpp", "input_output", "problem_description", "entry_point"]
    complete_rows = []
    for row in rows:
        if all(row.get(field) for field in required_fields):
            complete_rows.append(row)

    print("Complete records:", len(complete_rows))


if __name__ == "__main__":
    main()

from datasets import load_dataset

ds = load_dataset(
    "tkeskin/leetcode-solutions",
    "base",
    split="train"
)

print("Total problems:", len(ds))
print("Columns:", ds.column_names)

ds.to_json("solutions.jsonl")
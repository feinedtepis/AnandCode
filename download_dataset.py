# Download the training split to a local JSONL file for description import.
# Install its dependency first with: python -m pip install -r requirements.txt
from datasets import load_dataset


def main():
    dataset = load_dataset(
        "tkeskin/leetcode-solutions",
        "base",
        split="train"
    )

    print("Problems available in dataset:", len(dataset))
    print("Dataset columns:", dataset.column_names)

    # JSON Lines is easy for the Node.js import scripts to read one row at a time.
    dataset.to_json("solutions.jsonl")
    print("Saved dataset to solutions.jsonl")


if __name__ == "__main__":
    main()

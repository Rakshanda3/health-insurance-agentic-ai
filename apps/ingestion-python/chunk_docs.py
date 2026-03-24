from pathlib import Path
import json

DOCS_DIR = Path("../../docs/sample-policies")
OUT_FILE = Path("./chunks.json")


def simple_chunk(text: str, max_chars: int = 400):
    text = text.strip()
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + max_chars, len(text))
        chunks.append(text[start:end].strip())
        start = end
    return [c for c in chunks if c]


def main():
    rows = []
    for file in DOCS_DIR.glob("*.md"):
        text = file.read_text(encoding="utf-8")
        chunks = simple_chunk(text)
        for i, chunk in enumerate(chunks):
            rows.append(
                {
                    "chunk_id": f"{file.stem}-chunk-{i}",
                    "source_id": file.stem,
                    "doc_type": "policy",
                    "text": chunk,
                }
            )

    OUT_FILE.write_text(json.dumps(rows, indent=2), encoding="utf-8")
    print(f"Wrote {len(rows)} chunks to {OUT_FILE}")


if __name__ == "__main__":
    main()
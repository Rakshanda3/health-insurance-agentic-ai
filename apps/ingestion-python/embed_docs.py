import json
from pathlib import Path
from sentence_transformers import SentenceTransformer

CHUNKS_FILE = Path("./chunks.json")
OUT_FILE = Path("./embedded_chunks.json")
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


def main():
    rows = json.loads(CHUNKS_FILE.read_text(encoding="utf-8"))
    model = SentenceTransformer(MODEL_NAME)
    texts = [r["text"] for r in rows]
    vectors = model.encode(texts, normalize_embeddings=True).tolist()

    out = []
    for row, vector in zip(rows, vectors):
        out.append({**row, "vector": vector})

    OUT_FILE.write_text(json.dumps(out), encoding="utf-8")
    print(f"Embedded {len(out)} chunks into {OUT_FILE}")


if __name__ == "__main__":
    main()
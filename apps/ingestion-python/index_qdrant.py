import json
from pathlib import Path
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

EMBEDDED_FILE = Path("./embedded_chunks.json")
QDRANT_URL = "http://localhost:6333"
COLLECTION = "insurance_policy_chunks"


def main():
    rows = json.loads(EMBEDDED_FILE.read_text(encoding="utf-8"))
    client = QdrantClient(url=QDRANT_URL)

    dim = len(rows[0]["vector"])

    client.recreate_collection(
        collection_name=COLLECTION,
        vectors_config=VectorParams(size=dim, distance=Distance.COSINE),
    )

    points = []
    for idx, row in enumerate(rows):
        points.append(
            PointStruct(
                id=idx + 1,
                vector=row["vector"],
                payload={
                    "chunk_id": row["chunk_id"],
                    "source_id": row["source_id"],
                    "doc_type": row["doc_type"],
                    "text": row["text"],
                },
            )
        )

    client.upsert(collection_name=COLLECTION, points=points)
    print(f"Indexed {len(points)} points into {COLLECTION}")


if __name__ == "__main__":
    main()
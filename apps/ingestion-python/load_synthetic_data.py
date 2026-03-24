import sqlite3
import json
from pathlib import Path

DB_PATH = Path("../../storage/insurance.db")
DATA_DIR = Path("../../data/synthetic")


def main():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    cur.execute("DROP TABLE IF EXISTS members")
    cur.execute("DROP TABLE IF EXISTS claims")
    cur.execute("DROP TABLE IF EXISTS prior_auth_rules")

    cur.execute(
        """
        CREATE TABLE members (
            member_id TEXT PRIMARY KEY,
            name TEXT,
            plan_id TEXT,
            status TEXT,
            deductible_remaining REAL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE claims (
            claim_id TEXT PRIMARY KEY,
            member_id TEXT,
            procedure_code TEXT,
            diagnosis_code TEXT,
            date_of_service TEXT,
            status TEXT,
            denial_code TEXT,
            prior_auth_id TEXT,
            amount REAL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE prior_auth_rules (
            procedure_code TEXT PRIMARY KEY,
            category TEXT,
            prior_auth_required INTEGER,
            required_documents TEXT
        )
        """
    )

    members = json.loads((DATA_DIR / "members.json").read_text())
    claims = json.loads((DATA_DIR / "claims.json").read_text())
    rules = json.loads((DATA_DIR / "prior_auth_rules.json").read_text())

    cur.executemany(
        "INSERT INTO members VALUES (?, ?, ?, ?, ?)",
        [
            (
                m["member_id"],
                m["name"],
                m["plan_id"],
                m["status"],
                m["deductible_remaining"],
            )
            for m in members
        ],
    )

    cur.executemany(
        "INSERT INTO claims VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                c["claim_id"],
                c["member_id"],
                c["procedure_code"],
                c["diagnosis_code"],
                c["date_of_service"],
                c["status"],
                c["denial_code"],
                c["prior_auth_id"],
                c["amount"],
            )
            for c in claims
        ],
    )

    cur.executemany(
        "INSERT INTO prior_auth_rules VALUES (?, ?, ?, ?)",
        [
            (
                r["procedure_code"],
                r["category"],
                int(r["prior_auth_required"]),
                json.dumps(r["required_documents"]),
            )
            for r in rules
        ],
    )

    conn.commit()
    conn.close()
    print(f"Loaded synthetic data into {DB_PATH}")


if __name__ == "__main__":
    main()
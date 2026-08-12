"""
Simple ad-hoc migration to add new repository columns if they do not exist.
Run manually (not automatically) after deploying code changes:

    python -m backend.scripts.migrate_add_repository_fields

This script is intentionally small and non-destructive: it only
adds columns with NULL allowed defaults so it is safe to run against
an existing production database.
"""
from app.db.session import engine

ALTERS = [
    "ALTER TABLE repositories ADD COLUMN IF NOT EXISTS full_name VARCHAR(511);",
    "ALTER TABLE repositories ADD COLUMN IF NOT EXISTS description TEXT;",
    "ALTER TABLE repositories ADD COLUMN IF NOT EXISTS default_branch VARCHAR(255);",
    "ALTER TABLE repositories ADD COLUMN IF NOT EXISTS status VARCHAR(50);",
    "ALTER TABLE repositories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();",
]


def main():
    with engine.connect() as conn:
        for sql in ALTERS:
            conn.execute(sql)
            print(f"Executed: {sql}")


if __name__ == "__main__":
    main()

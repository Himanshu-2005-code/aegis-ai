"""
Dev-only helper to fund a user's credit balance directly, bypassing
payment. There is no Razorpay integration yet, so this is currently the
only way to get credits onto an account for manual/local testing of the
credit-gated analysis endpoint.

    python -m scripts.grant_credits --username octocat --amount 100

Writes a real, properly-tagged ledger entry via credit_service.add_credits
(reason "purchase", reference "dev_grant") - not a raw balance edit - so
the ledger stays internally consistent.
"""
import argparse

from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.user import User
from app.services.credit_service import add_credits, get_balance
from app.services.errors import UserNotFoundError


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--username", required=True, help="GitHub username of the account to credit")
    parser.add_argument("--amount", type=int, required=True, help="Number of credits to add (must be positive)")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        user = db.scalar(select(User).where(User.username == args.username))
        if user is None:
            raise SystemExit(f"No user found with username '{args.username}'. Log in via GitHub first.")

        add_credits(db, user.id, args.amount, reference="dev_grant")
        print(f"Granted {args.amount} credits to '{args.username}'. New balance: {get_balance(db, user.id)}")
    except UserNotFoundError as exc:
        raise SystemExit(str(exc))
    finally:
        db.close()


if __name__ == "__main__":
    main()

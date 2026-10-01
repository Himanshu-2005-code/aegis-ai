import pytest
from sqlalchemy.exc import IntegrityError

from app.models.repository import Repository
from app.models.user import PLAN_FREE, PLAN_PAID, User


def _make_user(db_session, **overrides) -> User:
    defaults = {
        "username": "octocat",
        "email": "octocat@example.com",
        "github_id": 583231,
    }
    defaults.update(overrides)
    user = User(**defaults)
    db_session.add(user)
    db_session.commit()
    return user


def test_new_user_defaults_to_the_free_plan(db_session):
    user = _make_user(db_session)

    db_session.refresh(user)

    assert user.plan == PLAN_FREE


def test_user_can_be_created_on_the_paid_plan(db_session):
    user = _make_user(db_session, plan=PLAN_PAID)

    db_session.refresh(user)

    assert user.plan == PLAN_PAID


def test_github_id_must_be_unique(db_session):
    _make_user(db_session, username="octocat", email="octocat@example.com", github_id=583231)

    with pytest.raises(IntegrityError):
        _make_user(db_session, username="someone-else", email="someone-else@example.com", github_id=583231)


def test_repository_can_be_linked_to_its_owning_user(db_session):
    user = _make_user(db_session)
    repository = Repository(
        user_id=user.id,
        github_id=1296269,
        owner="octocat",
        name="Hello-World",
        full_name="octocat/Hello-World",
        url="https://github.com/octocat/Hello-World",
        default_branch="main",
    )
    db_session.add(repository)
    db_session.commit()

    db_session.refresh(user)
    db_session.refresh(repository)

    assert repository.owner_user.id == user.id
    assert repository in user.repositories


def test_repository_owner_is_nullable_for_pre_auth_data(db_session):
    # Repositories imported before login existed have no owner, and that
    # must stay valid - this isn't a migration default to backfill away.
    repository = Repository(
        user_id=None,
        github_id=1296270,
        owner="octocat",
        name="Spoon-Knife",
        full_name="octocat/Spoon-Knife",
        url="https://github.com/octocat/Spoon-Knife",
        default_branch="main",
    )
    db_session.add(repository)
    db_session.commit()

    db_session.refresh(repository)

    assert repository.owner_user is None


def test_deleting_a_user_does_not_delete_their_repositories(db_session):
    user = _make_user(db_session)
    repository = Repository(
        user_id=user.id,
        github_id=1296271,
        owner="octocat",
        name="Another-Repo",
        full_name="octocat/Another-Repo",
        url="https://github.com/octocat/Another-Repo",
        default_branch="main",
    )
    db_session.add(repository)
    db_session.commit()
    repository_id = repository.id

    db_session.delete(user)
    db_session.commit()

    db_session.refresh(repository)
    assert repository.id == repository_id
    assert repository.user_id is None

import pytest

from app.services.rule_engine import (
    DEBUG_STATEMENT,
    LARGE_ADDITION,
    MISSING_TESTS,
    TODO_ADDED,
    _parse_added_lines,
    run_deterministic_rule_engine,
)
from tests.factories import (
    create_analysis_run,
    create_pull_request,
    create_repository,
    make_analysis_context,
    make_changed_file,
)


@pytest.fixture
def analysis_run(db_session):
    repository = create_repository(db_session)
    pull_request = create_pull_request(db_session, repository)
    return create_analysis_run(db_session, pull_request)


# --- _parse_added_lines -----------------------------------------------------


def test_parse_added_lines_single_hunk():
    patch = (
        "@@ -1,3 +1,4 @@\n"
        " unchanged line\n"
        "-removed line\n"
        "+added line one\n"
        "+added line two\n"
    )

    assert _parse_added_lines(patch) == [
        (2, "added line one"),
        (3, "added line two"),
    ]


def test_parse_added_lines_multiple_hunks():
    patch = (
        "@@ -1,2 +1,2 @@\n"
        "-old line\n"
        "+new line one\n"
        "@@ -10,2 +11,3 @@\n"
        " context line\n"
        "+new line two\n"
        "+new line three\n"
    )

    assert _parse_added_lines(patch) == [
        (1, "new line one"),
        (12, "new line two"),
        (13, "new line three"),
    ]


def test_parse_added_lines_ignores_diff_file_headers():
    patch = (
        "--- a/app.py\n"
        "+++ b/app.py\n"
        "@@ -1,1 +1,2 @@\n"
        "-old\n"
        "+new\n"
        "+extra\n"
    )

    assert _parse_added_lines(patch) == [(1, "new"), (2, "extra")]


def test_parse_added_lines_returns_empty_for_no_patch():
    assert _parse_added_lines(None) == []
    assert _parse_added_lines("") == []


# --- TODO/FIXME detection ----------------------------------------------------


def test_todo_comment_produces_finding(db_session, analysis_run):
    patch = "@@ -0,0 +1,2 @@\n+def add(a, b):\n+    # TODO: handle overflow\n"
    context = make_analysis_context(
        [make_changed_file("app.py", patch, additions=2)]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    finding = findings[0]
    assert finding.rule_id == TODO_ADDED
    assert finding.severity == "low"
    assert finding.file_path == "app.py"
    assert finding.line_number == 2
    assert finding.confidence == 0.8
    assert finding.description == (
        "The diff introduces a TODO or FIXME comment, which can silently leave follow-up work "
        "for later: # TODO: handle overflow"
    )


# --- debug-statement detection ----------------------------------------------


def test_print_statement_produces_low_severity_finding(db_session, analysis_run):
    patch = "@@ -0,0 +1,1 @@\n+print('debug value:', value)\n"
    context = make_analysis_context([make_changed_file("app.py", patch, additions=1)])

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    assert findings[0].rule_id == DEBUG_STATEMENT
    assert findings[0].severity == "low"
    assert findings[0].line_number == 1


def test_breakpoint_produces_medium_severity_finding(db_session, analysis_run):
    patch = "@@ -0,0 +1,1 @@\n+breakpoint()\n"
    context = make_analysis_context([make_changed_file("app.py", patch, additions=1)])

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    assert findings[0].rule_id == DEBUG_STATEMENT
    assert findings[0].severity == "medium"


# --- large-addition detection -------------------------------------------------


def test_large_addition_is_flagged(db_session, analysis_run):
    added_lines = "\n".join(f"+value_{i} = {i}" for i in range(200))
    patch = f"@@ -0,0 +1,200 @@\n{added_lines}\n"
    context = make_analysis_context(
        # Use a test-file name so the missing-tests rule stays out of this assertion.
        [make_changed_file("tests/test_large.py", patch, additions=200)]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    assert findings[0].rule_id == LARGE_ADDITION
    assert findings[0].severity == "medium"
    assert findings[0].file_path == "tests/test_large.py"
    assert findings[0].line_number is None


# --- missing-tests detection --------------------------------------------------


def test_missing_tests_flagged_for_large_untested_change(db_session, analysis_run):
    context = make_analysis_context(
        [make_changed_file("app.py", "", additions=40, deletions=0)]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    assert findings[0].rule_id == MISSING_TESTS
    assert findings[0].file_path == "app.py"
    assert findings[0].line_number is None


def test_missing_tests_not_flagged_when_test_file_included(db_session, analysis_run):
    context = make_analysis_context(
        [
            make_changed_file("app.py", "", additions=40, deletions=0),
            make_changed_file("tests/test_app.py", "", additions=5, deletions=0),
        ]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert findings == []


def test_missing_tests_not_flagged_below_threshold(db_session, analysis_run):
    context = make_analysis_context(
        [make_changed_file("app.py", "", additions=39, deletions=0)]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert findings == []


# --- deduplication -------------------------------------------------------------


def test_duplicate_findings_are_deduplicated(db_session, analysis_run):
    patch = "@@ -0,0 +1,1 @@\n+    # TODO: dedupe me\n"
    context = make_analysis_context(
        [
            make_changed_file("app.py", patch, additions=1),
            make_changed_file("app.py", patch, additions=1),
        ]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    assert len(findings) == 1
    assert findings[0].rule_id == TODO_ADDED


# --- multiple files/hunks ------------------------------------------------------


def test_multiple_files_produce_independent_findings(db_session, analysis_run):
    todo_patch = "@@ -0,0 +1,1 @@\n+    # TODO: fix this\n"
    debug_patch = "@@ -0,0 +1,1 @@\n+print('trace')\n"
    context = make_analysis_context(
        [
            make_changed_file("a.py", todo_patch, additions=1),
            make_changed_file("b.py", debug_patch, additions=1),
        ]
    )

    findings = run_deterministic_rule_engine(db_session, analysis_run, context)

    by_file = {finding.file_path: finding for finding in findings}
    assert len(findings) == 2
    assert by_file["a.py"].rule_id == TODO_ADDED
    assert by_file["a.py"].line_number == 1
    assert by_file["b.py"].rule_id == DEBUG_STATEMENT
    assert by_file["b.py"].line_number == 1

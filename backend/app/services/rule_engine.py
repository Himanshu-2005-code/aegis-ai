import re
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models.analysis_run import AnalysisRun
from app.models.finding import Finding
from app.schemas.analysis_run import AnalysisContext, AnalysisContextChangedFile

TODO_ADDED = "TODO_ADDED"
DEBUG_STATEMENT = "DEBUG_STATEMENT"
LARGE_ADDITION = "LARGE_ADDITION"
MISSING_TESTS = "MISSING_TESTS"

TODO_FIXME_RE = re.compile(r"(?i)(?:#|//|/\*+|<!--|--)\s*(?:TODO|FIXME)\b")
DEBUG_RE = re.compile(
    r"(?i)(?:\bprint\s*\(|\bpprint\s*\(|\bbreakpoint\s*\(|\bpdb\.set_trace\s*\(|"
    r"^\s*debugger\b|\bconsole\.log\s*\()"
)
TEST_FILE_RE = re.compile(r"(?:^|/)(?:test_.*|.*_test\.py|tests?/|.*\.spec\.|.*\.test\.)", re.IGNORECASE)


@dataclass(frozen=True)
class RuleFindingSpec:
    severity: str
    title: str
    description: str
    file_path: str | None
    line_number: int | None
    rule_id: str
    confidence: float


def run_deterministic_rule_engine(db: Session, analysis_run: AnalysisRun, context: AnalysisContext) -> list[Finding]:
    findings: list[Finding] = []
    seen: set[tuple[str, str | None, int | None]] = set()

    for changed_file in context.changed_files:
        file_findings = _analyze_changed_file(analysis_run.id, changed_file)
        for finding in file_findings:
            key = (finding.rule_id or "", finding.file_path, finding.line_number)
            if key not in seen:
                seen.add(key)
                findings.append(finding)

    missing_tests_finding = _missing_tests_finding(analysis_run.id, context)
    if missing_tests_finding is not None:
        finding = _build_finding(analysis_run.id, missing_tests_finding)
        key = (finding.rule_id or "", finding.file_path, finding.line_number)
        if key not in seen:
            findings.append(finding)

    if findings:
        db.add_all(findings)
        db.flush()

    return findings


def _analyze_changed_file(analysis_run_id: int, changed_file: AnalysisContextChangedFile) -> list[Finding]:
    findings: list[Finding] = []
    added_lines = _parse_added_lines(changed_file.patch)

    for line_number, line_text in added_lines:
        if TODO_FIXME_RE.search(line_text):
            findings.append(
                _build_finding(
                    analysis_run_id,
                    RuleFindingSpec(
                        severity="low",
                        title="TODO/FIXME left in added code",
                        description=(
                            "The diff introduces a TODO or FIXME comment, which can silently leave follow-up work "
                            f"for later: {line_text.strip()}"
                        ),
                        file_path=changed_file.filename,
                        line_number=line_number,
                        rule_id=TODO_ADDED,
                        confidence=0.8,
                    ),
                )
            )

        if DEBUG_RE.search(line_text):
            severity = "medium" if "breakpoint" in line_text.lower() or "pdb.set_trace" in line_text.lower() else "low"
            findings.append(
                _build_finding(
                    analysis_run_id,
                    RuleFindingSpec(
                        severity=severity,
                        title="Debug statement detected in added code",
                        description=(
                            "The patch adds a likely debug artifact such as a print or breakpoint statement. "
                            f"This should be removed before review: {line_text.strip()}"
                        ),
                        file_path=changed_file.filename,
                        line_number=line_number,
                        rule_id=DEBUG_STATEMENT,
                        confidence=0.9 if severity == "medium" else 0.75,
                    ),
                )
            )

    if _count_added_lines(added_lines) >= 200:
        findings.append(
            _build_finding(
                analysis_run_id,
                RuleFindingSpec(
                    severity="medium",
                    title="Very large added block",
                    description=(
                        f"{changed_file.filename} adds {_count_added_lines(added_lines)} lines in a single change. "
                        "Large additions are harder to review and more likely to hide logic issues."
                    ),
                    file_path=changed_file.filename,
                    line_number=None,
                    rule_id=LARGE_ADDITION,
                    confidence=0.75,
                ),
            )
        )

    return findings


def _missing_tests_finding(analysis_run_id: int, context: AnalysisContext) -> RuleFindingSpec | None:
    changed_files = context.changed_files
    if not changed_files:
        return None

    non_test_files = [item.filename for item in changed_files if not _is_test_file(item.filename)]
    test_files = [item.filename for item in changed_files if _is_test_file(item.filename)]
    if not non_test_files or test_files:
        return None

    total_changed_lines = sum(item.additions + item.deletions for item in changed_files if not _is_test_file(item.filename))
    if total_changed_lines < 40:
        return None

    return RuleFindingSpec(
        severity="medium",
        title="No matching test files changed",
        description=(
            "Source files were changed substantially but no test files were updated in the same patch. "
            "This is a heuristic signal that the change may need additional validation coverage."
        ),
        file_path=non_test_files[0],
        line_number=None,
        rule_id=MISSING_TESTS,
        confidence=0.65,
    )


def _build_finding(analysis_run_id: int, spec: RuleFindingSpec) -> Finding:
    return Finding(
        analysis_run_id=analysis_run_id,
        severity=spec.severity,
        status="open",
        title=spec.title,
        description=spec.description,
        file_path=spec.file_path,
        line_number=spec.line_number,
        rule_id=spec.rule_id,
        confidence=spec.confidence,
    )


def _parse_added_lines(patch: str | None) -> list[tuple[int | None, str]]:
    if not patch:
        return []

    results: list[tuple[int | None, str]] = []
    new_line_number: int | None = None

    for raw_line in patch.splitlines():
        if raw_line.startswith("@@"):
            match = re.search(r"^\@\@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? \@\@", raw_line)
            if match:
                new_line_number = int(match.group(1))
            else:
                new_line_number = None
            continue

        if raw_line.startswith("+++ ") or raw_line.startswith("--- ") or raw_line.startswith("\\"):
            continue

        if raw_line.startswith("+") and not raw_line.startswith("+++"):
            results.append((new_line_number, raw_line[1:]))
            if new_line_number is not None:
                new_line_number += 1
            continue

        if raw_line.startswith(" "):
            if new_line_number is not None:
                new_line_number += 1
            continue

        if raw_line.startswith("-"):
            continue

    return results


def _count_added_lines(added_lines: list[tuple[int | None, str]]) -> int:
    return len(added_lines)


def _is_test_file(filename: str) -> bool:
    return bool(TEST_FILE_RE.search(filename))

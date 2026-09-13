import json
from dataclasses import dataclass
from typing import Protocol
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.core.config import settings
from app.models.finding import Finding
from app.schemas.analysis_run import AnalysisContext
from app.services.rule_engine import _parse_added_lines

AI_RULE_IDS = {
    "AI_BUG",
    "AI_SECURITY",
    "AI_CORRECTNESS",
    "AI_MAINTAINABILITY",
    "AI_PERFORMANCE",
    "AI_ARCHITECTURE",
}
SEVERITIES = {"critical", "high", "medium", "low", "info"}

# Shown to the model in the system prompt so it classifies findings into the
# right bucket instead of defaulting everything to AI_BUG - kept next to
# AI_RULE_IDS so the two can't drift apart.
AI_RULE_GUIDANCE = (
    "AI_BUG: the code will behave incorrectly or crash for some input. "
    "AI_SECURITY: a security vulnerability (injection, auth bypass, secret "
    "exposure, unsafe deserialization). "
    "AI_CORRECTNESS: logic that doesn't do what it appears to intend, but "
    "isn't a crash (wrong condition, mishandled edge case). "
    "AI_MAINTAINABILITY: not wrong today, but a future liability (duplication, "
    "unclear naming, missing error handling). "
    "AI_PERFORMANCE: an inefficient algorithm or data structure, unnecessary "
    "repeated work, or a blocking call on a hot path. "
    "AI_ARCHITECTURE: a structural problem - tight coupling, a layering "
    "violation, a leaky abstraction, or a breaking change to a public "
    "interface."
)


@dataclass(frozen=True)
class AIReviewFinding:
    rule_id: str
    severity: str
    title: str
    description: str
    file_path: str | None
    line_number: int | None
    confidence: float


class LLMProvider(Protocol):
    def review(self, prompt: str) -> object:
        ...


class OpenAICompatibleProvider:
    def __init__(self, api_key: str, base_url: str, model: str) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model

    def review(self, prompt: str) -> object:
        payload = json.dumps(
            {
                "model": self.model,
                "temperature": 0,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a focused code reviewer. Return only a JSON object with a "
                            "findings array. Review only supplied changes. Do not invent files or "
                            "lines. Use null for uncertain line numbers. Avoid style nitpicks and "
                            "TODO/debug findings - a separate deterministic check already covers "
                            f"those. Classify each finding's rule_id using this guidance: {AI_RULE_GUIDANCE}"
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
            }
        ).encode("utf-8")
        request = Request(
            f"{self.base_url}/chat/completions",
            data=payload,
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with urlopen(request, timeout=60) as response:
                response_data = json.loads(response.read().decode("utf-8"))
        except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as exc:
            raise RuntimeError("LLM provider request failed") from exc

        try:
            content = response_data["choices"][0]["message"]["content"]
            return json.loads(content)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise RuntimeError("LLM provider returned malformed structured output") from exc


def get_configured_provider() -> LLMProvider | None:
    api_key = settings.LLM_API_KEY or settings.OPENAI_API_KEY
    if settings.LLM_PROVIDER != "openai_compatible" or not api_key:
        return None
    return OpenAICompatibleProvider(
        api_key=api_key,
        base_url=settings.LLM_BASE_URL,
        model=settings.LLM_MODEL,
    )


def get_provider_metadata(provider: LLMProvider) -> dict[str, str]:
    if isinstance(provider, OpenAICompatibleProvider):
        return {
            "provider": "openai_compatible",
            "model": provider.model,
        }
    return {
        "provider": provider.__class__.__name__,
        "model": "unknown",
    }


def review_with_ai(context: AnalysisContext, provider: LLMProvider | None = None) -> list[AIReviewFinding]:
    provider = provider or get_configured_provider()
    if provider is None:
        return []

    prompt = _build_prompt(context)
    return _normalize_findings(provider.review(prompt), context)


def to_persisted_findings(analysis_run_id: int, findings: list[AIReviewFinding]) -> list[Finding]:
    return [
        Finding(
            analysis_run_id=analysis_run_id,
            severity=item.severity,
            status="open",
            title=item.title,
            description=item.description,
            file_path=item.file_path,
            line_number=item.line_number,
            rule_id=item.rule_id,
            confidence=item.confidence,
        )
        for item in findings
    ]


def _build_prompt(context: AnalysisContext) -> str:
    diff_text = "\n\n".join(
        f"FILE: {item.filename}\n{item.patch}" for item in context.changed_files
    )
    return (
        f"Pull request #{context.pull_request.number}: {context.pull_request.title}\n"
        f"Author: {context.pull_request.author}\n"
        f"Review the following persisted diff only:\n\n{diff_text}\n\n"
        "Return {\"findings\": [{\"rule_id\": \"AI_BUG|AI_SECURITY|AI_CORRECTNESS|"
        "AI_MAINTAINABILITY|AI_PERFORMANCE|AI_ARCHITECTURE\", "
        "\"severity\": \"critical|high|medium|low|info\", "
        "\"title\": string, \"description\": string, \"file_path\": string|null, "
        "\"line_number\": integer|null, \"confidence\": number}]}."
    )


def _normalize_findings(raw: object, context: AnalysisContext) -> list[AIReviewFinding]:
    if not isinstance(raw, dict) or not isinstance(raw.get("findings"), list):
        return []

    valid_files = {item.filename for item in context.changed_files}
    added_line_numbers = {
        item.filename: {
            line_number
            for line_number, _ in _parse_added_lines(item.patch)
            if line_number is not None
        }
        for item in context.changed_files
    }
    normalized: list[AIReviewFinding] = []
    seen: set[tuple[str, str | None, int | None]] = set()
    for item in raw["findings"]:
        if not isinstance(item, dict):
            continue
        rule_id = item.get("rule_id")
        severity = item.get("severity")
        title = item.get("title")
        description = item.get("description")
        file_path = item.get("file_path")
        line_number = item.get("line_number")
        confidence = item.get("confidence")
        if (
            not isinstance(rule_id, str)
            or rule_id not in AI_RULE_IDS
            or not isinstance(severity, str)
            or severity not in SEVERITIES
            or not isinstance(title, str)
            or not title.strip()
            or not isinstance(description, str)
            or not description.strip()
            or (file_path is not None and file_path not in valid_files)
            or (line_number is not None and file_path is None)
            or (line_number is not None and (not isinstance(line_number, int) or line_number < 1))
            or (
                line_number is not None
                and file_path is not None
                and line_number not in added_line_numbers.get(file_path, set())
            )
            or not isinstance(confidence, (int, float))
            or not 0 <= float(confidence) <= 1
        ):
            continue
        key = (rule_id, file_path, line_number)
        if key in seen:
            continue
        seen.add(key)
        normalized.append(
            AIReviewFinding(
                rule_id=rule_id,
                severity=severity,
                title=title.strip(),
                description=description.strip(),
                file_path=file_path,
                line_number=line_number,
                confidence=float(confidence),
            )
        )
    return normalized

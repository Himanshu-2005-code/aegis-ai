import json

import pytest
from urllib.error import HTTPError

from app.services import ai_review_service
from app.services.ai_review_service import (
    AI_RULE_GUIDANCE,
    AI_RULE_IDS,
    AIReviewFinding,
    OpenAICompatibleProvider,
    _build_prompt,
    get_configured_provider,
    get_provider_metadata,
    review_with_ai,
    to_persisted_findings,
)
from tests.factories import FakeProvider, make_analysis_context, make_changed_file


def test_every_ai_rule_id_has_guidance_and_is_offered_in_the_prompt():
    # Guards against AI_RULE_IDS gaining a new rule id without the model ever
    # being told what it means or that it's a valid choice.
    for rule_id in AI_RULE_IDS:
        assert rule_id in AI_RULE_GUIDANCE

    prompt = _build_prompt(_simple_context())
    for rule_id in AI_RULE_IDS:
        assert rule_id in prompt


class _FakeHTTPResponse:
    def __init__(self, payload: bytes):
        self._payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *exc_info):
        return False

    def read(self):
        return self._payload


def _simple_context():
    patch = "@@ -0,0 +1,3 @@\n+line one\n+line two\n+line three\n"
    return make_analysis_context([make_changed_file("app.py", patch, additions=3)])


def _context_with_context_line():
    # Line 1 in the new file is an unchanged (context) line; only line 2 was added.
    patch = "@@ -1,3 +1,3 @@\n unchanged\n-old line\n+new line\n"
    return make_analysis_context([make_changed_file("app.py", patch, additions=1, deletions=1)])


def _valid_raw_finding(**overrides):
    finding = {
        "rule_id": "AI_BUG",
        "severity": "high",
        "title": "Off-by-one error",
        "description": "Loop bound looks wrong.",
        "file_path": "app.py",
        "line_number": 2,
        "confidence": 0.85,
    }
    finding.update(overrides)
    return {"findings": [finding]}


# --- normalization: valid findings -------------------------------------------


def test_review_with_ai_normalizes_valid_finding():
    raw = {
        "findings": [
            {
                "rule_id": "AI_BUG",
                "severity": "high",
                "title": "  Off-by-one error  ",
                "description": "  Loop bound looks wrong.  ",
                "file_path": "app.py",
                "line_number": 2,
                "confidence": 0.85,
            }
        ]
    }

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1
    finding = findings[0]
    assert finding.rule_id == "AI_BUG"
    assert finding.severity == "high"
    assert finding.title == "Off-by-one error"
    assert finding.description == "Loop bound looks wrong."
    assert finding.file_path == "app.py"
    assert finding.line_number == 2
    assert finding.confidence == 0.85


@pytest.mark.parametrize(
    "rule_id",
    [
        "AI_BUG",
        "AI_SECURITY",
        "AI_CORRECTNESS",
        "AI_MAINTAINABILITY",
        "AI_PERFORMANCE",
        "AI_ARCHITECTURE",
    ],
)
def test_review_with_ai_accepts_every_known_rule_id(rule_id):
    raw = _valid_raw_finding(rule_id=rule_id)

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1
    assert findings[0].rule_id == rule_id


def test_review_with_ai_accepts_finding_with_no_file_or_line():
    raw = _valid_raw_finding(file_path=None, line_number=None)

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1
    assert findings[0].file_path is None
    assert findings[0].line_number is None


def test_review_with_ai_accepts_finding_with_file_but_no_line():
    raw = _valid_raw_finding(line_number=None)

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1
    assert findings[0].file_path == "app.py"
    assert findings[0].line_number is None


# --- normalization: malformed/invalid findings -------------------------------


def test_review_with_ai_drops_finding_missing_required_field():
    raw = {
        "findings": [
            {
                "rule_id": "AI_BUG",
                "severity": "high",
                # title missing
                "description": "x",
                "file_path": None,
                "line_number": None,
                "confidence": 0.5,
            }
        ]
    }

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_drops_finding_with_invalid_rule_id():
    raw = _valid_raw_finding(rule_id="NOT_A_REAL_RULE")

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_drops_finding_with_invalid_severity():
    raw = _valid_raw_finding(severity="urgent")

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


@pytest.mark.parametrize("confidence", [-0.1, 1.5])
def test_review_with_ai_drops_finding_with_out_of_range_confidence(confidence):
    raw = _valid_raw_finding(confidence=confidence)

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_drops_finding_with_unknown_file_path():
    raw = _valid_raw_finding(file_path="missing.py")

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_drops_finding_with_line_number_but_no_file_path():
    raw = _valid_raw_finding(file_path=None, line_number=2)

    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_drops_finding_on_context_line_not_actually_added():
    context = _context_with_context_line()
    # Line 1 is the unchanged context line, not an added line.
    raw = _valid_raw_finding(line_number=1)

    assert review_with_ai(context, provider=FakeProvider(raw)) == []


def test_review_with_ai_accepts_finding_on_actually_added_line():
    context = _context_with_context_line()
    # Line 2 is the genuinely added line in this patch.
    raw = _valid_raw_finding(line_number=2)

    findings = review_with_ai(context, provider=FakeProvider(raw))

    assert len(findings) == 1
    assert findings[0].line_number == 2


def test_review_with_ai_deduplicates_identical_findings():
    raw = {
        "findings": [
            _valid_raw_finding()["findings"][0],
            {**_valid_raw_finding()["findings"][0], "title": "A different title"},
        ]
    }

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1


@pytest.mark.parametrize(
    "raw",
    [
        ["not", "a", "dict"],
        {"other": 1},
        {"findings": "not-a-list"},
    ],
)
def test_review_with_ai_returns_empty_for_malformed_top_level_response(raw):
    assert review_with_ai(_simple_context(), provider=FakeProvider(raw)) == []


def test_review_with_ai_ignores_non_dict_finding_items():
    raw = {"findings": ["not a dict", _valid_raw_finding()["findings"][0]]}

    findings = review_with_ai(_simple_context(), provider=FakeProvider(raw))

    assert len(findings) == 1


# --- provider configuration/invocation --------------------------------------


def test_review_with_ai_returns_empty_when_no_provider_configured(monkeypatch):
    monkeypatch.setattr(ai_review_service.settings, "LLM_API_KEY", "")
    monkeypatch.setattr(ai_review_service.settings, "OPENAI_API_KEY", "")

    assert review_with_ai(_simple_context()) == []


def test_review_with_ai_propagates_provider_errors():
    with pytest.raises(RuntimeError):
        review_with_ai(_simple_context(), provider=FakeProvider(error=RuntimeError("boom")))


def test_get_configured_provider_returns_none_without_api_key(monkeypatch):
    monkeypatch.setattr(ai_review_service.settings, "LLM_PROVIDER", "openai_compatible")
    monkeypatch.setattr(ai_review_service.settings, "LLM_API_KEY", "")
    monkeypatch.setattr(ai_review_service.settings, "OPENAI_API_KEY", "")

    assert get_configured_provider() is None


def test_get_configured_provider_returns_none_for_unsupported_provider(monkeypatch):
    monkeypatch.setattr(ai_review_service.settings, "LLM_PROVIDER", "some_other_provider")
    monkeypatch.setattr(ai_review_service.settings, "LLM_API_KEY", "secret")

    assert get_configured_provider() is None


def test_get_configured_provider_builds_openai_compatible_provider(monkeypatch):
    monkeypatch.setattr(ai_review_service.settings, "LLM_PROVIDER", "openai_compatible")
    monkeypatch.setattr(ai_review_service.settings, "LLM_API_KEY", "secret")
    monkeypatch.setattr(ai_review_service.settings, "LLM_BASE_URL", "https://example.test/v1")
    monkeypatch.setattr(ai_review_service.settings, "LLM_MODEL", "test-model")

    provider = get_configured_provider()

    assert isinstance(provider, OpenAICompatibleProvider)
    assert provider.api_key == "secret"
    assert provider.base_url == "https://example.test/v1"
    assert provider.model == "test-model"


def test_get_provider_metadata_for_openai_compatible_provider():
    provider = OpenAICompatibleProvider(api_key="secret", base_url="https://example.test/v1", model="test-model")

    assert get_provider_metadata(provider) == {"provider": "openai_compatible", "model": "test-model"}


def test_get_provider_metadata_for_unknown_provider():
    provider = FakeProvider(raw={"findings": []})

    metadata = get_provider_metadata(provider)

    assert metadata == {"provider": "FakeProvider", "model": "unknown"}


# --- OpenAICompatibleProvider transport (mocked, no real network calls) -----


def test_openai_compatible_provider_parses_successful_response(monkeypatch):
    content = json.dumps({"findings": []})
    response_payload = json.dumps({"choices": [{"message": {"content": content}}]}).encode("utf-8")

    def fake_urlopen(request, timeout=60):
        return _FakeHTTPResponse(response_payload)

    monkeypatch.setattr(ai_review_service, "urlopen", fake_urlopen)
    provider = OpenAICompatibleProvider(api_key="secret", base_url="https://example.test/v1", model="test-model")

    assert provider.review("prompt") == {"findings": []}


def test_openai_compatible_provider_sends_expected_request(monkeypatch):
    captured_requests = []

    def fake_urlopen(request, timeout=60):
        captured_requests.append(request)
        content = json.dumps({"findings": []})
        payload = json.dumps({"choices": [{"message": {"content": content}}]}).encode("utf-8")
        return _FakeHTTPResponse(payload)

    monkeypatch.setattr(ai_review_service, "urlopen", fake_urlopen)
    provider = OpenAICompatibleProvider(
        api_key="secret-key", base_url="https://example.test/v1", model="test-model"
    )

    provider.review("Review this diff: some diff content")

    assert len(captured_requests) == 1
    request = captured_requests[0]

    assert request.full_url == "https://example.test/v1/chat/completions"
    assert request.get_header("Authorization") == "Bearer secret-key"
    assert request.get_header("Content-type") == "application/json"

    body = json.loads(request.data.decode("utf-8"))
    assert body["model"] == "test-model"
    assert body["temperature"] == 0

    messages = body["messages"]
    assert len(messages) == 2
    assert messages[0]["role"] == "system"
    assert messages[0]["content"]  # non-empty reviewer instructions
    assert messages[1] == {"role": "user", "content": "Review this diff: some diff content"}


def test_openai_compatible_provider_raises_on_http_error(monkeypatch):
    def fake_urlopen(request, timeout=60):
        raise HTTPError("https://example.test/v1/chat/completions", 500, "error", hdrs=None, fp=None)

    monkeypatch.setattr(ai_review_service, "urlopen", fake_urlopen)
    provider = OpenAICompatibleProvider(api_key="secret", base_url="https://example.test/v1", model="test-model")

    with pytest.raises(RuntimeError):
        provider.review("prompt")


def test_openai_compatible_provider_raises_on_malformed_response_shape(monkeypatch):
    response_payload = json.dumps({"unexpected": "shape"}).encode("utf-8")

    def fake_urlopen(request, timeout=60):
        return _FakeHTTPResponse(response_payload)

    monkeypatch.setattr(ai_review_service, "urlopen", fake_urlopen)
    provider = OpenAICompatibleProvider(api_key="secret", base_url="https://example.test/v1", model="test-model")

    with pytest.raises(RuntimeError):
        provider.review("prompt")


def test_openai_compatible_provider_raises_on_invalid_json_content(monkeypatch):
    response_payload = json.dumps({"choices": [{"message": {"content": "not json"}}]}).encode("utf-8")

    def fake_urlopen(request, timeout=60):
        return _FakeHTTPResponse(response_payload)

    monkeypatch.setattr(ai_review_service, "urlopen", fake_urlopen)
    provider = OpenAICompatibleProvider(api_key="secret", base_url="https://example.test/v1", model="test-model")

    with pytest.raises(RuntimeError):
        provider.review("prompt")


# --- to_persisted_findings ----------------------------------------------------


def test_to_persisted_findings_maps_fields():
    finding = AIReviewFinding(
        rule_id="AI_BUG",
        severity="high",
        title="Off-by-one error",
        description="Loop bound looks wrong.",
        file_path="app.py",
        line_number=2,
        confidence=0.5,
    )

    persisted = to_persisted_findings(analysis_run_id=42, findings=[finding])

    assert len(persisted) == 1
    record = persisted[0]
    assert record.analysis_run_id == 42
    assert record.rule_id == "AI_BUG"
    assert record.severity == "high"
    assert record.title == "Off-by-one error"
    assert record.description == "Loop bound looks wrong."
    assert record.status == "open"
    assert record.file_path == "app.py"
    assert record.line_number == 2
    assert record.confidence == 0.5

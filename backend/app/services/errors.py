class ServiceError(Exception):
    """Base class for service-layer errors."""


class NotFoundError(ServiceError):
    """Raised when a requested entity does not exist."""


class ConflictError(ServiceError):
    """Raised when an operation conflicts with existing data."""


class RepositoryNotFoundError(NotFoundError):
    pass


class PullRequestNotFoundError(NotFoundError):
    pass


class AnalysisNotFoundError(NotFoundError):
    pass


class FindingNotFoundError(NotFoundError):
    pass


class AnalysisPreparationError(ServiceError):
    pass


class UnsynchronizedPullRequestError(AnalysisPreparationError):
    pass


class MissingChangedFilesError(AnalysisPreparationError):
    pass


class MissingPatchError(AnalysisPreparationError):
    pass


class MalformedAnalysisDataError(AnalysisPreparationError):
    pass


class DuplicateActiveAnalysisRunError(ConflictError):
    pass


class DatabaseOperationError(ServiceError):
    pass


class DuplicateRepositoryError(ConflictError):
    pass


class DuplicatePullRequestError(ConflictError):
    pass


class GitHubSyncError(ServiceError):
    pass


class GitHubNotFoundError(GitHubSyncError):
    pass


class GitHubUnauthorizedError(GitHubSyncError):
    pass


class GitHubRateLimitError(GitHubSyncError):
    pass


class GitHubMalformedResponseError(GitHubSyncError):
    pass


class GitHubValidationError(GitHubSyncError):
    pass


class AnalysisRunNotCompletedError(ConflictError):
    pass


class GitHubReviewAlreadyPublishedError(ConflictError):
    pass


class PullRequestChangedSinceAnalysisError(ConflictError):
    pass


class AnalysisRunMismatchError(ConflictError):
    pass


class UserNotFoundError(NotFoundError):
    pass


class InsufficientCreditsError(ServiceError):
    """Raised when an action's cost exceeds the user's credits_balance.
    Not a ConflictError - the request isn't in conflict with existing
    state, it's a real precondition that payment resolves (maps to
    HTTP 402 Payment Required, not 409)."""


class InvalidSessionError(ServiceError):
    """Raised when a session cookie is missing, malformed, expired, or
    signed with a different key - maps to HTTP 401."""


class PackageNotFoundError(NotFoundError):
    """Raised when a billing request names a credit package id that
    doesn't exist in billing_service.CREDIT_PACKAGES."""


class OrderNotFoundError(NotFoundError):
    """Raised when a verify call or webhook references a Razorpay order
    id with no matching CreditOrder row - or one that doesn't belong to
    the requesting user."""


class RazorpayNotConfiguredError(ServiceError):
    """Raised when RAZORPAY_KEY_ID/SECRET aren't set - maps to HTTP 503,
    an environment misconfiguration rather than anything the caller did
    wrong."""


class PaymentGatewayError(ServiceError):
    """Raised when Razorpay's API can't be reached or returns an
    unexpected response while creating an order - maps to HTTP 502."""


class PaymentVerificationError(ServiceError):
    """Raised when a Razorpay payment signature does not verify - maps to
    HTTP 400; the request isn't in conflict with existing state, it just
    doesn't check out as genuine."""


class WebhookSignatureError(ServiceError):
    """Raised when an inbound Razorpay webhook's signature doesn't verify
    against RAZORPAY_WEBHOOK_SECRET - maps to HTTP 400."""

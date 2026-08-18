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


class DuplicateRepositoryError(ConflictError):
    pass


class DuplicatePullRequestError(ConflictError):
    pass

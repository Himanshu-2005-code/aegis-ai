from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Aegis AI"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True

    HOST: str = "127.0.0.1"
    PORT: int = 8000
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    DATABASE_URL: str = ""
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "aegis"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = ""

    OPENAI_API_KEY: str = ""
    LLM_PROVIDER: str = "openai_compatible"
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LLM_MODEL: str = "gpt-4o-mini"

    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""
    GITHUB_TOKEN: str = ""

    # Signs session tokens (see services/auth_service.py). The default is
    # obviously insecure - fine for local dev where nothing real is at
    # stake, but must be overridden with a real random secret in any
    # deployed environment, or every session token becomes forgeable.
    SECRET_KEY: str = "insecure-dev-only-secret-change-me"
    # Where to send the browser after a successful GitHub login completes.
    FRONTEND_URL: str = "http://localhost:3000"
    # Must exactly match the "Authorization callback URL" configured on the
    # GitHub OAuth App - GitHub rejects the exchange otherwise.
    GITHUB_OAUTH_REDIRECT_URI: str = "http://127.0.0.1:8000/api/v1/auth/github/callback"

    # Razorpay: funds a user's credit balance (see services/billing_service.py).
    # Empty by default - billing_service.create_order refuses to run
    # without real keys rather than silently pretending to create an order.
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    # Signs the Razorpay webhook payload - set to whatever secret is
    # configured for the webhook in the Razorpay dashboard, or inbound
    # webhook calls are rejected (see api/v1/billing.py).
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Credits given once to every new account, so people can try an
    # analysis before any payment exists (e.g. a free demo deploy with no
    # Razorpay keys). 0 keeps the original "no free tier" behavior.
    SIGNUP_FREE_CREDITS: int = 0

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
    )

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

    @property
    def database_url(self) -> str:
        if self.DATABASE_URL:
            return self.DATABASE_URL

        return (
            "postgresql+psycopg2://"
            f"{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )


@lru_cache
def get_settings():
    return Settings()


settings = get_settings()

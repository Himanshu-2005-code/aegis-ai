from fastapi import FastAPI

app = FastAPI(
    title="Aegis AI",
    description="AI-powered distributed code review platform",
    version="0.1.0",
)


@app.get("/")
def root():
    return {
        "project": "Aegis AI",
        "status": "running",
        "message": "Welcome to Aegis AI 🚀"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
from fastapi import FastAPI

app = FastAPI(
    title="Fabric2Fashion AI",
    description="AI-Based Intelligent Fabric-to-Fashion Design Recommendation and Visualization System",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "Fabric2Fashion AI Backend is running"
    }


@app.get("/health")
def health():
    return {
        "status": "OK"
    }
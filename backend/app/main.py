from fastapi import FastAPI

from .routers import doc_types, documents, health

app = FastAPI(title="IRMS", version="0.1.0")

app.include_router(health.router)
app.include_router(doc_types.router)
app.include_router(documents.router)

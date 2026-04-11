# UniLost AI Service

FastAPI service for image captioning and embedding generation.

## Models

- `Salesforce/blip-image-captioning-base` for captions
- `clip-ViT-B-32` via `sentence-transformers` for embeddings

## Run

1. Create a virtual environment.
2. Install `requirements.txt`.
3. Start the service:

```bash
uvicorn main:app --host 127.0.0.1 --port 8000
```

Docs will be available at `http://localhost:8000/docs`.

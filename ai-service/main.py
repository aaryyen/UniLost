from __future__ import annotations

import io
import logging
from functools import lru_cache

import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from sentence_transformers import SentenceTransformer
from transformers import BlipForConditionalGeneration, BlipProcessor


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ai-service")

device = "cuda" if torch.cuda.is_available() else "cpu"

BLIP_MODEL_ID = "Salesforce/blip-image-captioning-base"
CLIP_MODEL_ID = "clip-ViT-B-32"

app = FastAPI(
    title="UniLost AI Service",
    version="1.0.0",
    description="Image captioning and multimodal embedding generation for UniLost.",
)


@lru_cache(maxsize=1)
def get_models() -> tuple[BlipProcessor, BlipForConditionalGeneration, SentenceTransformer]:
    logger.info("Loading models on device=%s", device)

    blip_processor = BlipProcessor.from_pretrained(BLIP_MODEL_ID)
    blip_model = BlipForConditionalGeneration.from_pretrained(BLIP_MODEL_ID)
    blip_model.to(device)
    blip_model.eval()

    clip_model = SentenceTransformer(CLIP_MODEL_ID)
    clip_model.to(device)

    return blip_processor, blip_model, clip_model


def load_rgb_image(image_bytes: bytes) -> Image.Image:
    try:
        image = Image.open(io.BytesIO(image_bytes))
        return image.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Please upload a valid image file.",
        ) from exc


def generate_caption(image: Image.Image) -> str:
    blip_processor, blip_model, _ = get_models()

    inputs = blip_processor(images=image, return_tensors="pt")
    inputs = {key: value.to(device) for key, value in inputs.items()}

    with torch.inference_mode():
        output = blip_model.generate(**inputs, max_new_tokens=40)

    return blip_processor.decode(output[0], skip_special_tokens=True).strip()


def generate_embedding(text: str) -> list[float]:
    _, _, clip_model = get_models()

    with torch.inference_mode():
        embedding = clip_model.encode(
            [text],
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        )[0]

    return embedding.astype(float).tolist()


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok", "device": device}


@app.post("/analyze")
async def analyze(
    image: UploadFile | None = File(default=None),
    description: str = Form(default=""),
) -> JSONResponse:
    if image is None:
        raise HTTPException(status_code=400, detail="Image file is required.")

    try:
        image_bytes = await image.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Image file is required.")

        rgb_image = load_rgb_image(image_bytes)
        caption = generate_caption(rgb_image)
        combined_text = " ".join(part.strip() for part in [description, caption] if part and part.strip())
        embedding = generate_embedding(combined_text or caption)
    except HTTPException:
        raise
    except Exception as exc:  # pragma: no cover - defensive server safety
        logger.exception("Unexpected error during /analyze")
        return JSONResponse(
            status_code=500,
            content={"detail": "Unexpected error while analyzing the request."},
        )
    finally:
        await image.close()

    return JSONResponse(
        content={
            "caption": caption,
            "embedding": embedding,
        }
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)

from pathlib import Path
from threading import Lock
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from vieneu import Vieneu

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
origins = ["https://16521803-star.github.io", "http://127.0.0.1:8765", "http://localhost:8765"]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET","POST"], allow_headers=["Content-Type"])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1","localhost"])
tts = Vieneu(mode="v3turbo", backend="onnx")
voices = dict((key, label) for label, key in tts.list_preset_voices())
lock = Lock()

class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=3000)
    voice: str

@app.get("/voices")
def presets():
    return voices

@app.post("/speech")
async def speak(data: Speech, request: Request):
    if request.headers.get("origin") not in origins or request.headers.get("content-type") != "application/json":
        raise HTTPException(403)
    if data.voice not in voices or not data.text.strip():
        raise HTTPException(400)
    if not lock.acquire(False):
        raise HTTPException(409)
    async def pcm():
        stream = None
        try:
            stream = iter(tts.infer_stream(data.text, voice=data.voice))
            while True:
                chunk = await run_in_threadpool(next, stream, None)
                if chunk is None:
                    break
                yield (np.clip(chunk, -1, 1)*32767).astype("<i2").tobytes()
        finally:
            try:
                if hasattr(stream, "close"):
                    stream.close()
            finally:
                lock.release()
    return StreamingResponse(pcm(), media_type="application/octet-stream", headers={"Cache-Control":"no-store"})

app.mount("/", StaticFiles(directory=Path(__file__).resolve().parents[1]/"site", html=True))

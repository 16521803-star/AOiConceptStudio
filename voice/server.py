from pathlib import Path
from urllib.request import urlopen
from fastapi.responses import Response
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
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET","POST"], allow_headers=["Content-Type","X-Aoi-Video"])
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


# Fixed upstream only. No client-supplied destination or disk file.
@app.get("/mc-default.mp4")
def default_presenter(request: Request):
    if request.headers.get("origin") not in [None, *origins] or request.headers.get("x-aoi-video") != "1":
        raise HTTPException(403)
    try:
        with urlopen("https://cdn.fbsbx.com/v/t65.102178-21/960207852_2800855920389210_1125739041579943760_n.jpg/a_oi_concept_30s_silent.mp4?_nc_ht=cdn.fbsbx.com&_nc_ohc=aGNecx2K_p0Q7kNvwFRNT_d&sdl=0&ccb=14-4&oh=00_AQWYuvg-vjze1WB4x7wpIQDD7CHgSsGnOZ4-5n_MmX61sQ&oe=6B50C8E8&_nc_sid=4ee932", timeout=35) as upstream:
            content = upstream.read(6191547)
            if len(content) != 6191546 or content[4:8] != b"ftyp":
                raise ValueError("invalid video")
    except (OSError, ValueError) as exc:
        raise HTTPException(502, "MC unavailable") from exc
    return Response(content, media_type="video/mp4", headers={"Cache-Control": "no-store"})

app.mount("/", StaticFiles(directory=Path(__file__).resolve().parents[1]/"site", html=True))

"""Run with the local server active. Writes a short sample outside site/."""
import json
import time
import urllib.request
import wave
import numpy as np

url = "http://127.0.0.1:8765"
with urllib.request.urlopen(url + "/voices", timeout=10) as response:
    voices = json.load(response)
voice = next((k for k, v in voices.items() if "Mai Anh" in v), next(iter(voices)))
payload = {"voice": voice, "text": "Xin chào cả nhà đến với À Ơi Concept. Hôm nay mình cùng chọn bộ chăn ga cho phòng ngủ nhé!"}
req = urllib.request.Request(url + "/speech", json.dumps(payload).encode(),
                             {"Content-Type": "application/json", "Origin": url})
start = time.perf_counter()
with urllib.request.urlopen(req, timeout=120) as response:
    first = response.read(2048)
    latency = time.perf_counter() - start
    pcm = first + response.read()
elapsed = time.perf_counter() - start
duration = len(pcm)/96000
assert duration > 1 and np.std(np.frombuffer(pcm, "<i2")) > 10
print(voices[voice], len(voices), f"first={latency:.2f}s duration={duration:.2f}s RTF={elapsed/duration:.2f}")
with wave.open("voice-demo.wav", "wb") as output:
    output.setparams((1, 2, 48000, 0, "NONE", ""))
    output.writeframes(pcm)

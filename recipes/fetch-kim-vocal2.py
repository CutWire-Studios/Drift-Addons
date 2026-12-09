#!/usr/bin/env python3
"""Stage the voice isolation addon (UVR Kim Vocal 2, MDX-Net).

    ./fetch-kim-vocal2.py

Downloads the fp16 ONNX export from a pinned Hugging Face revision and writes the geometry Drift
checks beside it. The download is cached under ../staging/.cache.

The graph takes the mixture's complex spectrogram as [1, 4, 3072, 256] float32 — (re, im) per
channel, 3072 of the 3841 bins a 7680-point transform produces, 256 frames of a 1024 hop — and
returns the vocal stem in the same layout. config.json is written here rather than taken from the
model author: those numbers are Drift's contract with the graph, and StemSeparator refuses to load
a directory whose config disagrees with what it implements. `compensate` is UVR's measured gain
for this checkpoint; without it the backing track keeps an audible ghost of the voice.
"""

import hashlib
import json
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
STAGING = HERE.parent / "staging"
CACHE = STAGING / ".cache"

sys.path.insert(0, str(HERE))
import staging_hashes  # noqa: E402

REPO = "diarizeapp/uvr-kim-vocal-2"
REVISION = "main"
MODEL_URL = f"https://huggingface.co/{REPO}/resolve/{REVISION}/Kim_Vocal_2.fp16.onnx"
# Pinned: a re-export under the same path would silently change what ships.
MODEL_SHA256 = "5154a96ef50c302d6fa82f93f6286aee794db7b296c7d316e16abc72c409cd18"

# Straight from UVR's model data for this checkpoint (md5 970b3f9492014d18fefeedfe4773cb42):
# mdx_n_fft_scale_set 7680, mdx_dim_f_set 3072, mdx_dim_t_set 8 (2^8 frames), compensate 1.009.
CONFIG = {
    "stems": ["vocals", "accompaniment"],
    "sampleRate": 44100,
    "fftSize": 7680,
    "hop": 1024,
    "modelBins": 3072,
    "frames": 256,
    "channels": 2,
    "input": "input",
    "outputs": ["output"],
    "compensate": 1.009,
    "zeroBins": 3,
}

NOTICE = f"""UVR Kim Vocal 2 (MDX-Net)
Licensed under the Apache License, Version 2.0.
Source: https://huggingface.co/{REPO} (Kim_Vocal_2.fp16.onnx)
"""


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download(url: str, dest: Path, expected: str) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and sha256_of(dest) == expected:
        print(f"cached  {dest.name}")
        return dest
    print(f"fetch   {url}")
    urllib.request.urlretrieve(url, dest)
    actual = sha256_of(dest)
    if actual != expected:
        dest.unlink(missing_ok=True)
        raise SystemExit(f"sha256 mismatch for {url}\n  expected {expected}\n  got      {actual}")
    return dest


def main() -> int:
    out = STAGING / "kim-vocal2" / "models" / "kim-vocal-2"
    out.mkdir(parents=True, exist_ok=True)

    model = download(MODEL_URL, CACHE / "Kim_Vocal_2.fp16.onnx", MODEL_SHA256)
    (out / "stem-vocals.onnx").write_bytes(model.read_bytes())
    (out / "config.json").write_text(json.dumps(CONFIG, indent=1) + "\n")
    (out / "NOTICE.txt").write_text(NOTICE)

    staging_hashes.write_sidecars_under(STAGING / "kim-vocal2")
    print(f"staged  {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

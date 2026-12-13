#!/usr/bin/env python3
"""Stage the stem separation addon (HTDemucs v4, ONNX).

    ./fetch-htdemucs.py

Downloads htdemucs-short-v1.onnx, an ONNX export of Meta's Hybrid Transformer Demucs (v4) published
as a release asset of the FireTheDJ project, and verifies it against a pinned sha256. The file is
cached under ../staging/.cache.

The graph takes a stereo 44.1 kHz segment and returns the four stems (drums, bass, other, vocals).
Drift's Separate Stems feature reads that layout, so a different export would load but split the
wrong stems.
"""

import hashlib
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
STAGING = HERE.parent / "staging"
CACHE = STAGING / ".cache"

sys.path.insert(0, str(HERE))
import staging_hashes  # noqa: E402

MODEL_NAME = "htdemucs-short-v1.onnx"
MODEL_URL = ("https://github.com/suryablaze02-byte/FireTheDJ/releases/download/stems-v1/"
             + MODEL_NAME)
# Pinned: a changed asset under the same release would silently change what ships.
MODEL_SHA256 = "151345d2459470b41f0b252b59cd06e6a355b7eb14b038ad4dec1fdc95de064e"

NOTICE = """HTDemucs (Hybrid Transformer Demucs v4)
Copyright (c) Meta Platforms, Inc. and affiliates.
Licensed under the MIT License.
Source: https://github.com/facebookresearch/demucs

The bundled weights are an ONNX export published by the FireTheDJ project:
https://github.com/suryablaze02-byte/FireTheDJ (release stems-v1, file %s).
""" % MODEL_NAME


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
    out = STAGING / "htdemucs" / "models" / "htdemucs"
    out.mkdir(parents=True, exist_ok=True)

    model = download(MODEL_URL, CACHE / MODEL_NAME, MODEL_SHA256)
    (out / "htdemucs.onnx").write_bytes(model.read_bytes())
    (out / "NOTICE.txt").write_text(NOTICE)

    staging_hashes.write_sidecars_under(STAGING / "htdemucs")
    print(f"staged  {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

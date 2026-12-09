"""Move the private model and data files between this folder and a private Vercel Blob store.

The API reads gitignored files (the trained models and the processed tables).
Render's free tier has no disk, so those files live in a private Blob store and
are copied into their normal folders at startup. A file already on disk is left
alone, so local runs never touch the network.

    python api/fetch_data.py upload    # once, from a machine that has the files
    python api/fetch_data.py           # on the server, before uvicorn starts

Both need BLOB_READ_WRITE_TOKEN in the environment.
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

from vercel import blob

REPO = Path(__file__).resolve().parent.parent

# Blob pathname == path relative to the repo root.
PRIVATE_FILES = [
    "data/processed/hpi_monthly.csv",
    "data/processed/trreb_market.csv",
    "data/processed/cmhc_rents.csv",
    "data/processed/model_table.csv",
    "ml/models/adjustment.txt",
    "ml/models/quantile_p10.txt",
    "ml/models/quantile_p90.txt",
    "ml/models/features.json",
]


def missing_files(names: list[str], root: Path = REPO) -> list[str]:
    """The names that are not on disk yet."""
    return [name for name in names if not (root / name).exists()]


async def download(name: str, root: Path = REPO) -> None:
    result = await blob.get_blob(name, access="private")
    target = root / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(result.body)


async def upload(name: str, root: Path = REPO) -> None:
    await blob.put_blob(name, (root / name).read_bytes(), access="private", allow_overwrite=True)


async def main(argv: list[str]) -> None:
    if argv == ["upload"]:
        for name in PRIVATE_FILES:
            await upload(name)
            print(f"uploaded {name}")
        return
    for name in missing_files(PRIVATE_FILES):
        await download(name)
        print(f"downloaded {name}")


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1:]))

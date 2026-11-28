"""Export one seed-7 lidar-prep run as a JSON fixture for the TypeScript port's tests.

Read-only use of lidar-prep. Run:
    ~/code/lidar-prep/.venv/bin/python scripts/export_fixture.py tests/fixtures/seed7.json
"""

import json
import sys

import numpy as np

from lidar_prep import pipeline as P
from lidar_prep.scene import generate_scan


def flat(a: np.ndarray) -> list:
    # Full float32 precision: rounding moves points that sit on a voxel boundary.
    return a.astype(np.float32).reshape(-1).tolist()


def main(out: str) -> None:
    scan = generate_scan(seed=7)
    res = P.run(scan.points)
    data = {
        "seed": 7,
        "raw": flat(scan.points),
        "labels": scan.labels.astype(int).tolist(),
        "cropped": flat(res.cropped),
        "voxels": flat(res.voxels),
        "ground_mask": res.ground_mask.astype(int).tolist(),
        "cluster_ids": res.cluster_ids.astype(int).tolist(),
        "boxes": res.boxes,
        "hw_fit": {k: list(v) for k, v in P.HW_FIT.items()},
        "stages": [{"name": s.name, "points_in": s.points_in, "points_out": s.points_out} for s in res.stages],
    }
    with open(out, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    print(f"raw {len(scan.points)}  cropped {len(res.cropped)}  voxels {len(res.voxels)}  "
          f"ground {int(res.ground_mask.sum())}  clusters {len(set(res.cluster_ids.tolist()) - {-1})}  boxes {len(res.boxes)}")


if __name__ == "__main__":
    main(sys.argv[1])

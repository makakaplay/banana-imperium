"""Check animation compatibility through 3.0; complementary to tools/avatar_check.mjs.
Usage: python3 tests/qa-visual-rig.py qa/baseline qa/candidate
Give two local uncompressed GLB paths or directories with an assets/ folder.
"""
import json
import math
from pathlib import Path
import struct
import sys


def inspect(root):
    path = Path(root)
    if path.is_dir():
        assets = path / "assets"
        candidate = assets / "macaque-universe.glb"
        path = candidate if candidate.is_file() else assets / "macaque.glb"
    data = path.read_bytes()
    magic, version, size, n, header = struct.unpack_from("<4sIII4s", data)
    assert magic == b"glTF" and header == b"JSON" and version == 2 and size == len(data), path
    gltf = json.loads(data[20:20+n])
    bin_size, chunk_type = struct.unpack_from("<I4s", data, 20+n)
    assert chunk_type == b"BIN\0" and bin_size+n+28 == size
    nodes = gltf["nodes"]
    assert len(gltf["skins"]) == 1
    joints = [nodes[i]["name"] for i in gltf["skins"][0]["joints"]]
    keys = tracks = worst_norm = morphs = 0
    base_channels = {}

    def values(k):
        accessor = gltf["accessors"][k]
        view = gltf["bufferViews"][accessor["bufferView"]]
        base = 28+n+view.get("byteOffset", 0)+accessor.get("byteOffset", 0)
        assert not view["buffer"] and accessor["componentType"] == 5126 and not accessor.get("sparse")
        width = {"VEC4": 4, "VEC3": 3, "SCALAR": 1}[accessor["type"]]
        stride = view.get("byteStride", 4*width)
        assert accessor["count"] > 0
        assert base + (accessor["count"]-1)*stride + 4*width <= 28+n+view.get("byteOffset", 0)+view["byteLength"]
        return [struct.unpack_from("<"+"f"*width, data, base+i*stride) for i in range(accessor["count"])]

    for clip in gltf["animations"]:
        assert clip["name"] not in base_channels
        applicable = base_channels[clip["name"]] = []
        for channel in clip["channels"]:
            sampler = clip["samplers"][channel["sampler"]]
            assert sampler.get("interpolation", "LINEAR") == "LINEAR"
            times, frames = values(sampler["input"]), values(sampler["output"])
            assert times[0][0] >= 0 and math.isfinite(times[-1][0])
            assert all(a[0] < b[0] for a, b in zip(times, times[1:]))
            assert len(times) == len(frames) and all(math.isfinite(x) for v in frames for x in v)
            target = channel["target"]
            if target["path"] == "weights":
                assert all(0 <= c <= 1 for v in frames for c in v)
                morphs += 1
            else:
                applicable.append([nodes[target["node"]]["name"], target["path"]])
            if target["path"] == "rotation":
                worst_norm = max(worst_norm, max(abs(sum(c*c for c in v)-1) for v in frames))
            keys += len(frames)
            tracks += 1
        applicable.sort()
    assert worst_norm < 1e-5
    return (joints, base_channels), {
        "sizeBytes": size, "bones": len(joints), "clips": list(base_channels), "channels": tracks,
        "morphChannels": morphs, "keys": keys, "maxRotationSquaredNormError": worst_norm,
    }


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    original, old = inspect(sys.argv[1])
    candidate, new = inspect(sys.argv[2])
    assert original == candidate, "Changed joint order or missing/reassigned skeletal tracks"
    assert len(new["clips"]) == 15 and new["bones"] == 24 and new["morphChannels"] > 0
    print(json.dumps({"baseline": old, "candidate": new, "compatible": True}, indent=2))

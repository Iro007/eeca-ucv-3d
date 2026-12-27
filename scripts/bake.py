"""Optional light bake. From the repo root: python scripts/bake.py (Node 24,
Python 3.10+, numpy, scipy, Pillow, embreex). Not required for npm builds.
"""
import json
import subprocess

import numpy as np
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from PIL import Image
from scipy.spatial import cKDTree


def scene_data():
    return json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e", """
        import {buildResidence, BEAM} from './src/lib/residencia.ts';
        import {surfaceAtlas, ATLAS} from './src/lib/lightmap.ts';
        const {blocks, details} = buildResidence();
        console.log(JSON.stringify([ATLAS, surfaceAtlas(blocks), details, BEAM]));
        """
    ]))


def mesh(faces, details, beam):
    points = []
    for f in faces:
        p, u, v = (np.array(f[k]) for k in ("origin", "u", "v"))
        points.extend([[p, p + u, p + v], [p + v, p + u, p + u + v]])
    corners = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)])
    for part in details:
        if part["kind"] in ("mesh", "lamp", "tube", "flood"):
            continue
        # The bezels are flush with the slab; a box proxy leaves square halos.
        if part["kind"] == "round" and part["size"][1] < .02:
            continue
        local = corners.astype("f4") / 2
        if part["kind"] == "panel":
            local[:, 2] += np.maximum(0, local[:, 2]) * local[:, 1] * .21
        box = local * np.array(part["size"])
        if part["kind"] == "beam":
            side = np.sign(part["p"][2])
            underside = box[:, 1] < 0
            inside = box[:, 2] * side < 0
            foot = box[underside & inside].copy()
            foot[:, 2] += side * beam["haunch"]
            foot[:, 1] += beam["drop"]
            box[underside, 1] += beam["drop"]
            foot += part["p"]
            top = box[underside & inside] + part["p"]
            inner = top - np.array([0, beam["drop"], 0])
            points.extend([[inner[0], foot[0], foot[1]], [inner[0], foot[1], inner[1]]])
            points.extend([[inner[0], top[0], foot[0]], [inner[1], foot[1], top[1]]])
        a = part.get("tilt", 0)
        if a:
            c, s = np.cos(a), np.sin(a)
            box = box @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
        box += part["p"]
        for a, b, c, d in [(0, 2, 6, 4), (1, 3, 7, 5), (0, 1, 3, 2),
                           (4, 5, 7, 6), (2, 3, 7, 6), (0, 1, 5, 4)]:
            points.append(box[[a, b, c]])
            points.append(box[[a, c, d]])
    scene = EmbreeScene()
    TriangleMesh(scene, np.asarray(points, dtype="f4"))
    return scene


def texels(face):
    p, u, v = (np.array(face[k]) for k in ("origin", "u", "v"))
    n = np.cross(u, v)
    n /= np.linalg.norm(n)
    y, x = np.mgrid[0:face["height"], 0:face["width"]]
    a = np.clip(x.ravel()[:, None]/(face["width"]-1), .002, .998)
    b = np.clip(y.ravel()[:, None]/(face["height"]-1), .002, .998)
    return np.column_stack([p + u*a + v*b + n*.009, np.tile(n, (a.size, 1))])


def illuminate(scene, data, lamps, windows, samples=128):
    p, n = np.split(data.astype("f4"), 2, axis=1)
    p = np.ascontiguousarray(p)
    visibility = np.zeros(len(p))
    for i in range(samples):
        z = (i+.5)*2/samples - 1
        phi = i*2.39996323
        r = np.sqrt(1-z*z)
        ray = n + np.array([r*np.cos(phi), z, r*np.sin(phi)], dtype="f4")
        ray /= np.linalg.norm(ray, axis=1)[:, None]
        distance = scene.run(p, ray, output=1)["tfar"]
        visibility += np.exp(-distance*.32)

    def contribution(lights, width, count, overhead):
        light = np.zeros(len(p))
        for k in lights.query(p, k=count)[1].T:
            vec = (lights.data[k]-p).astype("f4")
            distance = np.maximum(.04, np.linalg.norm(vec, axis=1))
            ray = vec/distance[:, None]
            visible = scene.run(p, ray, output=1)["tfar"] > distance - (.08 if overhead else .44)
            cosine = np.maximum(0, (n*ray).sum(axis=1))
            falloff = (width/(width + distance))**2
            light += visible*falloff*cosine*(np.maximum(0, ray[:, 1]) if overhead else 1)
        return np.sqrt(np.minimum(1, light))

    return np.column_stack([1 - .97*visibility/samples,
                            contribution(lamps, 2.1, 6, True),
                            contribution(windows, 1, 2, False)])


def main():
    atlas, faces, details, beam = scene_data()
    out = np.zeros((atlas["height"], atlas["width"], 3), dtype="uint8")
    lamps = cKDTree([d["p"] for d in details if d["kind"] in ("lamp", "tube")])
    windows = cKDTree([d["p"] for d in details if d["kind"] == "glass"])
    scene = mesh(faces, details, beam)
    chunks = [texels(face) for face in faces]
    points = np.concatenate(chunks)
    colors = np.concatenate([illuminate(scene, chunk, lamps, windows)
                             for chunk in np.array_split(points, 32)])
    offset = 0
    for f, chunk in zip(faces, chunks):
        x, y, w, h = (f[k] for k in ("x", "y", "width", "height"))
        tex = colors[offset:offset + len(chunk)].reshape(h, w, 3)
        out[y-2:y+h+2, x-2:x+w+2] = np.pad(tex*255, ((2, 2), (2, 2), (0, 0)), "edge")
        offset += len(chunk)
    Image.fromarray(out).save("public/maps/luz.webp", lossless=True, method=6)


if __name__ == "__main__":
    main()

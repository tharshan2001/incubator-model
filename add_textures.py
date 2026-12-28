"""Adds tiling PBR textures to incubator.glb -> incubator_textured.glb (run after each export)."""
import io, json, struct
import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(7)

def noise(cx, cy=None):
    """tileable value noise, 0..1"""
    cy = cy or cx
    g = rng.random((cy, cx))
    x = np.arange(N) * cx / N; y = np.arange(N) * cy / N
    x0 = x.astype(int); y0 = y.astype(int)
    fx = x - x0; fy = (y - y0)[:, None]
    fx = fx*fx*(3-2*fx); fy = fy*fy*(3-2*fy)
    a = g[np.ix_(y0 % cy, x0 % cx)]; b = g[np.ix_(y0 % cy, (x0+1) % cx)]
    c = g[np.ix_((y0+1) % cy, x0 % cx)]; d = g[np.ix_((y0+1) % cy, (x0+1) % cx)]
    return (a*(1-fx)+b*fx)*(1-fy) + (c*(1-fx)+d*fx)*fy

def height(kind):
    if kind == "foam":  return 0.6*noise(48) + 0.4*noise(96)
    if kind == "shell": return 0.6*noise(64) + 0.4*noise(200)
    if kind == "brush": return 0.8*noise(4, 256) + 0.2*noise(16, 512)
    return noise(128)   # moulded plastic grain

def srgb(c):
    c = np.asarray(c)
    return np.where(c <= 0.0031308, 12.92*c, 1.055*np.power(c, 1/2.4) - 0.055)

def png(a):
    f = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1)*255 + 0.5).astype(np.uint8)).save(f, "PNG"); return f.getvalue()

def normal_map(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))*strength
    n = np.dstack([-dx, -dy, np.ones_like(h)])   # glTF: +Y up in image space is -row
    n[..., 1] *= -1
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return png(n*0.5 + 0.5)

# material: (surface, tile size in metres, colour variation, normal strength)
STYLE = {"foam": ("foam", .08, .07, 2.5), "foam_lid": ("foam", .08, .07, 2.5),
         "egg": ("shell", .06, .10, 1.2),
         "tray": ("plastic", .05, .04, .8), "case": ("plastic", .04, .15, 1.0), "fan": ("plastic", .04, .15, 1.0),
         "buttons": ("plastic", .02, .05, .5), "water_tray": ("plastic", .08, .03, .3),
         **{m: ("brush", .08, .12, .6) for m in ["steel", "ds18b20", "steel_shaft", "shield", "arm", "rod", "crank", "motor", "wire_mesh", "ptc_heater", "w1209_probe"]}}

d = open("incubator.glb", "rb").read()
jl = struct.unpack("<I", d[12:16])[0]
j = json.loads(d[20:20+jl]); blob = bytearray(d[28+jl:])
assert "images" not in j, "input already has textures"
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
def read(i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]
    k = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    assert v.get("byteStride") in (None, k*CT[a["componentType"]]().itemsize)
    off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    return np.frombuffer(bytes(blob), CT[a["componentType"]], a["count"]*k, off).reshape(a["count"], k)
def view(data):
    while len(blob) % 4: blob.append(0)
    j["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)}); blob.extend(data)
    return len(j["bufferViews"]) - 1
def accessor(arr, typ, bounds=False):
    a = {"bufferView": view(arr.astype(np.float32).tobytes()), "componentType": 5126, "count": len(arr), "type": typ}
    if bounds: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
    j["accessors"].append(a); return len(j["accessors"]) - 1

j["images"] = []; j["textures"] = []; j["samplers"] = [{"wrapS": 10497, "wrapT": 10497}]
def texture(data):
    j["images"].append({"bufferView": view(data), "mimeType": "image/png"})
    j["textures"].append({"source": len(j["images"]) - 1, "sampler": 0})
    return {"index": len(j["textures"]) - 1}

cache = {}
for m in j["materials"]:
    if m["name"] not in STYLE: continue
    kind, tile, var, ns = STYLE[m["name"]]
    if kind not in cache:
        h = height(kind); cache[kind] = (h, texture(normal_map(h, ns)))
    h, nrm = cache[kind]
    p = m["pbrMetallicRoughness"]
    col = p.get("baseColorFactor", [1, 1, 1, 1])
    img = srgb(col[:3]) * (1 + var*(h[..., None] - h.mean())*2)
    if m["name"] == "egg":   # brown-shell speckles
        spots = np.clip((noise(90) - 0.74)*6, 0, 1)[..., None]
        img = img*(1 - 0.35*spots)
    p["baseColorTexture"] = texture(png(img)); p["baseColorFactor"] = [1, 1, 1, col[3]]
    rough = p.get("roughnessFactor", 1.0)
    r = np.clip(rough*(1 + 0.35*(h - h.mean())*2), 0, 1)
    p["metallicRoughnessTexture"] = texture(png(np.dstack([np.ones_like(r), r, np.ones_like(r)])))
    p["roughnessFactor"] = 1.0
    m["normalTexture"] = nrm

# box-projected UVs, one set of vertices per triangle corner
for mesh in j["meshes"]:
    for pr in mesh["primitives"]:
        name = j["materials"][pr["material"]]["name"]
        if name not in STYLE: continue
        tile = STYLE[name][1]
        pos = read(pr["attributes"]["POSITION"]); nor = read(pr["attributes"]["NORMAL"])
        idx = read(pr["indices"]).ravel() if "indices" in pr else np.arange(len(pos))
        P = pos[idx].reshape(-1, 3, 3); Nn = nor[idx]
        face = np.cross(P[:, 1]-P[:, 0], P[:, 2]-P[:, 0])
        axis = np.abs(face).argmax(1).repeat(3)
        P = P.reshape(-1, 3)
        u = np.where(axis == 0, P[:, 2], P[:, 0]); v = np.where(axis == 1, P[:, 2], P[:, 1])
        pr["attributes"] = {"POSITION": accessor(P, "VEC3", True), "NORMAL": accessor(Nn, "VEC3"),
                            "TEXCOORD_0": accessor(np.stack([u, -v], 1)/tile, "VEC2")}
        pr.pop("indices", None)

while len(blob) % 4: blob.append(0)
j["buffers"] = [{"byteLength": len(blob)}]
js = json.dumps(j, separators=(",", ":")).encode(); js += b" "*(-len(js) % 4)
with open("incubator_textured.glb", "wb") as f:
    f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(blob)))
    f.write(struct.pack("<I4s", len(js), b"JSON") + js)
    f.write(struct.pack("<I4s", len(blob), b"BIN\0") + blob)
print("textured materials:", sum("normalTexture" in m for m in j["materials"]), "images:", len(j["images"]))

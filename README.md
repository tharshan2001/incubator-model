# Low-cost 60-egg automatic incubator

ESP32-controlled, 12 V, tilting tray. Plan stage: nothing has been physically built or tested, and there is no ESP32 code yet.

| Path | What |
|---|---|
| docs/plan.md | Plan, parts, costs, wiring (snapshot of the Claude doc) |
| docs/shops.md | Where to buy |
| incubator.sculta | 3D model source (Sculta, sculta-3d@0.5.1) |
| incubator.glb, .step | Exports |
| add_textures.py | incubator.glb -> incubator_textured.glb (needs numpy, Pillow) |
| incubator_viewer.html | 3D viewer (needs internet). Warm air is illustrative only |
| incubator_video.mp4 | 21 s video |
| video/ | Video source |
| drawings/, previews/ | Made before bevels were added |
| incubator_v*.sculta, *_v3.glb | Older versions |

## Rebuild the model
    sculta eval incubator.sculta --strict --scene --out incubator.glb
    python3 add_textures.py

## Rebuild the video
Needs ffmpeg and Python Playwright with Chromium.

    cd video
    npm install three@0.169.0
    cp ../incubator_textured.glb m.glb
    python3 audio.py
    python3 render.py
    ffmpeg -i video.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest ../incubator_video.mp4

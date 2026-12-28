# Low-cost 60-egg automatic incubator

ESP32-controlled, 12 V, tilting tray, automatic heat, humidity and turning. Eggs are moved to the hatching floor by hand on day 18. Plan stage: nothing has been physically built or tested, and there is no ESP32 code yet.

| Path | What |
|---|---|
| docs/plan.md | Plan, parts, costs, wiring (newer than the Claude doc it came from) |
| docs/shops.md | Where to buy |
| docs/simulation.md | Simulated 21-day hatches: what works and what needs fixing |
| sim/ | The simulation. Open sim/index.html in a browser (3D needs internet) |
| incubator.sculta | 3D model source (Sculta, sculta-3d@0.5.1) |
| incubator.glb, .step | Exports |
| add_textures.py | incubator.glb -> incubator_textured.glb (needs numpy, Pillow) |
| incubator_viewer.html | 3D viewer (needs internet). Warm air is illustrative only |
| incubator_video.mp4 | 21 s video. Shows the older layout (v4), with one fan |
| video/ | Video source |
| drawings/, previews/ | Dimension drawings and pictures of the current model |
| incubator_v*.sculta, *_v3.glb | Older versions |

## Rebuild the model
    sculta eval incubator.sculta --strict --scene --out incubator.glb
    python3 add_textures.py

## Rebuild the video
Needs ffmpeg and Python Playwright with Chromium.

    cd video
    npm install three@0.169.0
    # film.html still has the v4 layout positions; update them before using the current model
    cp ../incubator_textured.glb m.glb
    python3 audio.py
    python3 render.py
    ffmpeg -i video.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest ../incubator_video.mp4

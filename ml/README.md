# ml/ (never bundled into the web app)

data/ (gitignored) -> notebooks/ -> training/ -> export/ (ONNX/TFJS)
Weights live on Hugging Face (umwe), not in git.
The web app loads the exported model from a URL, see src/features/try-on.

meshing: ml/tools/garment_to_glb.py (garment photo -> GLB for the 3D try-on).

triposr: ml/notebooks/triposr_garment_colab.py (image-to-3D on free Colab GPU, produces real garment GLB). Status of 3D: src/features/try-on/README.md > 3D progress.

## Journey: from demo to something the market needs

Reference (not committed, *.mp4 gitignored): `ml/mirror with ai.mp4`, Lightchain AI live-fitting mirror seen at a trade fair, recorded 2026-11-24.

### Observed in the reference
- Touch picker: Dresses / Tops / Bottoms tabs, "Selected N/6", "Try on now", plain catalog photos as input.
- Mirror kiosk: preselected-items strip, QR code to switch clothes from a phone, gesture control, Screenshot / Pause / End.
- "Connecting. Please wait." before the session starts, then a latency counter of about 111-120 ms.
- Full-body result incl. long dress with sheer skirt; swapping to a men's shirt on another person works live.

### Inferred (unverified)
- Input is a catalog photo, no per-item 3D asset.
- Inference runs server-side (cloud session + ms counter).
- Screenshot + QR handoff are the commercial hooks (share, reorder, lead capture).

### Gap vs our stack
| | Reference | my-shop today |
| --- | --- | --- |
| Garment input | 2D catalog photo | GLB per product (TripoSR / garment_to_glb.py) |
| Where it runs | server | on-device (MediaPipe) |
| Change item | QR / phone / touch | page UI |
| Output | live full-body, screenshot | 2D overlay, size verdict |

### Direction
1. Keep what the market needs most: seller uploads one photo, shopper sees it on them. No mesh step.
2. Add phone handoff (QR -> /try-on session) and screenshot/share.
3. Show measured latency in the UI; target a number we can defend.
4. Keep size verdict (pose-based); it is our edge for Rwandan sellers, not just looks.
5. Decide per phase: on-device 2D overlay vs server image-based model; weights stay on Hugging Face (umwe).

### Open questions
- Which garment categories first (dresses, shirts, kitenge)?
- Kiosk in a shop vs phone browser for shoppers?
- Acceptable latency and cost per session on free-tier GPU?

Progress and phases: see [progress.md](progress.md).

Rule for every agent: each update must add something not already documented here and must tick what is done in [progress.md](progress.md) (rules at its top).

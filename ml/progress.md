# Progress: from 2D overlay to a world-class live try-on system

Goal: shopper (any body, skin tone, garment type, country) sees a photoreal garment on themselves live, in a mirror kiosk or phone, from one seller photo, with a trustworthy size verdict.
Reference: Lightchain live-fitting mirror (`ml/mirror with ai.mp4`, gitignored). Parity is claimed only per checked item below, measured side by side.

Legend: [x] done and evidenced | [~] in progress / unverified | [ ] not started

## Rules for every agent (mandatory, no exceptions)
1. Every update (code, model, data, experiment, decision) must ADD something not already written in any README or in this file: a measurement, a failure, a limit, a decision, a licence finding, a number. If nothing new was learned, say so in the log and do not call it progress.
2. Every update must tick or untick items in this file in the same change. Tick [x] only with evidence (file path, commit, or measured number). Use [~] for in progress or unverified. Never tick a Section 1 parity item without a side-by-side test against the reference video.
3. Add one row to the Log (section 5): date | what changed | NEW fact learned | evidence.
4. Do not copy README text here; link to it. Do not claim "100% like them" anywhere; only checked items count.
5. Before writing code, do recon of what already exists in the repo and say what you found.
6. Do not change or delete another agent's checked items without evidence that they are wrong; add a note in the Log instead.

## 0. Where we are (as of 2026-11-24)
- [x] ml/ layout: data/ -> notebooks/ -> training/ -> export/ (ONNX/TFJS), weights on Hugging Face (umwe), nothing bundled in web app
- [x] Web try-on page /try-on (flag VITE_FEATURE_TRY_ON), on-device MediaPipe pose, 2D garment overlay, pose-based size verdict
- [x] Embed script public/try-on-embed.js, same-origin image proxy api/img.mjs
- [x] ml/tools/garment_to_glb.py (garment photo -> GLB, meshing)
- [x] ml/notebooks/triposr_garment_colab.py (image-to-3D on free Colab GPU)
- [x] three.js overlay over video follows shoulders, roll, yaw (clamped 60 deg), torso length (three/Garment3D.ts, wired in TryOnPanel via model3dUrl)
- [x] Product.model3d field, admin GlbInput upload, storage.rules, GLB through api/img proxy (limit 4 MB), dev test URL with glb=
- [x] Photo mode + Take picture (share/download JPEG); embed script; 2D cut-out pipeline (limited quality)
- [x] Mesh tools: garment_to_glb.py (flat), garment_to_glb_inflate.py (volumetric, rembg)
- [ ] Real garment GLB via TripoSR (notebook exists, output not confirmed)
- [ ] Occlusion proxy (head/neck/arms still covered by garment)
- [ ] fps measured on mid-range Android (target >= 24)
- [ ] Skeleton/skinning bend; yaw sign verification
- [~] 2D head/neck occlusion: in progress, unverified
- [x] Reference video analysed, README journey section added

## 1. Parity checklist vs reference (tick only after side-by-side test)
- [ ] Touch picker: Dresses/Tops/Bottoms tabs, multi-select (N/6), Try on now
- [ ] Catalog photo is the only garment input (no per-item 3D asset)
- [ ] Full-body live result incl. long dress and sheer/mesh fabric
- [ ] Swap garment live without restarting session
- [ ] Next person at the mirror works with no setup
- [ ] QR handoff: phone controls the mirror, change clothes without walking over
- [ ] Gesture control (point/select) during session
- [ ] Screenshot, Pause, End controls
- [ ] Live latency counter shown, p50 <= 120 ms per frame
- [ ] Connect/session start <= 3 s
- [ ] Runs in a busy public place (crowd, bad light, partial occlusion)

## 2. Beyond reference (our edge)
- [ ] Measured size/fit verdict per garment size chart (pose + body measurements)
- [ ] 3D turn-around (rotate, side/back view) from the same photo
- [ ] Fabric behaviour: drape, stretch, transparency, pattern scale (kitenge, lace, satin, knit)
- [ ] Modest wear and layering: hijab, abaya, long sleeves, skirts over trousers
- [ ] Any body type and skin tone, evaluated per group, not on average
- [ ] Seller self-serve: upload photo -> ready for try-on in minutes, automatic quality check
- [ ] Languages: en, rw, fr, ar first; then global

## 3. Phases (each has an acceptance test; do not start the next before it passes)

### P0 Benchmark and spec
- [ ] Freeze test set: 50 garments (dress, top, bottom, outerwear, traditional), 30 people (body/skin/pose spread), 10 lighting setups
- [ ] Metrics script in ml/tools/: latency p50/p95, fps, SSIM/LPIPS vs ground truth where available, human A/B score
- Accept: one command prints a score table for any model; reference video frames used as visual target

### P1 Licensing and data audit
- [ ] List every candidate model, weights, dataset, licence (commercial use yes/no)
- [ ] Decide: open commercial-OK models, own training data, or licensed data
- [ ] Data plan: consented photos of diverse bodies, paired garment/person, stored in ml/data (gitignored)
- Accept: written table in ml/LICENSES.md; no non-commercial weights in the shipped path

### P2 Garment ingestion
- [ ] Photo -> clean cutout, category, flat vs worn vs mannequin detection, resolution/quality gate
- [ ] Fabric/pattern tags, size chart capture
- Accept: 95% of 200 real seller photos auto-accepted or rejected with a clear reason

### P3 Image-based try-on (person photo + garment photo, server GPU)
- [ ] Baseline with 2-3 open models, compare on P0 set
- [ ] Fine-tune on own data for Africa/global bodies, kitenge/modest wear
- Accept: human A/B preference >= 70% vs current 2D overlay; no failure on any skin-tone/body group above agreed threshold

### P4 Live video
- [ ] Person segmentation + pose tracking + temporal consistency (no flicker)
- [ ] Distilled/optimised model (ONNX/TensorRT/TFJS) for real-time
- Accept: >= 15 fps, p50 <= 120 ms, no visible flicker over 60 s, stable while walking

### P5 Sessions, QR, phone control
- [ ] WebSocket/WebRTC session service, QR pairing, phone remote (pick/change/screenshot)
- Accept: scan -> change garment on mirror in <= 2 s, 20 concurrent sessions

### P6 Surfaces
- [ ] Kiosk mode (fullscreen portrait 9:16, touch + gesture, idle attract screen)
- [ ] Phone web try-on, embeddable widget for any shop
- Accept: same session works on all three surfaces

### P7 3D track
- [ ] Body shape/pose estimate (SMPL-X class) from camera
- [ ] Garment to 3D with cloth simulation, textures preserved
- Accept: 360 turn-around without garment breaking, drape visibly correct on 10 garments

### P8 Fit engine
- [ ] Body measurements from pose/depth, map to size chart, verdict + confidence
- Accept: size verdict matches tape-measure on 30 people within agreed tolerance

### P9 Scale and trust
- [ ] GPU autoscaling, cost per session tracked, CDN for models/assets
- [ ] Privacy: explicit consent, no video stored by default, delete on end, GDPR/Rwanda DPA ready
- [ ] Moderation: no nudity generation, no non-consented faces
- Accept: cost per 5-min session under target, privacy review passed

### P10 Launch and growth
- [ ] Pilot: 3 shops + 1 kiosk, track try-on -> add-to-bag -> purchase, screenshot share rate
- [ ] International pilot (one non-African market)
- Accept: measured conversion lift vs no-try-on; share rate; return-rate change

## 4. Risks
- Non-commercial licences on open models/datasets (P1 first)
- Real-time quality vs GPU cost; free Colab is for experiments only
- Bias: models trained on narrow bodies/skin tones fail silently -> per-group metrics mandatory
- Biometric/privacy law per country
- Parity claims without measurement -> only tick Section 1 after side-by-side

## 5. Log
| Date | Entry |
| --- | --- |
| 2026-11-24 | Reference video analysed, README journey added, this file created |

| 2026-11-24 | Rules block added; section 0 3D line replaced with real checkboxes from try-on README | try-on folder holds only on-device code (pose, garment, three); no server inference service exists, so parity with a cloud-rendered mirror (P3/P4/P5) needs a new service. 3D path needs one GLB per product, which conflicts with parity goal catalog photo only | src/features/try-on file listing |

## 6. Showroom track (3D store like the Nike reference, /showroom)
- [~] /showroom page: rail, category tabs, tap-to-focus, turn, size, add to cart (src/features/showroom/ShowroomPage.tsx), tsc --noEmit clean 2026-11-25, nav link added, not yet seen on phone
- [ ] Every clothing product has a GLB (target 100%, count shown in the badge)
- [ ] GLB quality gate in admin: block publish of clothing without model3d
- [ ] fps on mid-range Android with 12+ garments on the rail (target >= 30)
- [ ] Draco/meshopt + 1024 px textures so total rail load stays under 15 MB
| 2026-11-25 | Showroom route added from Nike-style reference video | the existing single-photo GLBs are y-down (Garment3D uses scale -y), so showroom flips by default (?flip=0 to undo); GLB gate is the real blocker, not the 3D scene | src/features/showroom/ShowroomPage.tsx |

- [~] Batch pipeline ml/tools/batch_garments.py (photo -> auto score -> cutout -> GLB -> /showroom?local=1), first run on 26 phone photos, quality judged only by eye on _sheet.jpg
| 2026-11-25 | batch_garments.py + showroom local mode; fixed my earlier flip claim | inflate GLBs hang below origin (Y = -(py-top)*s) so they are y-up; the default flip in the first showroom build would show them upside down, flip is now opt-in (?flip=1). Auto-score uses mask size, edge touching, solidity, extra blobs; hangers/strings stay in the mask | ml/tools/batch_garments.py |
- [~] ml/tools/batch_pairs.py: front+back photo pair -> one two-sided GLB (26 photos -> 13 garments), unverified in showroom until viewed
| 2026-11-25 | batch_pairs.py replaces one-GLB-per-photo | per-photo build made every garment two products; the sheet shows photos come in consecutive front/back pairs (13 pairs, all matching). First mesh had staircase edges from the 8 px grid and hanger spikes: now Delaunay with resampled contour + opening to drop the hanger. Back silhouette is mirrored and ANDed with the front, so tie strings/loose bits are cut | ml/tools/batch_pairs.py |
- [~] /showroom2d: cut-out rail with front/back flip (src/features/showroom/Showroom2D.tsx), needs only 2 clean photos per garment, no GLB; not yet seen on phone
| 2026-11-25 | 2D showroom added next to 3D | the 3D mesh from two photos still looks like a puffed bag (no real shape), while the cut-outs on the sheet already look good; so the 2D rail needs no GLB and works for every product with a front photo, and the flip uses the back photo that 3D could only paste onto a flat shell | src/features/showroom/Showroom2D.tsx |
- [~] ml/tools/gemini_style.py: restyle cut-outs via Gemini image model, colour-drift check, compare sheet; not run yet
| 2026-11-25 | Gemini styling step added before products go live | the 2D showroom already reads manifest image/back, so styled images need no UI change; risk is fidelity (lettering such as DKNY, prints, tie strings), so the tool keeps the raw files (image_raw/back_raw), warns on colour drift, and defaults to 2 garments until a human checks the compare sheet | ml/tools/gemini_style.py |
- [~] tools/gemini-prompts.ps1 + ml/tools/styled_send.py + styled_import.py: manual Gemini styling, one prompt per photo, import with colour-drift check; not run yet
| 2026-11-25 | Manual Gemini route (no API key) | each prompt names the garment-specific details that image generators usually damage (DKNY back lettering, tie-dye letters, leopard and cherry print scale, sheer chiffon); prompts are per-garment, written from the contact sheet, so any retaken photo needs its line edited | tools/gemini-prompts.ps1 |
- [~] /showroomfx cloth physics (src/features/showroom/ShowroomFx.tsx): hang + float, pointer push, scroll drift, front/back flip; tsc run, fps on a phone not measured
| 2026-11-25 | Physics showroom + clipboard save tool | Gemini ignored the "hanger" in the prompt and returned a clean floating ghost-mannequin shot (black tee, good fidelity incl. the knot), so the hanger is now drawn in code and the garment is pinned along its top row; spring-to-photo-shape keeps the garment recognisable (pure gravity cloth would collapse a flat photo) | src/features/showroom/ShowroomFx.tsx, tools/save-styled.ps1 |

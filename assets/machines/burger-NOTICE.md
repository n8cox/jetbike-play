# TurtleBot3 Burger GLB — provenance, licence, budget

- `burger.glb` (570,952 bytes, **28,822 tris**) + `burger-preview.png`
  (900×900 software-raster preview of the GLB vertex colours, no GPU).
- Source meshes: ROBOTIS-GIT/turtlebot3, pinned commit
  `328f6c97d369e60ee237a49ee5362946e169954b`, package
  `turtlebot3_description` 2.4.1. Attribution: ROBOTIS / TurtleBot3
  contributors. "TurtleBot3" is ROBOTIS's name, used nominatively.
- Licence: **Apache License 2.0** — `LICENSE` in this folder, fetched at
  the pinned commit, sha256
  `f9946796a8a5bd5981565142fa42e3b0cc36aef6f80e86beaf5905b3c0fef1b5`
  (identical to `../vendor/turtlebot3/LICENSE`); `package.xml` at the pin
  declares `<license>Apache 2.0</license>`. Copyright/licence also embedded
  in the GLB `asset.copyright` + `extras`.
- STLs are NOT vendored (7.6 MB); `build_burger_glb.py` re-fetches them at
  the pin into a cache (`$BURGER_STL_CACHE`, default `/tmp/...`):
  | mesh | source tris | GLB tris | sha256 (source STL) |
  |---|---|---|---|
  | burger_base.stl | 96,524 | 18,442 | `7d7f3329a437b43bbcbbec59f9a2d1df1d88b59c3882c543d979baf73670f025` |
  | left_tire.stl | 21,672 | 3,400 | `578c9452ee51c2f71e5e6723b503d784e58a6ac317fa53ee308e645f204c8d6a` |
  | right_tire.stl | 21,672 | 3,400 | `407aaf271ba7051c6186b220e1dc36b2a6eca688fced66a3347f49747b684596` |
  | lds.stl | 14,566 | 3,580 | `98f0bd7046159f83caab9509293112ef13534368535669124b91b5114c3132f6` |
  Total 154,434 → 28,822 tris (phone budget <30k).
- Decimation: trimesh quadric (`fast-simplification`), per component for
  burger_base/lds so plates/motors/standoffs/boards keep the budget;
  sub-200-face rivets/screws dropped (invisible at phone scale), structural
  56-face standoffs and big thin boards kept.
- Assembly: URDF transforms from `../vendor/turtlebot3/turtlebot3_burger.urdf`
  (net origins, base_footprint frame, metres: base (−0.032,0,0.010),
  wheels (0,±0.080,0.033) net rotation ≈identity, lds (−0.032,0,0.182);
  STL mm ×0.001). Nodes named by URDF link: `base_link`,
  `wheel_left_link`, `wheel_right_link`, `base_scan`.
- Axes/units: glTF Y-up, metres, robot forward **+X**, origin at ground
  centre between wheels (tires touch y=0). Bounds 0.138 × 0.191 × 0.178 m
  (real Burger 0.138×0.192×0.178). In Three.js rotate group +90° about Y
  for −Z forward.
- Materials: per-part PBR (`*_pbr`: base metallic 0.15/rough 0.62, tires
  0/0.92, lds 0.25/0.38) × vertex colours (COLOR_0, linear): dark plates,
  JBJ-orange #E1702B standoff posts + wheel hubs + lidar ring, near-black
  tread with alternating tread blocks/centre groove, dark lidar lens band,
  muted-green PCBs.
- Rebuild: `python3 -m venv ../.venv-mesh && ../.venv-mesh/bin/pip install
  trimesh numpy fast-simplification Pillow pygltflib &&
  ../.venv-mesh/bin/python build_burger_glb.py`
- Honest limits: plate hole-grid edges scallop under decimation; rivets
  gone; smooth normals soften CAD edges; preview is a software raster,
  not a phone/Three.js render — Nathan unseen, not merged/published.

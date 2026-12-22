# Character motion clips

Played on the rigged toon bodies by `person.act` (engine/anim/js/rigbody.js; how to use them:
.claude/skills/explainer-video/reference/characters.md, "Motion from capture").

- `ual/` — Quaternius **Universal Animation Library** (Standard), 46 clips on a Rigify skeleton,
  **CC0** (LICENSE.txt). glTF copy from github.com/J-Ponzo/gltf-universal-animation-library at
  commit e24c23cf2a1323488a3faa226ea7ea21f644b73e. Original: quaternius.com.
- `cmu/*.json` — motion capture from the **CMU Graphics Lab Motion Capture Database**
  (mocap.cs.cmu.edu), BVH conversion by B. Hahne (github.com/una-dinosauria/cmu-mocap). The
  database is free for all uses, commercial included; credit line: "The data used in this project
  was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
  Converted with `scripts/bvh_to_clip.py` to per-bone local rotations of the VRM humanoid plus the
  hips offset in hip heights; `clips.json` names each one and gives its CMU take.

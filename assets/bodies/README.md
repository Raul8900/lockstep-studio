# Rigged bodies (for toon figures)

Artist-made, rigged 3D bodies that `engine/anim/js/rigbody.js` puts under a toon figure's own 2D head
(`"body3d"` in a `people/flat/<name>.json`). Each is a VRM file (1.0, or 0.x, which the loader turns to face the same way): a glTF with humanoid bones down to
every finger joint, so arms, hands and grips are posed on a real skeleton instead of drawn by numbers.
Only the body is used: its face and hair meshes are hidden and the toon head is drawn in their place,
and the body is shaded flat in the figure's own colours.

| File | What | Source | Licence |
|---|---|---|---|
| `pixiv-woman.vrm` | a slim adult woman, T-shirt, shorts and sneakers | `VRM1_Constraint_Twist_Sample`, github.com/vrm-c/vrm-specification `samples/` | VRM Public License 1.0, (c) 2022 pixiv Inc.: commercial use by corporations allowed, modification and redistribution allowed, credit not required (the licence fields embedded in the file) |
| `vroid-man-hoodie.vrm` | a slim adult man, hoodie, trousers and sneakers | `HairSample_Male.vrm` (a VRoid Studio sample), github.com/madjin/vrm-samples `vroid/stable/`, commit e16eb18 | CC0 (the licence name embedded in the file) |
| `vroid-man-shirt.vrm` | a tall adult man, short-sleeved shirt, trousers and sneakers | `Sakurada_Fumiriya.vrm` (a VRoid Studio sample), same repository | CC0 (embedded) |
| `vroid-woman-skirt.vrm` | a slim adult woman, short-sleeved shirt, pleated skirt and sneakers | `Sendagaya_Shino.vrm` (a VRoid Studio sample), same repository | CC0 (embedded) |

The files here are slimmed: every texture is swapped for a 1x1 pixel (the bodies are drawn in flat colours,
so textures are never shown), which takes each from 11-19 MB to about 4 MB. Meshes, bones, morphs and the
licence fields are untouched. To slim a new one, replace each `images[]` bufferView of the GLB with a 1x1 PNG
and repack the binary chunk (a 30-line script).

Accessories (ties, bows, necklaces) are hidden unless the spec sets `"body3d": {"accessories": true}`.

Period clothes (a frock coat, a suit jacket, a waistcoat, a long dress, a tie, bow or cravat) are not bodies:
`engine/anim/js/garments.js` cuts them from a body's own surface and skins them to its bones, from the person's
`outfit` (see the character guide, "Beards, hats and period clothes"). They are fitted on `vroid-man-shirt.vrm`
and `pixiv-woman.vrm`.

Adding one: any VRM whose embedded licence allows commercial use and modification (read its `VRMC_vrm.meta`;
VRoid Studio exports carry the VRoid material names this module recognises: `*_SKIN`, `Tops_*`, `Bottoms_*`,
`Shoes_*`, `*_HAIR`, `Face*`, `Eye*`, matched anywhere in the name, as VRoid samples prefix them like `M00_006_01_Tops_01_CLOTH`). Record its source and licence in this table.

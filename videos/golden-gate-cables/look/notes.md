# golden-gate-cables look-dev (step 8a)

## Locked frames (final tier)
- hook.jpg (4.2 s, scenes/s01_hook.js): golden-exterior (sun [-0.36,0.085,-0.93], key 6.5 #ffb26a, haze 0.00014, clouds 0.4); orange riveted plate (GG_GLSL.orange), slatted footwalk, steel tram ropes, bright wire; fov 60, eye 90 m along the SF footwalk, from [x-22..19, 91..90, -24] to [x+28.5, 89.5, -11.9], x = wheel x; motion slow, no dof. Tower upper left, flagged wheel right third, crew mid.
- shoe.jpg (30.6 s, scenes/s04_shoe.js): studio-dark (key 3.6 warm [3,6,6], rim 9 cool [-3,4.5,-6], pool 45); concrete anchorage, cast-steel shoes, dark timber platform, live wire emissive #ffe9c4; fov 40 to 38, push-in from [-1.25,2.55,4.9] to [-0.8,2.1,3.3], looking at [0.1,1.3,-0.25]; aperture 0.03, dof on.
- strands.jpg (50.2 s, scenes/s06_strands.js): studio-dark (key 4.2 warm [-3,4,5], rim 11 cool [4,3,-4], pool 30); bright sawn wire ends, blue-grey painted jack ring, chrome rams; fov 36, slow push from [1.5,2.05,6.6] to [1.2,1.9,5.6] at [0,1.23,-0.2]; aperture 0.02.

## components.js API (units: metres)
Bridge frame: x along the bridge (-x SF, +x Marin, towers at ±640), y up from the water, z across (-z Pacific, +z bay). Footwalks at z = ±13.7.
- GG = { HALF 640, SIDE 343, END 983, TOWER 227, SADDLE 228, LOW 80, SAG 148, CZ 13.7, FLOOR 1.3, TRAM 4.6, ORANGE }
- ggCableY(x): cable height; ggFloor(x, side=-1, dz=0, dy=0) -> [x,y,z] on the footwalk floor; ggX(u): u 0..1 to x from anchorage to anchorage
- ggWheelX(t, x0, x1, t0, t1): wheel x at a steady pace, eased ends
- ggHex61(): 61 strand centres in strand-pitch units (centre first)
- ggWorld(o) cached by o.key: o.wheels(t) -> [{x, side, dir, flags, from, spin}] (max 4: two meeting wheels = two entries), o.cable(t) 0..1 bundle growth, o.sun, o.people (names to load), o.film
- ggStage(ctx, view, [{fig, at:[x,z], y, face, look, pose, t}], opts): flatStage for people standing on the raised footwalk (y = floor height)
- ggFig(name): a loaded flat person (walt, gus, frank in people/flat/)
- Shoe stage (own frame, metres, floor y=0, wall at x=-1.6): GG_SHOE (shoe, R, rope, wheel, worker), ggShoeWorld({key, phase(t)}), ggShoePhase(t, {grab, hooked, back}) -> {reach, lift, drop, back}, ggShoePose(ph), ggShoeFace(ph), ggShoeLoopOverlay(ctx, view) (call after flatStage so the wire shows in front of his hands)
- Section stage (cut end faces +z, axis at y = GG_SEC.Y 1.95, on a pedestal; six jacks at the hexagon's corners, ring radius GG_SEC.RB 1.74): GG_SEC, ggSectionWorld({key, progress(t), jacks(t)}), ggSectionProgress(t, {bundled, strands, squeezed, round}) -> 0 loose, 0.5 hex strands (spread x1.18), 1 round; ggSectionJacks(t, {jacks, squeezed, end}) -> {arrive, extend, release}. Lit by a soft spot on the cut end (key 1.6, rim 7), so the bundle is the brightest thing.
- Earth (s07): GG_EARTH {TURNS 3.2, R, DROP, SF, U/V/A wrap frame, ll(lat, lon)}, ggEarthWorld({key, wire(t) turns, spin(t), sun}), ggEarthWire(s, spin), ggEarthAt(p, spin). Radius 1, procedural land/ocean/cloud/ice/city lights, atmosphere shell + halo, star dome.
- Late bridge world (s05 builds it, s07/s08 reuse it): GG_LATE.world = ggWorld key 'late', same look options as ggMainWorld; GG_LATE.loopWheelX(t) rolls the flagged wheel in to GG_MAIN().hookX(0) at the video's end.
- Useful cameras: whole bridge from [-1700,260,-1500] to [0,110,0] fov 40 (s02 stub); footwalk eye as hook; section front from [1.4,2.0,6] to [0,1.23,-0.2] fov 36.

## Not done / stubs
- s05–s08 built (step 8b). s08's end frame copies s01_hook.js camA at t = 0 and its crew; the 'late' world copies ggMainWorld's look options: keep both in step with the hook.

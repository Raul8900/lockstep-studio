"""The real patent of 1861, as a sheet of paper under the same lamp: from its drawing of the same pins, turned upright, to the date."""
from _lock import *
its, trick, year = at('yale', "it's"), at('yale', 'trick'), at('yale', '1861')
START, END = its - 0.12, at('twist', 'but') - 0.30
PW, PH = 200.0, 326.7                                           # the sheet, mm; (u, v) are fractions of the scan from its top left
P = lambda u, v, z=0: Vector(((u - .5) * PW, (.5 - v) * PH, z))

def build(S):
    r = S.rig("studio", center=(0, 0, 0), size=150, floor_z=-2.2, key="#ffdcae")
    S.exposure, S.look, S.bloom = -2.25, "High Contrast", 0.12
    n, m = 60, 90
    curl = lambda u, v: 9 * max(0, u - .72) ** 2 * 6 + 5 * max(0, .22 - v) ** 2 * 9 + .5 * math.sin(u * 7 + v * 3)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("uv")
    vs = [[bm.verts.new(P(i / n, j / m, curl(i / n, j / m))) for i in range(n + 1)] for j in range(m + 1)]
    for j in range(m):
        for i in range(n):
            f = bm.faces.new([vs[j + 1][i], vs[j + 1][i + 1], vs[j][i + 1], vs[j][i]])
            for l, (a, b) in zip(f.loops, ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))):
                l[uv].uv = (a / n, 1 - b / m)
    mat = S.mat("paper", "#e9dcbc", wear=0.2)
    nt = mat.node_tree; b = nt.nodes["Principled BSDF"]
    img = nt.nodes.new("ShaderNodeTexImage"); img.image = bpy.data.images.load(str(S._media("yale-patent-1861", (".jpg",))))
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    nt.links.new(img.outputs[0], mix.inputs["Factor"])
    mix.inputs["A"].default_value = (0.012, 0.009, 0.007, 1); mix.inputs["B"].default_value = (*_paper, 1)
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    S._mesh(bm, "sheet", 0, 180, mat=mat)
    # one real pin, gold below, steel above, lying beside its own drawing
    g = S.empty(at=P(.70, .335, 5.2))
    for part in (S.lathe([(0, 0), (1.6, 0), (5, 3.6), (5, 22), (0, 22)], mat=S.mat("gold", "#f0a92e", .25, wear=.02, brushed=.55), bevel=.3), S.lathe([(0, 22.5), (5, 22.5), (5, 40), (0, 40)], mat=S.mat("steel", "#cfd6e0", .23, wear=.02, brushed=.55), bevel=.3)):
        part.parent = g
    g.rotation_euler = (0, -pi / 2, -.3)
    S.anchor("date0", None, P(.548, .129)); S.anchor("date1", None, P(.874, .127))      # both ends of "Patented Jan. 29, 1861."
    # his Fig. 8: with the key in, the cuts of its pins meet along one line. The same green, laid over the ink
    at_ = lambda x, y: P((y + 668.6) / 1592, (1456 - x) / 2600)              # a place in Fig. 8, measured on the scan turned upright
    S.anchor("cut0", None, at_(376, 309)); S.anchor("cut1", None, at_(464, 309))
    for i, (l, r, t0, t1) in enumerate(((381, 394, 246, 355), (402, 417, 232, 345), (423, 438, 227, 334), (444, 459, 233, 342))):     # its pins
        for n, (x, y) in enumerate(((l, t0), (r, t0), (l, 309), (r, 309), (l, t1), (r, t1))): S.anchor(f"p{i}{n}", None, at_(x, y))
    top, fig = P(.58, .10), P(.60, .435)
    # the figures lie sideways on the sheet: from this side its springs are on top, like ours; then round to the date
    S.camera([
        (START,        dict(eye=fig + Vector((-24, 11, 60)), to=fig + Vector((1, 11, 0)), lens=46, blur=.004)),
        (trick + .45,  dict(eye=fig + Vector((-21, 12, 48)), to=fig + Vector((0, 12, 0)), lens=46)),
        (year,         dict(eye=top + Vector((6, -92, 176)), to=top + Vector((9, -37, 0)), lens=37)),
        (END + .1,     dict(eye=top + Vector((8, -82, 158)), to=top + Vector((11, -33, 0)), lens=37)),
    ], hand=.15)
    return None

_paper = (0.66, 0.47, 0.25)

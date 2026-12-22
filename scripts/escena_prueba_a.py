#!/usr/bin/env python3
"""
Prueba de estilo A: campo de tierra de un pueblo al atardecer con pequena grada,
Leo (assets/personajes/leo.blend) como protagonista y dos ojeadores (ojeador1/2.blend).
3 planos en vertical 1080x1920, 30 fps, EEVEE, 300 frames (10 s).

Uso:
  Blender -b -P scripts/escena_prueba_a.py -- stills [pct] [samples]   -> out/test_A/frame_XXXX.png (frames 40,150,260)
  Blender -b -P scripts/escena_prueba_a.py -- anim [samples]           -> out/frames_A/frame_XXXX.png (1..300)
"""
import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Matrix, Euler

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out")
PERSONAJES = os.path.join(ROOT, "assets", "personajes")

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["stills"]
MODE = ARGS[0] if ARGS else "stills"

FPS = 30
F_START, F_END = 1, 300

# ------------------------------------------------------------------ limpieza
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.lights,
             bpy.data.cameras, bpy.data.worlds, bpy.data.images):
    for b in list(coll):
        if b.users == 0:
            coll.remove(b)

scene = bpy.context.scene
COL = scene.collection

# ------------------------------------------------------------------ utilidades
def link(ob):
    COL.objects.link(ob)
    return ob


def make_mat(name, base=(0.5, 0.5, 0.5), rough=0.7, metal=0.0, emis=None, emis_str=0.0, spec=0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*base, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = spec
    if emis is not None:
        bsdf.inputs['Emission Color'].default_value = (*emis, 1.0)
        bsdf.inputs['Emission Strength'].default_value = emis_str
    return mat


def box_mesh(name, sx, sy, sz, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    """Caja con dimensiones reales (escala del objeto = 1). loc = centro."""
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    v = [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
         (-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    return link(ob)


def plane_mesh(name, w, d, loc, mat=None, subdiv=1):
    nx, ny = subdiv, subdiv
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            verts.append((-w / 2 + w * i / nx, -d / 2 + d * j / ny, 0.0))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    return link(ob)


def gable_mesh(name, w, d, h, loc, mat=None):
    """Tejado a dos aguas con cumbrera a lo largo de X."""
    hx, hy = w / 2, d / 2
    v = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0), (-hx, 0, h), (hx, 0, h)]
    f = [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.update()
    if mat:
        me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    return link(ob)


def add_cyl(name, r, h, loc, mat=None, vertices=16, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=r, depth=h, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    if mat:
        ob.data.materials.append(mat)
    return ob


def add_sphere(name, r, loc, mat=None, scale=(1, 1, 1), segs=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    if mat:
        ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def add_area(name, loc, target, energy, color, size):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    ld.size = size
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


def add_point(name, loc, energy, color, radius=0.15):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    return ob


# ------------------------------------------------------------------ mundo (cielo atardecer)
SUN_DIR = Vector((0.02, 0.97, 0.172)).normalized()


def build_world():
    world = bpy.data.worlds.new("Atardecer")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.05
    mr.inputs['From Max'].default_value = 0.62
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    el = ramp.color_ramp.elements
    el[0].position = 0.0
    el[0].color = (1.0, 0.40, 0.09, 1)
    el[1].position = 1.0
    el[1].color = (0.012, 0.02, 0.11, 1)
    for pos, col in ((0.045, (1.0, 0.34, 0.09, 1)), (0.11, (0.96, 0.27, 0.13, 1)),
                     (0.21, (0.68, 0.20, 0.30, 1)), (0.38, (0.26, 0.13, 0.38, 1)), (0.7, (0.06, 0.06, 0.24, 1))):
        e = el.new(pos)
        e.color = col
    # halo y disco solar
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    nt.links.new(tc.outputs['Generated'], dot.inputs[0])
    dot.inputs[1].default_value = SUN_DIR
    clamp = nt.nodes.new('ShaderNodeMath')
    clamp.operation = 'MAXIMUM'
    clamp.inputs[1].default_value = 0.0
    nt.links.new(dot.outputs['Value'], clamp.inputs[0])
    p_halo = nt.nodes.new('ShaderNodeMath')
    p_halo.operation = 'POWER'
    p_halo.inputs[1].default_value = 24.0
    nt.links.new(clamp.outputs['Value'], p_halo.inputs[0])
    f_halo = nt.nodes.new('ShaderNodeMath')
    f_halo.operation = 'MULTIPLY'
    f_halo.inputs[1].default_value = 1.1
    nt.links.new(p_halo.outputs['Value'], f_halo.inputs[0])
    mix_halo = nt.nodes.new('ShaderNodeMixRGB')
    mix_halo.blend_type = 'MIX'
    nt.links.new(f_halo.outputs['Value'], mix_halo.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix_halo.inputs['Color1'])
    mix_halo.inputs['Color2'].default_value = (1.0, 0.56, 0.18, 1)
    p_disc = nt.nodes.new('ShaderNodeMath')
    p_disc.operation = 'POWER'
    p_disc.inputs[1].default_value = 7000.0
    nt.links.new(clamp.outputs['Value'], p_disc.inputs[0])
    m_disc = nt.nodes.new('ShaderNodeMath')
    m_disc.operation = 'MULTIPLY'
    m_disc.inputs[1].default_value = 14.0
    nt.links.new(p_disc.outputs['Value'], m_disc.inputs[0])
    disc_col = nt.nodes.new('ShaderNodeMixRGB')
    disc_col.blend_type = 'MULTIPLY'
    disc_col.inputs['Fac'].default_value = 1.0
    disc_col.inputs['Color1'].default_value = (1.0, 0.66, 0.34, 1)
    nt.links.new(m_disc.outputs['Value'], disc_col.inputs['Color2'])
    add = nt.nodes.new('ShaderNodeMixRGB')
    add.blend_type = 'ADD'
    add.inputs['Fac'].default_value = 1.0
    nt.links.new(mix_halo.outputs['Color'], add.inputs['Color1'])
    nt.links.new(disc_col.outputs['Color'], add.inputs['Color2'])
    nt.links.new(add.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])
    return world


build_world()

# ------------------------------------------------------------------ materiales procedurales
def mat_tierra():
    mat = make_mat("Tierra", base=(0.40, 0.27, 0.15), rough=0.95, spec=0.2)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 0.9
    n1.inputs['Detail'].default_value = 8.0
    n1.inputs['Roughness'].default_value = 0.62
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    r1 = nt.nodes.new('ShaderNodeValToRGB')
    r1.color_ramp.elements[0].position = 0.38
    r1.color_ramp.elements[0].color = (0.24, 0.145, 0.075, 1)
    r1.color_ramp.elements[1].position = 0.68
    r1.color_ramp.elements[1].color = (0.48, 0.31, 0.15, 1)
    nt.links.new(n1.outputs['Fac'], r1.inputs['Fac'])
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 0.22
    n2.inputs['Detail'].default_value = 5.0
    nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
    r2 = nt.nodes.new('ShaderNodeValToRGB')
    r2.color_ramp.elements[0].position = 0.52
    r2.color_ramp.elements[1].position = 0.68
    nt.links.new(n2.outputs['Fac'], r2.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs['Color2'].default_value = (0.26, 0.20, 0.09, 1)
    nt.links.new(r2.outputs['Color'], mix.inputs['Fac'])
    nt.links.new(r1.outputs['Color'], mix.inputs['Color1'])
    nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
    n3 = nt.nodes.new('ShaderNodeTexNoise')
    n3.inputs['Scale'].default_value = 28.0
    n3.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], n3.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.45
    bump.inputs['Distance'].default_value = 0.03
    nt.links.new(n3.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_tierra_verde():
    mat = make_mat("TerrenoSeco", base=(0.2, 0.17, 0.09), rough=1.0, spec=0.1)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 0.05
    n1.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    r1 = nt.nodes.new('ShaderNodeValToRGB')
    r1.color_ramp.elements[0].position = 0.40
    r1.color_ramp.elements[0].color = (0.13, 0.12, 0.055, 1)
    r1.color_ramp.elements[1].position = 0.65
    r1.color_ramp.elements[1].color = (0.27, 0.21, 0.09, 1)
    nt.links.new(n1.outputs['Fac'], r1.inputs['Fac'])
    nt.links.new(r1.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def mat_madera():
    mat = make_mat("Madera", base=(0.4, 0.24, 0.12), rough=0.8, spec=0.3)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    w = nt.nodes.new('ShaderNodeTexWave')
    w.inputs['Scale'].default_value = 2.5
    w.inputs['Distortion'].default_value = 5.0
    w.inputs['Detail'].default_value = 2.0
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (0.26, 0.14, 0.07, 1)
    r.color_ramp.elements[1].color = (0.52, 0.32, 0.16, 1)
    nt.links.new(w.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def mat_hormigon():
    mat = make_mat("Hormigon", base=(0.52, 0.48, 0.42), rough=0.9, spec=0.2)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 3.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (0.30, 0.25, 0.20, 1)
    r.color_ramp.elements[1].color = (0.50, 0.43, 0.35, 1)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def mat_cal_faded():
    mat = make_mat("Cal", base=(0.82, 0.78, 0.70), rough=1.0, spec=0.1)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 6.0
    n.inputs['Detail'].default_value = 8.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.42
    r.color_ramp.elements[0].color = (0.40, 0.26, 0.14, 1)
    r.color_ramp.elements[1].position = 0.68
    r.color_ramp.elements[1].color = (0.78, 0.72, 0.63, 1)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def mat_red():
    mat = make_mat("Red", base=(0.9, 0.9, 0.9), rough=0.8)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mx = nt.nodes.new('ShaderNodeMapping')
    mx.inputs['Scale'].default_value = (34.0, 34.0, 1.0)
    nt.links.new(tc.outputs['UV'], mx.inputs['Vector'])
    wx = nt.nodes.new('ShaderNodeTexWave')
    wx.bands_direction = 'X'
    wx.inputs['Scale'].default_value = 1.0
    wy = nt.nodes.new('ShaderNodeTexWave')
    wy.bands_direction = 'Y'
    wy.inputs['Scale'].default_value = 1.0
    nt.links.new(mx.outputs['Vector'], wx.inputs['Vector'])
    nt.links.new(mx.outputs['Vector'], wy.inputs['Vector'])
    gx = nt.nodes.new('ShaderNodeMath')
    gx.operation = 'GREATER_THAN'
    gx.inputs[1].default_value = 0.86
    gy = nt.nodes.new('ShaderNodeMath')
    gy.operation = 'GREATER_THAN'
    gy.inputs[1].default_value = 0.86
    nt.links.new(wx.outputs['Fac'], gx.inputs[0])
    nt.links.new(wy.outputs['Fac'], gy.inputs[0])
    mx2 = nt.nodes.new('ShaderNodeMath')
    mx2.operation = 'MAXIMUM'
    nt.links.new(gx.outputs['Value'], mx2.inputs[0])
    nt.links.new(gy.outputs['Value'], mx2.inputs[1])
    nt.links.new(mx2.outputs['Value'], bsdf.inputs['Alpha'])
    try:
        mat.surface_render_method = 'BLENDED'
    except Exception:
        pass
    return mat


def mat_balon():
    mat = make_mat("Balon", base=(0.9, 0.9, 0.9), rough=0.45, spec=0.5)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    v = nt.nodes.new('ShaderNodeTexVoronoi')
    v.feature = 'DISTANCE_TO_EDGE'
    v.inputs['Scale'].default_value = 2.4
    nt.links.new(tc.outputs['Object'], v.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position = 0.025
    r.color_ramp.elements[0].color = (0.03, 0.03, 0.03, 1)
    r.color_ramp.elements[1].position = 0.05
    r.color_ramp.elements[1].color = (0.92, 0.92, 0.92, 1)
    nt.links.new(v.outputs['Distance'], r.inputs['Fac'])
    v2 = nt.nodes.new('ShaderNodeTexVoronoi')
    v2.feature = 'F1'
    v2.inputs['Scale'].default_value = 2.4
    v2.inputs['Randomness'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], v2.inputs['Vector'])
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(v2.outputs['Color'], sep.inputs['Color'])
    gt = nt.nodes.new('ShaderNodeMath')
    gt.operation = 'GREATER_THAN'
    gt.inputs[1].default_value = 0.72
    nt.links.new(sep.outputs['Red'], gt.inputs[0])
    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs['Color2'].default_value = (0.04, 0.04, 0.05, 1)
    nt.links.new(gt.outputs['Value'], mix.inputs['Fac'])
    nt.links.new(r.outputs['Color'], mix.inputs['Color1'])
    nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


M_TIERRA = mat_tierra()
M_TERRENO = mat_tierra_verde()
M_MADERA = mat_madera()
M_HORMIGON = mat_hormigon()
M_CAL = mat_cal_faded()
M_RED = mat_red()
M_BALON = mat_balon()
M_POSTE = make_mat("PosteBlanco", base=(0.88, 0.87, 0.84), rough=0.4)
M_METAL = make_mat("MetalOscuro", base=(0.12, 0.12, 0.13), rough=0.5, metal=0.6)
M_FOCO = make_mat("FocoLuz", base=(1.0, 0.8, 0.5), emis=(1.0, 0.72, 0.4), emis_str=6.0)
M_VENTANA = make_mat("Ventana", base=(1.0, 0.6, 0.25), emis=(1.0, 0.58, 0.22), emis_str=4.0)
M_PARED_CAL = make_mat("ParedCal", base=(0.78, 0.70, 0.58), rough=0.9)
M_PARED_OCRE = make_mat("ParedOcre", base=(0.66, 0.48, 0.30), rough=0.9)
M_TEJADO = make_mat("Tejado", base=(0.48, 0.20, 0.11), rough=0.85)
M_ARBOL = make_mat("Arbol", base=(0.06, 0.10, 0.05), rough=0.95)
M_TALLO = make_mat("Tallo", base=(0.14, 0.10, 0.07), rough=0.95)
M_COLINA = make_mat("Colina", base=(0.13, 0.09, 0.14), rough=1.0)
M_CUADERNO = make_mat("CuadernoTapa", base=(0.05, 0.07, 0.16), rough=0.6)
M_PAPEL = make_mat("Papel", base=(0.86, 0.82, 0.70), rough=0.9)
M_BOLI = make_mat("Boligrafo", base=(0.03, 0.05, 0.25), rough=0.35)

# ------------------------------------------------------------------ suelo y campo
plane_mesh("Terreno", 700, 700, (0, 60, -0.02), M_TERRENO)
# campo de tierra: x -30..30, y -16..11.4
plane_mesh("Campo_Tierra", 60, 27.2, (0, -2.4, 0.0), M_TIERRA)
# pequenos monticulos de tierra en los bordes para que no sea un plano perfecto
for (mx, my, rx, rz) in ((-33, 5, 2.2, 0.35), (32, 2, 2.5, 0.4), (-31, -13, 2.0, 0.3), (31, -14, 2.4, 0.32),
                          (-13, 12.6, 2.4, 0.22), (15, 12.4, 2.8, 0.25)):
    add_sphere(f"Monticulo_{mx}_{my}", 1.0, (mx, my, -0.1), M_TIERRA, scale=(rx, 1.6, rz), segs=16, rings=8)

Z_LINEA = 0.012
ANCHO_LINEA = 0.13


def linea_h(name, x0, x1, y, ancho=ANCHO_LINEA):
    return box_mesh(name, abs(x1 - x0), ancho, 0.006, ((x0 + x1) / 2, y, Z_LINEA + 0.003), mat=M_CAL)


def linea_v(name, y0, y1, x, ancho=ANCHO_LINEA):
    return box_mesh(name, ancho, abs(y1 - y0), 0.006, (x, (y0 + y1) / 2, Z_LINEA + 0.003), mat=M_CAL)


# Limites del campo (largo en X: -26..26; ancho en Y: -13.5..9.1)
linea_h("Linea_Banda_N", -26, 26, 9.1)
linea_h("Linea_Banda_S", -26, 26, -13.5)
linea_v("Linea_Fondo_O", -13.5, 9.4, -26)
linea_v("Linea_Fondo_E", -13.5, 9.4, 26)
linea_v("Linea_Medio", -13.5, 9.4, 0)
# area grande lado este (x 17..26, y -7.2..3.1)
linea_v("Area_E1", -7.2, 3.1, 17)
linea_h("Area_E2", 17, 26, 3.1)
linea_h("Area_E3", 17, 26, -7.2)
linea_v("Area_O1", -7.2, 3.1, -17)
linea_h("Area_O2", -26, -17, 3.1)
linea_h("Area_O3", -26, -17, -7.2)
# circulo central en (0,-2.05)
R_CIRC = 5.2
verts, faces = [], []
NSEG = 56
for i in range(NSEG):
    a0 = 2 * math.pi * i / NSEG
    a1 = 2 * math.pi * (i + 1) / NSEG
    for (r, a) in ((R_CIRC - ANCHO_LINEA / 2, a0), (R_CIRC + ANCHO_LINEA / 2, a0),
                   (R_CIRC + ANCHO_LINEA / 2, a1), (R_CIRC - ANCHO_LINEA / 2, a1)):
        verts.append((r * math.cos(a), -2.05 + r * math.sin(a), Z_LINEA + 0.003))
for i in range(NSEG):
    b = i * 4
    faces.append((b, b + 1, b + 2, b + 3))
me = bpy.data.meshes.new("Circulo_Central")
me.from_pydata(verts, [], faces)
me.update()
me.materials.append(M_CAL)
link(bpy.data.objects.new("Circulo_Central", me))

# ------------------------------------------------------------------ grada
GRADA_X = 9.2
GRADA_Y0 = 9.8
FILA_PROF = 0.8
FILA_ALTO = 0.45
for i in range(4):
    y_centro = GRADA_Y0 + i * FILA_PROF + FILA_PROF / 2
    top = FILA_ALTO * (i + 1)
    box_mesh(f"Grada_Riser_{i}", GRADA_X, FILA_PROF, top - 0.07, (0, y_centro, (top - 0.07) / 2), mat=M_HORMIGON)
    box_mesh(f"Grada_Tabla_{i}", GRADA_X + 0.1, FILA_PROF + 0.06, 0.07, (0, y_centro - 0.03, top - 0.035), mat=M_MADERA)
# murete trasero bajo (deja el cielo libre detras de los ojeadores)
Y_BACK = GRADA_Y0 + 4 * FILA_PROF + 0.12
box_mesh("Murete_Trasero", GRADA_X + 0.4, 0.26, 2.15, (0, Y_BACK, 1.075), mat=M_HORMIGON)
# muretes laterales escalonados
for lado in (-1, 1):
    for i in range(4):
        y_centro = GRADA_Y0 + i * FILA_PROF + FILA_PROF / 2
        top = FILA_ALTO * (i + 1) + 0.55
        box_mesh(f"Grada_Lateral_{lado}_{i}", 0.22, FILA_PROF + 0.04, top, (lado * (GRADA_X / 2 + 0.11), y_centro, top / 2), mat=M_HORMIGON)
# torres de focos en las esquinas delanteras de la grada
for lado in (-1, 1):
    px, py = lado * (GRADA_X / 2 + 0.15), GRADA_Y0 - 0.25
    add_cyl(f"Torre_{lado}", 0.06, 4.6, (px, py, 2.3), M_METAL, vertices=12)
    box_mesh(f"Foco_{lado}", 0.5, 0.3, 0.22, (px, py - 0.1, 4.55), rot=(math.radians(-35), 0, 0), mat=M_METAL)
    box_mesh(f"FocoLente_{lado}", 0.42, 0.04, 0.16, (px, py - 0.255, 4.49), rot=(math.radians(-35), 0, 0), mat=M_FOCO)
    add_point(f"FocoLuz_{lado}", (px, py - 0.5, 4.3), 60.0, (1.0, 0.72, 0.42), radius=0.25)

# ------------------------------------------------------------------ porteria (a la derecha)

def build_porteria(nombre, loc, rot_z):
    parent = bpy.data.objects.new(nombre, None)
    link(parent)
    parent.location = loc
    parent.rotation_euler = (0, 0, rot_z)
    W = 3.66  # medio ancho
    H = 2.44
    parts = []
    for s in (-1, 1):
        parts.append(add_cyl("P_" + nombre, 0.065, H, (0, s * W, H / 2), M_POSTE, vertices=14))
        parts.append(add_cyl("R_" + nombre, 0.04, 1.15, (0.0, s * W, H + 0.02), M_POSTE, vertices=10,
                             rot=(0, math.radians(90), 0)))
    parts.append(add_cyl("T_" + nombre, 0.065, 2 * W + 0.13, (0, 0, H), M_POSTE, vertices=14, rot=(math.radians(90), 0, 0)))
    # red trasera y laterales
    red_back = bpy.ops.mesh.primitive_plane_add(size=1, location=(-1.15, 0, H / 2), rotation=(math.radians(90), 0, math.radians(90)))
    ob = bpy.context.active_object
    ob.name = "RedTrasera_" + nombre
    ob.scale = (H, 2 * W + 0.1, 1)
    ob.data.materials.append(M_RED)
    parts.append(ob)
    red_top = bpy.ops.mesh.primitive_plane_add(size=1, location=(-0.575, 0, H + 0.02), rotation=(0, 0, math.radians(90)))
    ob = bpy.context.active_object
    ob.name = "RedTecho_" + nombre
    ob.scale = (1.18, 2 * W + 0.1, 1)
    ob.data.materials.append(M_RED)
    parts.append(ob)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_plane_add(size=1, location=(-0.575, s * W, H / 2))
        ob = bpy.context.active_object
        ob.name = "RedLado_" + nombre
        ob.scale = (1.15, H, 1)
        ob.rotation_euler = (math.radians(90), 0, 0)
        ob.data.materials.append(M_RED)
        parts.append(ob)
    for p in parts:
        p.parent = parent
    return parent


build_porteria("Porteria_E", (25.75, -2.05, 0), math.radians(-70))
build_porteria("Porteria_O", (-25.75, -2.05, 0), math.radians(110))

# ------------------------------------------------------------------ pueblo, arboles, colinas
CASAS = [(-11.8, 25.5, 6.0, 5.0, 3.6, 0, M_PARED_CAL), (-19.0, 24.0, 7.0, 5.5, 4.0, 0, M_PARED_OCRE),
         (-26.5, 27.5, 5.5, 4.6, 3.3, 0, M_PARED_CAL), (12.0, 25.5, 6.5, 5.0, 3.8, 0, M_PARED_OCRE),
         (19.5, 24.5, 6.0, 5.0, 3.4, 0, M_PARED_CAL), (27.0, 27.5, 6.5, 5.0, 3.9, 0, M_PARED_OCRE),
         (-34.0, 25.0, 6.0, 5.0, 3.5, 0, M_PARED_CAL), (34.5, 25.0, 6.0, 5.0, 3.5, 0, M_PARED_CAL)]
for idx, (hx, hy, hw, hd, hh, _, mpar) in enumerate(CASAS):
    box_mesh(f"Casa_{idx}", hw, hd, hh, (hx, hy, hh / 2), mat=mpar)
    gable_mesh(f"Tejado_{idx}", hw + 0.7, hd + 0.7, 1.7, (hx, hy, hh), M_TEJADO)
    for (ox, oz) in ((-hw * 0.25, hh * 0.58), (hw * 0.22, hh * 0.58)):
        box_mesh(f"Ventana_{idx}_{ox}", 0.85, 0.06, 0.95, (hx + ox, hy - hd / 2 - 0.02, oz), mat=M_VENTANA)

# iglesia con torre (apartada del centro para dejar el atardecer libre tras la grada)
box_mesh("Iglesia", 7.0, 6.0, 5.0, (-20.5, 36.0, 2.5), mat=M_PARED_CAL)
gable_mesh("Iglesia_Tejado", 7.6, 6.6, 2.0, (-20.5, 36.0, 5.0), M_TEJADO)
box_mesh("Torre", 2.6, 2.6, 11.0, (-25.5, 35.0, 5.5), mat=M_PARED_CAL)
gable_mesh("Torre_Tejado", 3.0, 3.0, 2.2, (-25.5, 35.0, 11.0), M_TEJADO)
box_mesh("Torre_Ventana", 0.9, 0.06, 1.4, (-25.5, 35.0 - 1.32, 9.4), mat=M_VENTANA)
# arboles: cipreses lejanos (silueta) y copas redondas a los lados del pueblo
for (tx, ty, th, r) in ((4.8, 56.0, 6.5, 0.95), (-6.0, 60.0, 7.0, 1.0), (16.0, 30.0, 6.0, 0.95), (-15.0, 30.5, 6.5, 1.0),
                         (-9.0, 29.0, 5.5, 0.9), (23.0, 29.0, 6.0, 0.9), (9.5, 29.5, 5.5, 0.9), (-30.0, 30.0, 6.0, 0.95)):
    add_sphere(f"Cipres_{tx}", 1.0, (tx, ty, th * 0.55), M_ARBOL, scale=(r, r, th * 0.55), segs=14, rings=10)
for (tx, ty, th, r) in ((-21.5, 23.0, 2.6, 2.2), (15.0, 22.5, 2.4, 2.4), (24.0, 23.5, 2.8, 2.2), (-31.0, 24.0, 2.6, 2.2)):
    add_cyl(f"Tronco_{tx}", 0.22, th, (tx, ty, th / 2), M_TALLO, vertices=10)
    add_sphere(f"Copa_{tx}", r, (tx, ty, th + r * 0.6), M_ARBOL, scale=(1, 1, 0.85), segs=16, rings=10)
# colinas lejanas
for (hx, hy, sx, sy, sz) in ((-70, 150, 75, 35, 20), (10, 190, 90, 40, 26), (95, 160, 80, 35, 18), (-140, 205, 80, 40, 24), (170, 205, 90, 40, 22)):
    add_sphere(f"Colina_{hx}", 1.0, (hx, hy, -2), M_COLINA, scale=(sx, sy, sz), segs=24, rings=12)

# ------------------------------------------------------------------ sol y luces
sun_data = bpy.data.lights.new("Sol", 'SUN')
sun_data.energy = 8.0
sun_data.color = (1.0, 0.48, 0.22)
sun_data.angle = math.radians(2.5)
sun = bpy.data.objects.new("Sol", sun_data)
link(sun)
sun.rotation_euler = (-SUN_DIR).to_track_quat('-Z', 'Y').to_euler()

# luces de apoyo para que los personajes esten bien iluminados en cada plano
add_area("Luz_Leo_General", (-2.6, -3.4, 2.6), (0.6, 0.4, 1.0), 220.0, (1.0, 0.80, 0.62), 2.5)
add_area("Luz_Leo_General_Relleno", (2.6, -1.2, 1.8), (0.6, 0.4, 1.0), 45.0, (1.0, 0.72, 0.55), 2.5)
add_area("Luz_Ojeadores_Clave", (-0.9, 7.3, 3.45), (0.0, 11.8, 2.2), 420.0, (1.0, 0.82, 0.64), 2.0)
add_area("Luz_Ojeadores_Relleno", (1.9, 8.2, 2.2), (0.0, 11.8, 2.2), 80.0, (0.95, 0.80, 0.85), 2.5)
add_area("Luz_Rim_Ojeadores", (0.7, 13.5, 3.6), (0.0, 11.8, 2.4), 140.0, (1.0, 0.55, 0.30), 1.2)
add_area("Luz_Leo_PrimerPlano", (2.05, -0.70, 1.92), (0.6, 0.3, 1.64), 115.0, (1.0, 0.78, 0.58), 0.9)
add_area("Luz_Leo_PrimerPlano_Relleno", (-0.55, -1.35, 1.5), (0.6, 0.3, 1.62), 14.0, (0.85, 0.80, 1.0), 1.4)
add_area("Luz_Leo_PrimerPlano_Rim", (0.55, 1.35, 2.30), (0.6, 0.35, 1.72), 190.0, (1.0, 0.48, 0.24), 0.6)

# ------------------------------------------------------------------ personajes
def append_blend(path, types=('ARMATURE', 'MESH')):
    result = []
    with bpy.data.libraries.load(path, link=False) as (df, dt):
        names = [n for n in df.objects]
    # cargar todo y filtrar
    with bpy.data.libraries.load(path, link=False) as (df, dt):
        dt.objects = names
    for o in dt.objects:
        if o is not None and o.type in types:
            try:
                COL.objects.link(o)
            except RuntimeError:
                pass
            result.append(o)
    return result


leo_objs = append_blend(os.path.join(PERSONAJES, "leo.blend"))
o1_objs = append_blend(os.path.join(PERSONAJES, "ojeador1.blend"))
o2_objs = append_blend(os.path.join(PERSONAJES, "ojeador2.blend"))


def get_arm(objs, prefix):
    for o in objs:
        if o.type == 'ARMATURE' and o.name.startswith(prefix):
            return o
    raise RuntimeError("No armature for " + prefix)


LEO = get_arm(leo_objs, "Leo_Marin")
O1 = get_arm(o1_objs, "Ojeador_A")
O2 = get_arm(o2_objs, "Ojeador_B")

LEO_POS = Vector((0.62, 0.42, 0.0))
SEAT_Z = 1.35 + 0.11 - 0.90          # altura del rig: sentado en la fila 2, con los pies por encima de la fila 1
O1_POS = (-0.42, 11.82, SEAT_Z)       # ojeador de la chaqueta (libreta)
O2_POS = (0.42, 11.76, SEAT_Z)        # ojeador del traje (senala)
O1_ROTZ = math.radians(7.0)
O2_ROTZ = math.radians(-7.0)

LEO.location = LEO_POS
LEO.rotation_euler = (0, 0, 0)
O1.location = O1_POS
O1.rotation_euler = (0, 0, O1_ROTZ)
O2.location = O2_POS
O2.rotation_euler = (0, 0, O2_ROTZ)

X = (1, 0, 0)
Y = (0, 1, 0)
Z = (0, 0, 1)


def bname(n):
    return "mixamorig:" + n


def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()


def rot(arm, bone, axis, deg):
    if abs(deg) < 1e-6:
        return
    pb = arm.pose.bones[bname(bone)]
    bpy.context.view_layer.update()
    head = pb.matrix.to_translation()
    R = Matrix.Rotation(math.radians(deg), 4, Vector(axis))
    pb.matrix = Matrix.Translation(head) @ R @ Matrix.Translation(-head) @ pb.matrix
    bpy.context.view_layer.update()


def apply_ops(arm, ops):
    for (bone, axis, deg) in ops:
        rot(arm, bone, axis, deg)


def key_all(arm, frame):
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=frame)


def bone_world(arm, bone, tail=False):
    pb = arm.pose.bones[bname(bone)]
    m = arm.matrix_world @ pb.matrix
    if tail:
        m = m @ Matrix.Translation((0, pb.bone.length, 0))
    return m


def finger_ops(side, amt=40.0, thumb=None, straight_index=False):
    """Cierra los dedos de una mano (T-pose: palma hacia abajo). side: 'Left' o 'Right'."""
    sgn = 1.0 if side == 'Left' else -1.0
    if thumb is None:
        thumb = amt * 0.7
    ops = []
    for fn in ("Index", "Middle", "Ring", "Pinky"):
        a = 0.0 if (straight_index and fn == "Index") else amt
        f = 1.15 if fn in ("Middle", "Ring") else 1.0
        for lvl, k in ((1, 0.85), (2, 1.0), (3, 0.75)):
            ops.append((f"{side}Hand{fn}{lvl}", Y, sgn * a * f * k))
    ops.append((f"{side}HandThumb1", Y, sgn * thumb * 0.6))
    ops.append((f"{side}HandThumb1", Z, -sgn * thumb * 0.5))
    ops.append((f"{side}HandThumb2", Y, sgn * thumb * 0.8))
    ops.append((f"{side}HandThumb3", Y, sgn * thumb * 0.6))
    return ops


# ---- poses
def leo_ops(head_turn=0.0, head_pitch=0.0, breathe=0.0, spine_turn=0.0):
    return [
        *finger_ops('Left', 38.0), *finger_ops('Right', 38.0),
        ('LeftArm', Y, 30), ('RightArm', Y, -30),
        ('LeftForeArm', X, -10 - breathe), ('RightForeArm', X, -10 - breathe),
        ('LeftArm', X, 3), ('RightArm', X, 3),
        ('Spine2', X, -2.0 - breathe * 0.5),
        ('Spine2', Z, spine_turn),
        ('Head', Z, head_turn), ('Head', X, head_pitch),
        ('LeftUpLeg', Z, -5), ('RightUpLeg', Z, 5),
    ]


def pose_leo(frame, head_turn=0.0, head_pitch=0.0, breathe=0.0, spine_turn=0.0):
    reset_pose(LEO)
    apply_ops(LEO, leo_ops(head_turn, head_pitch, breathe, spine_turn))
    key_all(LEO, frame)


A_LEAN = 4.0


def oa_ops(write=0.0, head_nod=0.0, head_turn=-12.0, lean=0.0):
    """Ojeador A: sentado, libreta sobre el muslo izquierdo, escribe con la derecha."""
    return [
        ('Spine', X, A_LEAN + lean * 0.4), ('Spine1', X, A_LEAN + lean * 0.4), ('Spine2', X, 3 + lean * 0.3),
        ('Neck', X, 6 + head_nod * 0.4), ('Head', X, 15 + head_nod), ('Head', Z, head_turn),
        ('LeftUpLeg', X, -74), ('RightUpLeg', X, -74),
        ('LeftLeg', X, 76), ('RightLeg', X, 76),
        # brazo izquierdo: sujeta la libreta sobre el muslo
        ('LeftArm', Y, 58), ('LeftArm', X, -33),
        ('LeftForeArm', X, -35), ('LeftForeArm', Y, -6),
        ('LeftHand', X, -18),
        # brazo derecho: escribe
        ('RightArm', Y, -52), ('RightArm', X, -38),
        ('RightForeArm', X, -46 + write * 5), ('RightForeArm', Z, 24 + write * 6),
        ('RightHand', X, 14 + write * 8), ('RightHand', Z, 6),
        *finger_ops('Left', 46.0, thumb=34.0),
        *finger_ops('Right', 56.0, thumb=40.0),
    ]


def pose_ojeador_a(frame, write=0.0, head_nod=0.0, head_turn=-12.0, lean=0.0):
    reset_pose(O1)
    apply_ops(O1, oa_ops(write, head_nod, head_turn))
    key_all(O1, frame)


def ob_ops(point=0.0, head_turn=-18.0, head_nod=0.0, lean=0.0):
    """Ojeador B: sentado, mano izquierda en el muslo, brazo derecho senala al campo."""
    return [
        ('Spine', X, 5 + lean), ('Spine1', X, 4 + lean * 0.8), ('Spine2', X, 3),
        ('Neck', X, 2), ('Head', X, -2 + head_nod), ('Head', Z, head_turn),
        ('LeftUpLeg', X, -74), ('RightUpLeg', X, -74),
        ('LeftLeg', X, 76), ('RightLeg', X, 76),
        # brazo izquierdo relajado sobre el muslo
        ('LeftArm', Y, 40), ('LeftArm', X, -18),
        ('LeftForeArm', X, -18 - point * 0), ('LeftForeArm', Z, -8),
        # brazo derecho senalando al frente
        ('RightArm', Y, -55), ('RightArm', X, -56 - point * 5),
        ('RightForeArm', X, 0 + point * 4),
        ('RightHand', X, 4), ('RightHand', Z, 6),
        *finger_ops('Left', 38.0, thumb=30.0),
        *finger_ops('Right', 62.0, thumb=42.0, straight_index=True),
    ]


def pose_ojeador_b(frame, point=0.0, head_turn=-18.0, head_nod=0.0, lean=0.0):
    reset_pose(O2)
    apply_ops(O2, ob_ops(point, head_turn, head_nod, lean))
    key_all(O2, frame)


if os.environ.get("DEBUG_A"):
    reset_pose(LEO)
    apply_ops(LEO, leo_ops())
    bpy.context.view_layer.update()
    for bn in ("LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand", "RightHand"):
        print("DBG LEO", bn, [round(v, 3) for v in bone_world(LEO, bn).to_translation()])
    for nm, arm, ops in (("A", O1, oa_ops()), ("B", O2, ob_ops())):
        reset_pose(arm)
        apply_ops(arm, ops)
        bpy.context.view_layer.update()
        for bn in ("LeftHand", "RightHand", "LeftForeArm", "Head", "LeftFoot", "RightFoot", "LeftShoulder", "RightShoulder", "Hips"):
            m = bone_world(arm, bn)
            print("DBG", nm, bn, [round(v, 3) for v in m.to_translation()])

# ---- animacion
for f in range(1, F_END + 1, 15):
    t = f / FPS
    br = 1.8 * math.sin(t * 2 * math.pi / 3.2)
    if f <= 200:
        pose_leo(f, head_turn=4.0, head_pitch=1.0, breathe=br, spine_turn=0.0)
    else:
        # levanta la barbilla y gira la cara hacia la luz
        k = min(1.0, (f - 200) / 60.0)
        pose_leo(f, head_turn=9.0 - 10.0 * k, head_pitch=-2.0 - 2.5 * k, breathe=br, spine_turn=-6.0 * k)
pose_leo(F_END, head_turn=-1.0, head_pitch=-4.5, breathe=1.8 * math.sin(F_END / FPS * 2 * math.pi / 3.2), spine_turn=-6.0)

# Ojeador A escribe en rachas; B senala y asiente
for f in list(range(101, 201, 6)) + [200]:
    tt = (f - 101) / FPS
    write = math.sin(tt * 2 * math.pi * 2.6) * 0.7 + 0.3 * math.sin(tt * 2 * math.pi * 6.1)
    racha = 1.0 if (tt % 2.4) < 1.7 else 0.25
    pose_ojeador_a(f, write=write * racha, head_nod=2.0 * math.sin(tt * 2 * math.pi / 2.4), head_turn=-12.0,
                   lean=2.0 * math.sin(tt * 2 * math.pi / 2.6))
    point = math.sin(tt * 2 * math.pi / 1.6)
    nod = 3.0 * math.sin(tt * 2 * math.pi * 1.25)
    turn = -20.0 + 9.0 * math.sin(tt * 2 * math.pi / 2.0)
    pose_ojeador_b(f, point=point, head_turn=turn, head_nod=nod, lean=2.5 * math.sin(tt * 2 * math.pi / 2.4))

# ------------------------------------------------------------------ props: libreta, boligrafo, balon
reset_pose(O1)
apply_ops(O1, oa_ops(0.0))
bpy.context.view_layer.update()
lh = bone_world(O1, "LeftHand").to_translation()
rh = bone_world(O1, "RightHand").to_translation()
if os.environ.get("DEBUG_A"):
    print("DBG LH", [round(v, 3) for v in lh], "RH", [round(v, 3) for v in rh])


def parent_to_bone(ob, arm, bone):
    ob.parent = arm
    ob.parent_type = 'BONE'
    ob.parent_bone = bname(bone)


# libreta: caja fina apoyada en la mano izquierda / muslo, inclinada hacia el ojeador
nb_root = bpy.data.objects.new("Libreta_Root", None)
link(nb_root)
tapa = box_mesh("Libreta_Tapa", 0.16, 0.22, 0.016, mat=M_CUADERNO)
hojas = box_mesh("Libreta_Hojas", 0.152, 0.21, 0.012, (0.003, 0.0, 0.004), mat=M_PAPEL)
tapa.parent = nb_root
hojas.parent = nb_root
NB_OFF = Vector((-0.015, 0.015, 0.050))
NB_ROT = Euler((math.radians(24), math.radians(4), math.radians(-10)), 'XYZ').to_matrix().to_4x4()
parent_to_bone(nb_root, O1, "LeftHand")
nb_root.matrix_world = Matrix.Translation(lh + NB_OFF) @ NB_ROT

# boligrafo en la mano derecha
boli = box_mesh("Boligrafo", 0.012, 0.012, 0.15, mat=M_BOLI)
PEN_OFF = Vector((-0.040, -0.075, -0.030))
PEN_ROT = Euler((math.radians(58), math.radians(0), math.radians(-14)), 'XYZ').to_matrix().to_4x4()
parent_to_bone(boli, O1, "RightHand")
boli.matrix_world = Matrix.Translation(rh + PEN_OFF) @ PEN_ROT

# balon junto al pie de Leo
balon = add_sphere("Balon", 0.11, (LEO_POS.x - 0.33, LEO_POS.y - 0.28, 0.11), M_BALON, segs=32, rings=16)

# ------------------------------------------------------------------ camaras
def make_cam(name, lens, keys, target_keys, fstop=None, focus_point=None):
    """keys: [(frame, (x,y,z))], target_keys: [(frame, (x,y,z))]"""
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = 'HORIZONTAL'
    cd.sensor_width = 36.0
    cd.clip_start = 0.05
    cd.clip_end = 1000.0
    cam = bpy.data.objects.new(name, cd)
    link(cam)
    tgt = bpy.data.objects.new(name + "_Target", None)
    link(tgt)
    tgt.empty_display_size = 0.1
    con = cam.constraints.new('TRACK_TO')
    con.target = tgt
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    for (f, loc) in keys:
        cam.location = loc
        cam.keyframe_insert('location', frame=f)
    for (f, loc) in target_keys:
        tgt.location = loc
        tgt.keyframe_insert('location', frame=f)
    if fstop is not None:
        cd.dof.use_dof = True
        cd.dof.aperture_fstop = fstop
        cd.dof.focus_distance = focus_point
    return cam, tgt


# Plano 1 (1-100): gran angular bajo, cerca de Leo; se ve campo, grada, porteria y cielo
CAM1, _ = make_cam("Cam1_General", 20.0,
                   [(1, (-0.62, -1.95, 0.78)), (100, (-0.22, -1.30, 0.86))],
                   [(1, (0.50, 1.30, 1.42)), (100, (0.56, 0.95, 1.38))])
# Plano 2 (101-200): los dos ojeadores en la grada, contraluz del atardecer
CAM2, _ = make_cam("Cam2_Ojeadores", 85.0,
                   [(101, (0.14, 6.72, 1.44)), (200, (-0.03, 7.50, 1.56))],
                   [(101, (0.0, 11.82, 2.20)), (200, (0.0, 11.82, 2.23))])
# Plano 3 (201-300): primer plano de Leo
CAM3, _ = make_cam("Cam3_PrimerPlano", 85.0,
                   [(201, (0.24, -1.12, 1.58)), (300, (0.36, -0.84, 1.615))],
                   [(201, (0.62, 0.32, 1.655)), (300, (0.62, 0.32, 1.675))],
                   fstop=2.2, focus_point=1.28)

for cam, f in ((CAM1, 1), (CAM2, 101), (CAM3, 201)):
    m = scene.timeline_markers.new("Corte_" + cam.name, frame=f)
    m.camera = cam

# ------------------------------------------------------------------ render
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.frame_start = F_START
scene.frame_end = F_END
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    pass
scene.view_settings.exposure = 0.0

ee = scene.eevee
for attr, val in (("taa_render_samples", 32), ("use_raytracing", True), ("use_shadows", True),
                  ("shadow_ray_count", 2), ("shadow_step_count", 6), ("use_volumetric_shadows", False)):
    try:
        setattr(ee, attr, val)
    except Exception as ex:
        print("eevee attr", attr, ex)


def set_samples(n):
    ee.taa_render_samples = n


if MODE == "stills":
    pct = int(ARGS[1]) if len(ARGS) > 1 else 50
    smp = int(ARGS[2]) if len(ARGS) > 2 else 16
    scene.render.resolution_percentage = pct
    set_samples(smp)
    outdir = os.path.join(OUT, "test_A")
    os.makedirs(outdir, exist_ok=True)
    for f in (50, 150, 260):
        scene.frame_set(f)
        cam = CAM1 if f <= 100 else (CAM2 if f <= 200 else CAM3)
        scene.camera = cam
        scene.render.filepath = os.path.join(outdir, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print("STILL", scene.render.filepath)
elif MODE == "anim":
    smp = int(ARGS[1]) if len(ARGS) > 1 else 32
    if len(ARGS) > 3:
        scene.frame_start = int(ARGS[2])
        scene.frame_end = int(ARGS[3])
    set_samples(smp)
    outdir = os.path.join(OUT, "frames_A")
    os.makedirs(outdir, exist_ok=True)
    scene.camera = CAM1
    scene.render.filepath = os.path.join(outdir, "frame_")
    bpy.ops.render.render(animation=True)
    print("ANIM OK")

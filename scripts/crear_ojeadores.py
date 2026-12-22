#!/usr/bin/env python3
"""
Crea dos ojeadores adultos (personajes ficticios de relleno) con MPFB y los guarda como
assets/personajes/ojeador1.blend y assets/personajes/ojeador2.blend (en T-pose, rig Mixamo).
Uso: Blender -b -P scripts/crear_ojeadores.py
"""
import sys
import os
import importlib


def dynamic_import(absolute_package_str, key):
    for amod in sys.modules:
        if amod.endswith(absolute_package_str):
            mpfb_mod = importlib.import_module(amod)
            if not hasattr(mpfb_mod, key):
                raise AttributeError(f"Module {amod} does not have attribute {key}")
            return getattr(mpfb_mod, key)
    raise ValueError(f"No module found with name ending in {absolute_package_str}")


import bpy
HumanService = dynamic_import("mpfb.services.humanservice", "HumanService")
TargetService = dynamic_import("mpfb.services.targetservice", "TargetService")
AssetService = dynamic_import("mpfb.services.assetservice", "AssetService")

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(PROJECT_ROOT, "assets", "personajes")

OJEADORES = [
    {
        "file": "ojeador1.blend",
        "name": "Ojeador_A",
        "macro": dict(gender=0.0, age=0.68, height=0.62, weight=0.58, muscle=0.45, proportions=0.5,
                      race=dict(caucasian=0.85, asian=0.0, african=0.15)),
        "skin": "middleage_caucasian_male/middleage_caucasian_male.mhmat",
        "skin_color": [0.78, 0.62, 0.52, 1.0],
        "hair": "short04/short04.mhclo",
        "hair_color": [0.22, 0.19, 0.17, 1.0],
        "brow_color": [0.25, 0.22, 0.2, 1.0],
        "clothes": ["male_casualsuit05/male_casualsuit05.mhclo", "shoes05/shoes05.mhclo"],
    },
    {
        "file": "ojeador2.blend",
        "name": "Ojeador_B",
        "macro": dict(gender=0.0, age=0.76, height=0.55, weight=0.70, muscle=0.35, proportions=0.45,
                      race=dict(caucasian=0.6, asian=0.0, african=0.4)),
        "skin": "middleage_caucasian_male/middleage_caucasian_male.mhmat",
        "skin_color": [0.62, 0.46, 0.36, 1.0],
        "hair": "short01/short01.mhclo",
        "hair_color": [0.48, 0.48, 0.5, 1.0],
        "brow_color": [0.35, 0.34, 0.34, 1.0],
        "clothes": [
            "male_elegantsuit01/male_elegantsuit01.mhclo",
            "shoes04/shoes04.mhclo",
        ],
    },
]


def adjust_material_color(obj, color_rgba):
    for mat_slot in obj.material_slots:
        mat = mat_slot.material
        if mat and mat.use_nodes:
            nt = mat.node_tree
            for node in list(nt.nodes):
                if node.type == 'BSDF_PRINCIPLED':
                    bc = node.inputs['Base Color']
                    if bc.is_linked:
                        link = bc.links[0]
                        src_socket = link.from_socket
                        nt.links.remove(link)
                        mix = nt.nodes.new('ShaderNodeMixRGB')
                        mix.blend_type = 'MULTIPLY'
                        mix.inputs['Factor'].default_value = 1.0
                        mix.inputs['Color2'].default_value = color_rgba
                        nt.links.new(src_socket, mix.inputs['Color1'])
                        nt.links.new(mix.outputs['Color'], bc)
                    else:
                        bc.default_value = color_rgba


def find_asset(asset_name, subdir, kind):
    path = AssetService.find_asset_absolute_path(asset_name, asset_subdir=subdir)
    if path is None:
        raise RuntimeError(f"No se encontró {kind}: {asset_name}")
    return path


def apply_eye_texture(eyes_obj, mhmat_path):
    tex_path = os.path.join(os.path.dirname(mhmat_path), os.path.basename(mhmat_path)[:-6] + "_eye.png")
    if not os.path.exists(tex_path):
        return
    mat = bpy.data.materials.new("Ojos_Textura")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(tex_path, check_existing=True)
    if bsdf:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.05
    eyes_obj.data.materials.clear()
    eyes_obj.data.materials.append(mat)


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)


def build(cfg):
    clear_scene()
    m = cfg["macro"]
    info = TargetService.get_default_macro_info_dict()
    info["gender"] = m["gender"]
    info["age"] = m["age"]
    info["height"] = m["height"]
    info["weight"] = m["weight"]
    info["muscle"] = m["muscle"]
    info["proportions"] = m["proportions"]
    info["cupsize"] = 0.0
    info["firmness"] = 0.5
    for k, v in m["race"].items():
        info["race"][k] = v

    basemesh = HumanService.create_human(scale=0.1, feet_on_ground=True, macro_detail_dict=info)
    basemesh.name = cfg["name"]
    TargetService.reapply_macro_details(basemesh)
    HumanService.add_builtin_rig(basemesh, "mixamo", import_weights=True)

    skin_path = find_asset(cfg["skin"], "skins", "piel")
    HumanService.set_character_skin(skin_path, basemesh, skin_type="GAMEENGINE", material_instances=False)
    if "skin_color" in cfg:
        adjust_material_color(basemesh, cfg["skin_color"])

    eyes_path = find_asset("high-poly/high-poly.mhclo", "eyes", "ojos")
    eyes = HumanService.add_mhclo_asset(eyes_path, basemesh, asset_type="Eyes", material_type="PROCEDURAL_EYES")
    eye_mat = find_asset("materials/brown.mhmat", "eyes", "material ojos")
    apply_eye_texture(eyes, eye_mat)

    brow = HumanService.add_mhclo_asset(find_asset("eyebrow001/eyebrow001.mhclo", "eyebrows", "cejas"),
                                        basemesh, asset_type="Eyebrows")
    if brow:
        adjust_material_color(brow, cfg["brow_color"])
    HumanService.add_mhclo_asset(find_asset("eyelashes01/eyelashes01.mhclo", "eyelashes", "pestañas"),
                                 basemesh, asset_type="Eyelashes")
    hair = HumanService.add_mhclo_asset(find_asset(cfg["hair"], "hair", "pelo"), basemesh, asset_type="Hair")
    if hair:
        adjust_material_color(hair, cfg["hair_color"])
    HumanService.add_mhclo_asset(find_asset("teeth_base/teeth_base.mhclo", "teeth", "dientes"),
                                 basemesh, asset_type="Teeth")
    HumanService.add_mhclo_asset(find_asset("tongue01/tongue01.mhclo", "tongue", "lengua"),
                                 basemesh, asset_type="Tongue")
    for cloth in cfg["clothes"]:
        HumanService.add_mhclo_asset(find_asset(cloth, "clothes", "ropa"), basemesh,
                                     asset_type="Clothes", material_type="GAMEENGINE")
    HumanService.refit(basemesh)

    out = os.path.join(OUT_DIR, cfg["file"])
    bpy.ops.wm.save_as_mainfile(filepath=out)
    print("GUARDADO", out, [o.name for o in bpy.data.objects])


for c in OJEADORES:
    build(c)
print("OK")

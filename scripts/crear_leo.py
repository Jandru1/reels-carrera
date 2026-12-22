#!/usr/bin/env python3
"""
Script para crear al personaje Leo Marín usando MPFB (MakeHuman Plugin for Blender).
Lee la configuración desde assets/personajes/leo.json y genera assets/personajes/leo.blend
"""

import sys
import json
import os
import importlib

# ------------------------------------------------------------------------------------------
# Quirk para importar MPFB desde la extensión de Blender
# ------------------------------------------------------------------------------------------
def dynamic_import(absolute_package_str, key):
    """Importa módulos de MPFB sorteando la estructura de extensiones de Blender."""
    for amod in sys.modules:
        if amod.endswith(absolute_package_str):
            mpfb_mod = importlib.import_module(amod)
            if not hasattr(mpfb_mod, key):
                raise AttributeError(f"Module {amod} does not have attribute {key}")
            return getattr(mpfb_mod, key)
    raise ValueError(f"No module found with name ending in {absolute_package_str}")


# Equivalent of imports
HumanService = dynamic_import("mpfb.services.humanservice", "HumanService")
TargetService = dynamic_import("mpfb.services.targetservice", "TargetService")
AssetService = dynamic_import("mpfb.services.assetservice", "AssetService")
RigService = dynamic_import("mpfb.services.rigservice", "RigService")
MaterialService = dynamic_import("mpfb.services.materialservice", "MaterialService")
ObjectService = dynamic_import("mpfb.services.objectservice", "ObjectService")
LocationService = dynamic_import("mpfb.services.locationservice", "LocationService")
HumanObjectProperties = dynamic_import("mpfb.entities.objectproperties", "HumanObjectProperties")
GeneralObjectProperties = dynamic_import("mpfb.entities.objectproperties", "GeneralObjectProperties")

import bpy
import math
from mathutils import Vector


def load_config(config_path):
    """Carga la configuración del personaje desde JSON."""
    with open(config_path, 'r', encoding='utf-8') as f:
        return json.load(f)


def find_asset_or_raise(asset_name, asset_subdir, asset_type_name):
    """Busca un asset y lanza excepción si no existe."""
    if '/' in asset_name:
        path = AssetService.find_asset_absolute_path(asset_name, asset_subdir=asset_subdir)
    else:
        path = AssetService.find_asset_absolute_path(asset_name, asset_subdir=asset_subdir)
    if path is None:
        raise RuntimeError(f"No se encontró {asset_type_name}: {asset_name} en {asset_subdir}. "
                           f"Instala el pack 'makehuman_system_assets' y configura el directorio de assets en MPFB.")
    return path


def setup_scene_for_render(config):
    """Configura la escena para renderizado EEVEE."""
    scene = bpy.context.scene

    # Motor de render
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = config['render']['samples']

    # Resolución
    res = config['render']['resolution']
    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.color_depth = '16'

    # Color management (AgX evita que la luz queme las zonas claras)
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        scene.view_settings.view_transform = 'Filmic'
        scene.view_settings.look = 'None'

    # Limpiar objetos por defecto
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()

    # Mundo - fondo transparente
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg_node = world.node_tree.nodes.get("Background")
    if bg_node:
        bg_node.inputs[0].default_value = (0, 0, 0, 0)
        bg_node.inputs[1].default_value = 0


def create_camera_and_lighting(config, target_object):
    """Crea cámaras y luces para los tres ángulos de render, apuntando al personaje."""
    cameras = []
    lights = []

    # Obtener ubicación base del personaje
    char_loc = target_object.location
    target_height = 1.0  # Centro aproximado del personaje

    # Vacío al que apuntan cámaras y luces (altura del torso; el origen del basemesh está en los pies)
    target_pos = config['render']['camera_angles'][0].get('target', [0, 0, target_height])
    aim = bpy.data.objects.new("Aim_Target", None)
    aim.empty_display_size = 0.1
    bpy.context.collection.objects.link(aim)
    aim.location = (char_loc.x + target_pos[0], char_loc.y + target_pos[1], char_loc.z + target_pos[2])

    for cam_config in config['render']['camera_angles']:
        # Cámara
        cam_data = bpy.data.cameras.new(f"Camera_{cam_config['name']}")
        cam_obj = bpy.data.objects.new(f"Camera_{cam_config['name']}", cam_data)
        bpy.context.collection.objects.link(cam_obj)

        cam_obj.location = cam_config['location']
        cam_obj.rotation_euler = cam_config['rotation']
        cam_data.type = 'PERSP'
        cam_data.lens = 50
        cam_data.clip_start = 0.1
        cam_data.clip_end = 100

        # Constraint para que siempre mire al personaje
        track = cam_obj.constraints.new('TRACK_TO')
        track.target = aim
        track.track_axis = 'TRACK_NEGATIVE_Z'
        track.up_axis = 'UP_Y'

        cameras.append(cam_obj)

    # Iluminación three-point
    light_config = config['render']['lighting']

    # Key light
    key_data = bpy.data.lights.new("Key_Light", type='AREA')
    key_obj = bpy.data.objects.new("Key_Light", key_data)
    bpy.context.collection.objects.link(key_obj)
    key_obj.location = light_config['key_light']['location']
    key_data.energy = light_config['key_light']['energy']
    key_data.color = light_config['key_light']['color']
    key_data.size = light_config['key_light'].get('size', 2.0)
    track = key_obj.constraints.new('TRACK_TO')
    track.target = aim
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    lights.append(key_obj)

    # Fill light
    fill_data = bpy.data.lights.new("Fill_Light", type='AREA')
    fill_obj = bpy.data.objects.new("Fill_Light", fill_data)
    bpy.context.collection.objects.link(fill_obj)
    fill_obj.location = light_config['fill_light']['location']
    fill_data.energy = light_config['fill_light']['energy']
    fill_data.color = light_config['fill_light']['color']
    fill_data.size = light_config['fill_light'].get('size', 3.0)
    track = fill_obj.constraints.new('TRACK_TO')
    track.target = aim
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    lights.append(fill_obj)

    # Rim light
    rim_data = bpy.data.lights.new("Rim_Light", type='AREA')
    rim_obj = bpy.data.objects.new("Rim_Light", rim_data)
    bpy.context.collection.objects.link(rim_obj)
    rim_obj.location = light_config['rim_light']['location']
    rim_data.energy = light_config['rim_light']['energy']
    rim_data.color = light_config['rim_light']['color']
    rim_data.size = light_config['rim_light'].get('size', 1.5)
    track = rim_obj.constraints.new('TRACK_TO')
    track.target = aim
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    lights.append(rim_obj)

    # Ambient light (world)
    if 'ambient_light' in light_config:
        world = bpy.context.scene.world
        bg_node = world.node_tree.nodes.get("Background")
        if bg_node:
            bg_node.inputs[0].default_value = (*light_config['ambient_light']['color'], 1.0)
            bg_node.inputs[1].default_value = light_config['ambient_light']['energy']

    return cameras, lights


def render_views(cameras, output_base):
    """Renderiza desde cada cámara."""
    scene = bpy.context.scene

    for i, cam in enumerate(cameras):
        scene.camera = cam
        angle_name = cam.name.replace("Camera_", "")
        output_path = f"{output_base}_{angle_name}.png"
        scene.render.filepath = output_path
        print(f"Renderizando {angle_name} -> {output_path}")
        bpy.ops.render.render(write_still=True)


def adjust_material_color(obj, color_rgba, material_name_hint=None):
    """Tiñe un material. Si la textura está conectada a Base Color, inserta una multiplicación."""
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
                        mix.location = (node.location.x - 200, node.location.y - 300)
                        nt.links.new(src_socket, mix.inputs['Color1'])
                        nt.links.new(mix.outputs['Color'], bc)
                    else:
                        bc.default_value = color_rgba


def apply_eye_material(eyes_obj, iris_color, pupil_size):
    """Configura el material de ojos procedimentales."""
    if not eyes_obj:
        return
    for mat_slot in eyes_obj.material_slots:
        mat = mat_slot.material
        if mat and mat.use_nodes:
            for node in mat.node_tree.nodes:
                if node.type == 'GROUP' and 'Iris' in node.node_tree.name:
                    # Buscar inputs de color de iris
                    for inp in node.inputs:
                        if 'iris' in inp.name.lower() and 'color' in inp.name.lower():
                            inp.default_value = iris_color
                        elif 'pupil' in inp.name.lower() and 'size' in inp.name.lower():
                            inp.default_value = pupil_size


def apply_eye_texture(eyes_obj, mhmat_path):
    """Sustituye el material procedural de los ojos (roto en Blender 5.3) por la textura del mhmat."""
    if not eyes_obj:
        return
    tex_path = os.path.join(os.path.dirname(mhmat_path), os.path.basename(mhmat_path)[:-6] + "_eye.png")
    if not os.path.exists(tex_path):
        print("ADVERTENCIA: no existe textura de ojos", tex_path)
        return
    mat = bpy.data.materials.new("Leo_Eyes")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(tex_path, check_existing=True)
    if bsdf:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.05
        for k in ('Coat Weight', 'Clearcoat'):
            if k in bsdf.inputs:
                bsdf.inputs[k].default_value = 0.6
    eyes_obj.data.materials.clear()
    eyes_obj.data.materials.append(mat)


def main():
    # Rutas
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    config_path = os.path.join(project_root, "assets", "personajes", "leo.json")
    output_blend = os.path.join(project_root, "assets", "personajes", "leo.blend")
    output_renders = os.path.join(project_root, "out", "leo")

    print(f"Cargando configuración desde: {config_path}")
    config = load_config(config_path)

    print("Configurando escena...")
    setup_scene_for_render(config)

    print("Creando basemesh...")
    macro = config['macro']
    macro_info = TargetService.get_default_macro_info_dict()
    macro_info["gender"] = macro["gender"]
    macro_info["age"] = macro["age"]
    macro_info["height"] = macro["height"]
    macro_info["weight"] = macro["weight"]
    macro_info["muscle"] = macro["muscle"]
    macro_info["proportions"] = macro["proportions"]
    macro_info["cupsize"] = macro["cupsize"]
    macro_info["firmness"] = macro["firmness"]
    macro_info["race"]["caucasian"] = macro["race"]["caucasian"]
    macro_info["race"]["asian"] = macro["race"]["asian"]
    macro_info["race"]["african"] = macro["race"]["african"]

    basemesh = HumanService.create_human(
        scale=0.1,
        feet_on_ground=True,
        macro_detail_dict=macro_info
    )
    basemesh.name = "Leo_Marin"
    print(f"Basemesh creado: {basemesh.name}")

    TargetService.reapply_macro_details(basemesh)

    print("Añadiendo rig Mixamo...")
    rig = HumanService.add_builtin_rig(basemesh, config['rig']['type'], import_weights=config['rig']['import_weights'])
    if rig is None:
        print("ADVERTENCIA: No se pudo crear el rig Mixamo, intentando rig por defecto...")
        rig = HumanService.add_builtin_rig(basemesh, "default_no_toes")
    else:
        print(f"Rig creado: {rig.name}")

    print("Configurando piel...")
    skin_config = config['skin']
    skin_path = find_asset_or_raise(skin_config['material_file'], "skins", "material de piel")
    HumanService.set_character_skin(
        skin_path, basemesh,
        skin_type=skin_config['skin_type'],
        material_instances=skin_config['material_instances']
    )
    if 'color' in skin_config:
        adjust_material_color(basemesh, skin_config['color'])

    print("Añadiendo ojos...")
    eyes_config = config['eyes']
    eyes_path = find_asset_or_raise(eyes_config['asset'], "eyes", "ojos")
    eyes_obj = HumanService.add_mhclo_asset(
        eyes_path, basemesh,
        asset_type="Eyes",
        material_type=eyes_config['material_type']
    )
    if 'texture_material' in eyes_config:
        eye_mat_path = find_asset_or_raise(eyes_config['texture_material'], "eyes", "material de ojos")
        apply_eye_texture(eyes_obj, eye_mat_path)
    else:
        apply_eye_material(eyes_obj, eyes_config.get('iris_color', [0.35, 0.22, 0.15, 1.0]),
                           eyes_config.get('pupil_size', 0.45))

    print("Añadiendo cejas...")
    brow_config = config['eyebrows']
    brow_path = find_asset_or_raise(brow_config['asset'], "eyebrows", "cejas")
    brow_obj = HumanService.add_mhclo_asset(brow_path, basemesh, asset_type="Eyebrows")
    if 'color' in brow_config and brow_obj:
        adjust_material_color(brow_obj, brow_config['color'])

    print("Añadiendo pestañas...")
    lash_config = config['eyelashes']
    lash_path = find_asset_or_raise(lash_config['asset'], "eyelashes", "pestañas")
    HumanService.add_mhclo_asset(lash_path, basemesh, asset_type="Eyelashes")

    print("Añadiendo cabello...")
    hair_config = config['hair']
    hair_path = find_asset_or_raise(hair_config['asset'], "hair", "cabello")
    hair_obj = HumanService.add_mhclo_asset(hair_path, basemesh, asset_type="Hair")
    if 'color' in hair_config and hair_obj:
        adjust_material_color(hair_obj, hair_config['color'])

    print("Añadiendo dientes...")
    teeth_config = config['teeth']
    teeth_path = find_asset_or_raise(teeth_config['asset'], "teeth", "dientes")
    HumanService.add_mhclo_asset(teeth_path, basemesh, asset_type="Teeth")

    print("Añadiendo lengua...")
    tongue_config = config['tongue']
    tongue_path = find_asset_or_raise(tongue_config['asset'], "tongue", "lengua")
    HumanService.add_mhclo_asset(tongue_path, basemesh, asset_type="Tongue")

    print("Añadiendo ropa...")
    equipped_clothes = []
    for cloth in config['clothes']:
        cloth_path = find_asset_or_raise(cloth['asset'], "clothes", f"ropa ({cloth['slot']})")
        cloth_obj = HumanService.add_mhclo_asset(
            cloth_path, basemesh,
            asset_type="Clothes",
            material_type="GAMEENGINE"
        )
        equipped_clothes.append((cloth_obj, cloth))

    for cloth_obj, cloth_config in equipped_clothes:
        if cloth_obj and 'color' in cloth_config:
            adjust_material_color(cloth_obj, cloth_config['color'])

    print("Refit completo...")
    HumanService.refit(basemesh)

    print("Configurando cámaras y luces...")
    cameras, lights = create_camera_and_lighting(config, basemesh)

    print(f"Guardando .blend en: {output_blend}")
    bpy.ops.wm.save_as_mainfile(filepath=output_blend)

    print("Renderizando vistas...")
    render_views(cameras, output_renders)

    print("¡Completado!")
    print(f"Archivo .blend: {output_blend}")
    print(f"Renders: {output_renders}_frente.png, {output_renders}_perfil.png, {output_renders}_tres_cuartos.png")


if __name__ == "__main__":
    main()
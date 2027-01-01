# PRUEBA (sin aprobar): un plano realista en Blender con MPFB.
# Uso: Blender --background --python scripts/prueba_realista.py -- carpeta borrador|final
# Tres planos: cara, chute a cámara lenta (de frente) y gol (por detrás). 150 fotogramas a 30 fps.
import bpy, sys, math, random, importlib, glob
from mathutils import Vector, Matrix, Quaternion
OUT = sys.argv[sys.argv.index("--")+1]; BORRADOR = sys.argv[sys.argv.index("--")+2]=="borrador"
N = 150
def mod(n, k):
    for m in list(sys.modules):
        if m.endswith("mpfb.services."+n): return getattr(importlib.import_module(m), k)
    raise RuntimeError("falta "+n)
Human = mod("humanservice","HumanService"); Assets = mod("assetservice","AssetService")
bpy.ops.wm.read_homefile(use_empty=True)
sc = bpy.context.scene; random.seed(4)

def asset(name, sub):
    p = Assets.find_asset_absolute_path(name, asset_subdir=sub)
    if not p: raise RuntimeError("no asset "+name)
    return p
macro = {"gender":1.0,"age":0.36,"muscle":0.62,"weight":0.42,"height":0.52,"proportions":0.75,"cupsize":0.5,"firmness":0.5,
         "race":{"caucasian":1.0,"asian":0.0,"african":0.0}}
base = Human.create_human(macro_detail_dict=macro)
rig = Human.add_builtin_rig(base, "mixamo")
Human.set_character_skin(asset("young_caucasian_male/young_caucasian_male.mhmat","skins"), base, skin_type="ENHANCED_SSS")
def add(name, sub, tipo):
    return Human.add_mhclo_asset(asset(name, sub), base, asset_type=tipo, material_type="MAKESKIN")
eyes = add("high-poly/high-poly.mhclo","eyes","Eyes")
add("eyebrow001/eyebrow001.mhclo","eyebrows","Eyebrows"); add("eyelashes01/eyelashes01.mhclo","eyelashes","Eyelashes")
hair = add("short02/short02.mhclo","hair","Hair")
shirt = add("toigo_basic_tucked_t-shirt/toigo_basic_tucked_t-shirt.mhclo","clothes","Clothes")
shoes = add("shoes05/shoes05.mhclo","clothes","Clothes")

def pbr(name, color, rough=0.8, escala=400, relieve=0.15, var=0.08):
    m = bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes["Principled BSDF"]
    tc=nt.nodes.new("ShaderNodeTexCoord"); n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=escala; n.inputs["Detail"].default_value=8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    r=nt.nodes.new("ShaderNodeValToRGB"); e=r.color_ramp.elements
    e[0].position=0.3; e[0].color=tuple(c*(1-var) for c in color)+(1,); e[1].position=0.7; e[1].color=tuple(min(1,c*(1+var)) for c in color)+(1,)
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    bu=nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value=relieve; bu.inputs["Distance"].default_value=0.02
    nt.links.new(n.outputs["Fac"], bu.inputs["Height"]); nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value=rough
    return m
def pinta(o, m): o.data.materials.clear(); o.data.materials.append(m)
pinta(shirt, pbr("camiseta",(0.80,0.78,0.74),0.85,300,0.25,0.04))
import bmesh, os, gzip
Target = mod("targetservice","TargetService")
H = max((base.matrix_world@v.co).z for v in base.data.vertices)

# ---- prendas con borde limpio: se corta la piel del cuerpo a una altura exacta ----
def prenda(nombre, z0, z1, ancho, grosor, mat):
    o=base.copy(); o.data=base.data.copy(); o.name=nombre; sc.collection.objects.link(o)
    mezcla=base.shape_key_add(name="_m", from_mix=True); co=[k.co.copy() for k in mezcla.data]; base.shape_key_remove(mezcla)
    o.shape_key_clear()
    gi=o.vertex_groups["body"].index; inv=base.matrix_world.inverted()
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    for i,v in enumerate(bm.verts): v.co=co[i]
    dl=bm.verts.layers.deform.active
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if gi not in v[dl] or abs((base.matrix_world@v.co).x)>ancho*H], context="VERTS")
    for z in (z0,z1):
        pc=inv@Vector((0,0,z*H)); no=(inv.to_3x3()@Vector((0,0,1))).normalized()
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces), plane_co=pc, plane_no=no)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not (z0*H-0.002 < (base.matrix_world@v.co).z < z1*H+0.002)], context="VERTS")
    bm.normal_update()
    for v in bm.verts: v.co += v.normal*(grosor/base.scale.x)
    bm.to_mesh(o.data); bm.free()
    for md in list(o.modifiers):
        if md.type=="MASK": o.modifiers.remove(md)
    o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons: p.material_index=0
    return o
pant=add("cortu_cargo_pants/cortu_cargo_pants.mhclo","clothes","Clothes")
bm=bmesh.new(); bm.from_mesh(pant.data)
inv=pant.matrix_world.inverted()
bmesh.ops.bisect_plane(bm, geom=list(bm.verts)+list(bm.edges)+list(bm.faces), plane_co=inv@Vector((0,0,0.315*H)),
                       plane_no=(inv.to_3x3()@Vector((0,0,1))).normalized(), clear_inner=True)
bm.to_mesh(pant.data); bm.free()
pant.data.materials.clear(); pant.data.materials.append(pbr("pantalon",(0.008,0.035,0.22),0.75,300,0.25))
for p in pant.data.polygons: p.material_index=0
print("PANTALON", len(pant.data.polygons), [m.type for m in pant.modifiers])
for md in list(pant.modifiers):
    if md.type!="ARMATURE": pant.modifiers.remove(md)
d=pant.modifiers.new("holgura","DISPLACE"); d.strength=0.012/pant.scale.x; d.mid_level=0.0
su=pant.modifiers.new("suave","SUBSURF"); su.levels=1; su.render_levels=1
prenda("medias", 0.058, 0.265, 0.2, 0.009, pbr("media",(0.75,0.73,0.7),0.9,250,0.4,0.05))
# pelo rubio y ojos azules: se tiñe la textura original
def tine(o, color, fac):
    for m in o.data.materials:
        nt=m.node_tree
        for b in [n for n in nt.nodes if n.type=="BSDF_PRINCIPLED"]:
            inp=b.inputs["Base Color"]
            if not inp.is_linked: inp.default_value=color+(1,); continue
            src=inp.links[0].from_socket; hs=nt.nodes.new("ShaderNodeRGBToBW"); nt.links.new(src,hs.inputs[0])
            mu=nt.nodes.new("ShaderNodeVectorMath"); mu.operation="SCALE"; mu.inputs[0].default_value=color; 
            ga=nt.nodes.new("ShaderNodeMath"); ga.operation="MULTIPLY"; ga.inputs[1].default_value=fac
            nt.links.new(hs.outputs[0],ga.inputs[0]); nt.links.new(ga.outputs[0],mu.inputs["Scale"])
            nt.links.new(mu.outputs[0],inp)
tine(hair,(0.75,0.50,0.17),6.0)

pinta(shoes, pbr("bota",(0.012,0.012,0.015),0.35,200,0.15))

# ---- gestos de la cara (ojos, cejas, boca) ----
raiz=os.path.dirname(os.path.dirname(Human.__init__.__code__.co_filename)) if False else None
unidades=glob.glob(os.path.expanduser("~/Library/Application Support/Blender/*/extensions/blender_org/mpfb/data/targets/expression/units/caucasian"))[0]
GESTOS={"ojos":["eye-left-closure","eye-right-closure"],"cejas":["eyebrows-left-down","eyebrows-right-down"],
        "boca":["mouth-compression"],"media_sonrisa":["mouth-corner-puller"],"esfuerzo":["mouth-open"]}
claves={}
for g,nombres in GESTOS.items():
    for n in nombres:
        claves.setdefault(g,[]).append(Target.load_target(base, f"{unidades}/{n}.target.gz", weight=0.0, name=n))
# pestañas y cejas copian el movimiento del punto de piel más cercano
from mathutils.kdtree import KDTree
basis=base.data.shape_keys.key_blocks[0]
mix=base.shape_key_add(name="_m", from_mix=True); pos0=[k.co.copy() for k in mix.data]; base.shape_key_remove(mix)
kd=KDTree(len(pos0))
for i,c in enumerate(pos0): kd.insert(base.matrix_world@c, i)
kd.balance()
seguidores=[o for o in bpy.data.objects if o.type=="MESH" and ("eyelash" in o.name.lower() or "eyebrow" in o.name.lower())]
copias={}
for o in seguidores:
    if not o.data.shape_keys: o.shape_key_add(name="Basis", from_mix=False)
    cerca=[kd.find(o.matrix_world@v.co)[1] for v in o.data.vertices]
    for g,ks in claves.items():
        for key in ks:
            k=o.shape_key_add(name=key.name, from_mix=False); k.value=0
            for i,v in enumerate(o.data.vertices):
                k.data[i].co = v.co + (key.data[cerca[i]].co - basis.data[cerca[i]].co)*(base.scale.x/o.scale.x)
            copias.setdefault(g,[]).append(k)
print("SEGUIDORES", [o.name for o in seguidores])
def gesto(g, v):
    for k in claves[g]+copias.get(g,[]): k.value=v

# ---- movimientos de Mixamo: se calculan antes y se graban en el muñeco ----
ANIM="/Users/jandru/GitHub/reels-carrera/assets/mixamo/animaciones/"
def cargar(nombre, giro):
    global src, fuente, S, T, f0, f1
    antes=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=ANIM+nombre+".fbx")
    nuevos=[o for o in bpy.data.objects if o not in antes]; src=[o for o in nuevos if o.type=="ARMATURE"][0]
    for o in nuevos: o.hide_render=True
    f0,f1=src.animation_data.action.frame_range
    src.matrix_world=Matrix.Rotation(giro,4,"Z")@src.matrix_world
    bpy.context.view_layer.update()
    S=src.matrix_world.copy(); T=rig.matrix_world.copy()
    fuente={nom(b.name):b for b in src.pose.bones}
    return nuevos
def nom(n): return n.split(":")[-1]
def orden(bs):
    for b in bs:
        yield b
        yield from orden(b.children)
fps_src=sc.render.fps
CADENA=("Shoulder","Arm","ForeArm","Hand","UpLeg","Leg","Foot")
def correccion(pb, s):
    n=nom(pb.name); lado="Left" if n.startswith("Left") else "Right" if n.startswith("Right") else None
    if not lado: return Quaternion()
    parte=n[len(lado):]
    if parte.startswith("Hand") and parte!="Hand":  # dedos: como la mano
        pm=rig.pose.bones[[b.name for b in rig.pose.bones if nom(b.name)==lado+"Hand"][0]]
        return correccion(pm, fuente[lado+"Hand"])
    if parte not in CADENA: return Quaternion()
    hijo={"Shoulder":"Arm","Arm":"ForeArm","ForeArm":"Hand","Hand":"HandMiddle1","UpLeg":"Leg","Leg":"Foot","Foot":"ToeBase"}[parte]
    ht=[b for b in rig.pose.bones if nom(b.name)==lado+hijo]; hs=fuente.get(lado+hijo)
    if not ht or not hs: return Quaternion()
    dt=(T@ht[0].bone.head_local)-(T@pb.bone.head_local)
    ds=(S@hs.bone.head_local)-(S@s.bone.head_local)
    return dt.rotation_difference(ds)
def posar(t):
    f=min(f1, max(f0, f0+t*fps_src)); sc.frame_set(int(f), subframe=f-int(f))
    bpy.context.view_layer.update()
    for pb in orden([b for b in rig.pose.bones if not b.parent]):
        s=fuente.get(nom(pb.name))
        if not s: continue
        delta=(S@s.matrix).to_quaternion() @ (S@s.bone.matrix_local).to_quaternion().inverted()
        q=delta @ correccion(pb, s) @ (T@pb.bone.matrix_local).to_quaternion()
        bpy.context.view_layer.update()
        cab=T@pb.head
        if nom(pb.name)=="Hips":
            escala=(T@pb.bone.head_local).z/max(1e-4,(S@s.bone.head_local).z)
            d=(S@s.head)-(S@s.bone.head_local); cab=(T@pb.bone.head_local)+d*escala
        pb.matrix=T.inverted()@Matrix.LocRotScale(cab,q,T.to_scale())
        bpy.context.view_layer.update()

def hueso(n): return [b for b in rig.pose.bones if b.name.endswith(n)][0]
def punta(): return rig.matrix_world@hueso("RightToeBase").head
def foto(): return {b.name:b.matrix_basis.copy() for b in rig.pose.bones}
def limpiar():
    for b in rig.pose.bones: b.matrix_basis.identity()
    bpy.context.view_layer.update()

# chute: buscar el golpe y girar para que vaya hacia la portería (+y)
objs=cargar("chutar_derecha", 0.0)
dur=(f1-f0)/fps_src; tray=[]
for k in range(int(dur*30)+1):
    posar(k/30); tray.append(punta().copy())
KC=max([k for k in range(1,len(tray)) if tray[k].z<0.35], key=lambda k:(tray[k]-tray[k-1]).length)
TC=KC/30; D=tray[KC]-tray[KC-1]
giro=math.pi/2-math.atan2(D.y,D.x)
for o in objs: bpy.data.objects.remove(o)
limpiar(); rig.matrix_world=Matrix.Rotation(giro,4,"Z")@rig.matrix_world; bpy.context.view_layer.update()
objs=cargar("chutar_derecha", giro)
DIR=Vector((0,1,0))

def rampa(s, puntos):
    if s<=puntos[0][0]: return puntos[0][1]
    for (a,va),(b,vb) in zip(puntos,puntos[1:]):
        if s<=b: return va+(vb-va)*(s-a)/(b-a)
    return puntos[-1][1]
# fotogramas: 0-44 cara | 45-104 chute lento | 105-149 gol
def t_anim(k):
    if k<105: return rampa(k, [(45,max(0,TC-0.5)),(62,TC-0.1),(86,TC+0.14),(104,min(dur,TC+0.5))])
    return rampa(k, [(105,TC+0.25),(125,dur),(149,dur)])
def t_balon(k):  # segundos desde el golpe
    if k<105: return t_anim(k)-TC
    return rampa(k, [(105,0.22),(149,1.55)])
posar(TC); P=punta().copy(); B0=Vector((P.x,P.y+0.1,0.11))
poses={}
for k in range(45,150):
    posar(t_anim(k)); poses[k]=foto()
for o in objs: bpy.data.objects.remove(o)
limpiar()
objs=cargar("celebrar_1", giro)
cad=hueso("Hips").name; fin=poses[124][cad].to_translation()
posar(0.0); ini=foto()[cad].to_translation()
for k in range(118,150):
    posar((k-118)/30); nueva=foto(); w=min(1,(k-118)/9); w=w*w*(3-2*w)
    for n in nueva:
        a=poses[min(k,124)][n]; b=nueva[n].copy()
        if n==cad: b.translation=fin+(b.translation-ini)
        poses[k][n]=Matrix.LocRotScale(a.to_translation().lerp(b.to_translation(),w), a.to_quaternion().slerp(b.to_quaternion(),w), a.to_scale())
for o in objs: bpy.data.objects.remove(o)
limpiar()
objs=cargar("quieto_ofensivo", giro)
for k in range(0,45):
    posar(0.2+k/30); poses[k]=foto()
for o in objs: bpy.data.objects.remove(o)
for k in range(-24,0): poses[k]=poses[0]
for b in rig.pose.bones: b.rotation_mode="QUATERNION"
for k in range(-24,150):
    for b in rig.pose.bones:
        b.matrix_basis=poses[k][b.name]
        for c in ("location","rotation_quaternion","scale"): b.keyframe_insert(c, frame=k)

# ---- la camiseta se mueve como tela (sujeta en hombros y dentro del pantalón) ----
sc.frame_start=-24; sc.frame_end=149
# camiseta por fuera: el bajo cae sobre el pantalón
MW=shirt.matrix_world; MI=MW.inverted()
bajo=min((MW@v.co).z for v in shirt.data.vertices)
for v in shirt.data.vertices:
    c=MW@v.co
    if c.z<0.66*H and abs(c.x)<0.13*H:
        u=(0.66*H-c.z)/(0.66*H-bajo)
        c.z-=u*max(0, bajo-0.535*H)
        r=Vector((c.x,c.y-0.01,0)).normalized(); c+=r*0.028*min(1,u*1.6)
        v.co=MI@c
print("BAJO", bajo/H)
pin=shirt.vertex_groups.new(name="sujeta")
for v in shirt.data.vertices:
    z=(shirt.matrix_world@v.co).z/H
    w=rampa(z,[(0.535,0.7),(0.60,0.9),(0.65,0.35),(0.70,0.25),(0.77,1.0)])
    ax=abs((shirt.matrix_world@v.co).x)/H
    w=max(w, rampa(ax,[(0.09,0.0),(0.13,1.0)]))  # las mangas van sujetas al brazo
    pin.add([v.index], w, "REPLACE")
for md in list(shirt.modifiers):
    if md.type not in ("ARMATURE",): shirt.modifiers.remove(md)
d=shirt.modifiers.new("holgura","DISPLACE"); d.strength=0.008/shirt.scale.x; d.mid_level=0.0
tela=shirt.modifiers.new("tela","CLOTH"); s=tela.settings
s.quality=10; s.mass=0.25; s.tension_stiffness=12; s.compression_stiffness=8; s.bending_stiffness=1.6; s.air_damping=1.5
s.vertex_group_mass="sujeta"; s.pin_stiffness=1.0
tela.collision_settings.distance_min=0.003; tela.collision_settings.collision_quality=4
su=shirt.modifiers.new("suave","SUBSURF"); su.levels=2; su.render_levels=2
base.modifiers.new("choque","COLLISION"); base.collision.thickness_outer=0.004
tela.point_cache.frame_start=-24; tela.point_cache.frame_end=149
with bpy.context.temp_override(point_cache=tela.point_cache):
    bpy.ops.ptcache.bake(bake=True)
if not tela.point_cache.is_baked: raise RuntimeError("la tela no se ha grabado")
print("TELA lista", flush=True)
# ---- campo de tierra ----
def obj(mesh_op, mat, **kw):
    mesh_op(**kw); o=bpy.context.object; pinta(o,mat); return o
obj(bpy.ops.mesh.primitive_plane_add, pbr("tierra",(0.22,0.11,0.045),0.95,1.6,0.9,0.35), size=200)
cal=pbr("cal",(0.65,0.6,0.52),0.95,30,0.4,0.3)
for x,y,w,h in [(0,3,30,0.09),(0,9,30,0.09),(-7,6,0.09,6),(7,6,0.09,6)]:
    o=obj(bpy.ops.mesh.primitive_plane_add,cal,size=1,location=(x,y,0.004)); o.scale=(w,h,1)
for i in range(2600):   # piedrecitas
    x,y=random.uniform(-6,6),random.uniform(-3,8)
    o=obj(bpy.ops.mesh.primitive_ico_sphere_add,pbr("p",(0.2,0.12,0.07)) if i==0 else bpy.data.materials["p"],radius=random.uniform(0.003,0.009),subdivisions=1,location=(x,y,0.005)) if i<1 else None
    if i==0: piedra=o; continue
    c=piedra.copy(); c.location=(x,y,0.005); c.scale=[random.uniform(0.3,1.4)]*3; sc.collection.objects.link(c)
blanco=pbr("poste",(0.75,0.74,0.7),0.4,60,0.1)
def cil(a,b,r,mat):
    a=Vector(a); b=Vector(b); d=b-a
    o=obj(bpy.ops.mesh.primitive_cylinder_add,mat,radius=r,depth=d.length,location=(a+b)/2)
    o.rotation_euler=d.to_track_quat("Z","Y").to_euler(); return o
GY=12.0
for x in (-3.66,3.66):
    cil((x,GY,0),(x,GY,2.44),0.07,blanco); cil((x,GY,2.44),(x,GY+0.8,2.44),0.035,blanco); cil((x,GY+0.8,2.44),(x,GY+1.5,0),0.035,blanco)
cil((-3.7,GY,2.44),(3.7,GY,2.44),0.07,blanco)
# red: una malla que se puede abombar
hilo=pbr("hilo",(0.6,0.6,0.57),0.8,50,0.0)
NX,NZ=60,20
def red_pos(u,v): return (-3.66+7.32*u, GY+1.5-0.7*v, 2.44*v)
me=bpy.data.meshes.new("red")
me.from_pydata([red_pos(i/NX,j/NZ) for j in range(NZ+1) for i in range(NX+1)], [],
               [(j*(NX+1)+i, j*(NX+1)+i+1, (j+1)*(NX+1)+i+1, (j+1)*(NX+1)+i) for j in range(NZ) for i in range(NX)])
red=bpy.data.objects.new("red",me); sc.collection.objects.link(red); me.materials.append(hilo)
wf=red.modifiers.new("w","WIREFRAME"); wf.thickness=0.009; wf.use_even_offset=False
for lado in (-3.66,3.66):
    for j in range(1,12):
        z=2.44*j/12; cil((lado,GY,z),(lado,GY+1.5-0.7*j/12,z),0.004,hilo)
    for i in range(1,11): cil((lado,GY+i*0.11,0),(lado,GY+i*0.08,2.44),0.004,hilo)
antes_pueblo=set(bpy.data.objects)
# pueblo: árboles con hojas irregulares, casas con puertas y ventanas, valla, montes
hoja=pbr("hoja",(0.03,0.09,0.02),0.9,9,1.0,0.8); tronco=pbr("tronco",(0.07,0.035,0.015),0.9,20,0.8)
muros=[pbr(f"muro{i}",c,0.9,3,0.5,0.2) for i,c in enumerate([(0.45,0.24,0.12),(0.55,0.47,0.35),(0.5,0.18,0.1)])]
teja=pbr("teja",(0.25,0.06,0.03),0.8,8,0.6,0.3); hueco=pbr("hueco",(0.02,0.015,0.015),0.3,10,0.0)
marco=pbr("marco",(0.6,0.55,0.45),0.8,20,0.2)
ruido=bpy.data.textures.new("r","CLOUDS"); ruido.noise_scale=0.28
def copa(loc,r):
    o=obj(bpy.ops.mesh.primitive_ico_sphere_add,hoja,subdivisions=6,radius=r,location=loc)
    m=o.modifiers.new("d","DISPLACE"); m.texture=ruido; m.strength=r*0.6; m.mid_level=0.5
for i in range(18):
    x,y=random.uniform(-30,30),random.uniform(25,33)
    cil((x,y,0),(x,y,2),0.18,tronco)
    for k in range(5): copa((x+random.uniform(-0.9,0.9),y+random.uniform(-0.4,0.4),2.3+random.uniform(0,1.4)),random.uniform(0.6,1.1))
def caja(x,y,z,sx,sy,sz,mat):
    o=obj(bpy.ops.mesh.primitive_cube_add,mat,size=1,location=(x,y,z)); o.scale=(sx,sy,sz); return o
for i in range(12):
    x=-33+i*6+random.uniform(-0.8,0.8); a=random.uniform(2.8,5.0); y=39+random.uniform(-1,1); yf=y-2.02
    caja(x,y,a/2,5,4,a,muros[i%3])
    o=obj(bpy.ops.mesh.primitive_cone_add,teja,vertices=4,radius1=3.75,depth=1.5,location=(x,y,a+0.75)); o.rotation_euler=(0,0,math.pi/4)
    caja(x+random.uniform(-1.2,1.2),yf,0.9,0.9,0.05,1.8,hueco)
    for dx in (-1.5,1.5):
        caja(x+dx,yf,a-1.1,0.95,0.04,1.15,marco); caja(x+dx,yf-0.03,a-1.1,0.75,0.04,0.95,hueco)
for i in range(-40,41): cil((i*0.7,21,0),(i*0.7,21,1.0),0.04,tronco)
for z in (0.55,0.9): cil((-28,21,z),(28,21,z),0.03,tronco)
monte=pbr("monte",(0.12,0.07,0.08),1.0,0.2,0.3)
for x,r in [(-60,30),(-10,40),(45,34),(90,28)]:
    o=obj(bpy.ops.mesh.primitive_uv_sphere_add,monte,radius=r,location=(x,130,-r*0.45)); o.scale=(1.6,0.5,0.8)
pueblo=[o for o in bpy.data.objects if o not in antes_pueblo]
for ang in (90,180,270):
    R=Matrix.Rotation(math.radians(ang),4,"Z")
    for o in pueblo:
        c=o.copy(); sc.collection.objects.link(c); c.matrix_world=R@Matrix.LocRotScale(o.location,o.rotation_euler,o.scale)
cuero=pbr("cuero",(0.7,0.68,0.64),0.45,60,0.2)
nt=cuero.node_tree; b=nt.nodes["Principled BSDF"]
tc=nt.nodes.new("ShaderNodeTexCoord"); vo=nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value=11
nt.links.new(tc.outputs["Object"],vo.inputs["Vector"])
rr=nt.nodes.new("ShaderNodeValToRGB"); rr.color_ramp.interpolation="CONSTANT"; e=rr.color_ramp.elements
e[0].color=(0.02,0.02,0.025,1); e[1].position=0.34; e[1].color=(0.72,0.7,0.66,1)
nt.links.new(vo.outputs["Distance"],rr.inputs["Fac"]); nt.links.new(rr.outputs["Color"],b.inputs["Base Color"])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11,segments=48,ring_count=24); bola=bpy.context.object; pinta(bola,cuero); bpy.ops.object.shade_smooth()
def balon_en(dt):
    if dt<=0: return B0.copy(), (0,0,0)
    v=13.0; obj_y=GY+0.95; T_red=(obj_y-B0.y)/v
    meta=Vector((-1.6, obj_y, 1.15))
    if dt<T_red:
        u=dt/T_red; p=B0.lerp(meta,u); p.z=B0.z+(meta.z-B0.z)*u+1.0*4*u*(1-u)
        return p, (dt*18, dt*7, 0)
    e=dt-T_red
    return Vector((meta.x, obj_y-0.35*min(1,e*4), max(0.11, meta.z-4.9*e*e))), (T_red*18+e*5, T_red*7, 0)
T_RED=(GY+0.95-B0.y)/13.0
rest=[v.co.copy() for v in red.data.vertices]
def mover_red(dt):
    e=dt-T_RED
    amp=0.55*math.exp(-e/0.22)*math.cos(e*13) if e>0 else 0.0
    for i,v in enumerate(red.data.vertices):
        r=rest[i]; g=math.exp(-((r.x+1.6)**2+(r.z-1.15)**2)/0.6)
        v.co=(r.x, r.y+amp*g, r.z)
    red.data.update()
# ---- polvo: pequeño, bajo y detrás del pie ----
bpy.ops.mesh.primitive_cube_add(size=2, location=(B0.x,B0.y-0.35,0.1)); polvo=bpy.context.object
m=bpy.data.materials.new("humo"); m.use_nodes=True; nt=m.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"])
vol=nt.nodes.new("ShaderNodeVolumePrincipled"); vol.inputs["Color"].default_value=(0.85,0.62,0.38,1)
tc=nt.nodes.new("ShaderNodeTexCoord"); n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=4.5; n.inputs["Detail"].default_value=10
nt.links.new(tc.outputs["Object"],n.inputs["Vector"])
le=nt.nodes.new("ShaderNodeVectorMath"); le.operation="LENGTH"; nt.links.new(tc.outputs["Object"],le.inputs[0])
ca=nt.nodes.new("ShaderNodeMapRange"); ca.inputs["From Min"].default_value=1.0; ca.inputs["From Max"].default_value=0.3
nt.links.new(le.outputs["Value"],ca.inputs["Value"])
rg=nt.nodes.new("ShaderNodeMapRange"); rg.inputs["From Min"].default_value=0.48; rg.inputs["From Max"].default_value=0.72
nt.links.new(n.outputs["Fac"],rg.inputs["Value"])
mu=nt.nodes.new("ShaderNodeMath"); mu.operation="MULTIPLY"; nt.links.new(rg.outputs[0],mu.inputs[0]); nt.links.new(ca.outputs[0],mu.inputs[1])
nt.links.new(mu.outputs[0],vol.inputs["Density"]); nt.links.new(vol.outputs[0],nt.nodes["Material Output"].inputs["Volume"])
pinta(polvo,m)
def mover_polvo(dt):
    polvo.hide_render = dt<=0
    if dt<=0: return
    a=1-math.exp(-dt/0.3)
    polvo.scale=(0.18+0.45*a, 0.18+0.5*a, 0.08+0.16*a)
    polvo.location=(B0.x, B0.y-0.15-0.22*a, 0.04+0.07*a)
    rg.inputs["To Max"].default_value=14.0*math.exp(-dt/0.6)
# ---- luz de atardecer, cielo y cámara ----
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes["Background"]
tc=nt.nodes.new("ShaderNodeTexCoord"); sep=nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"],sep.inputs[0])
rp=nt.nodes.new("ShaderNodeValToRGB"); e=rp.color_ramp.elements; e[0].position=0.0; e[0].color=(0.95,0.45,0.18,1); e[1].position=0.45; e[1].color=(0.07,0.11,0.28,1)
m2=rp.color_ramp.elements.new(0.12); m2.color=(0.75,0.28,0.2,1)
nt.links.new(sep.outputs["Z"],rp.inputs["Fac"]); nt.links.new(rp.outputs["Color"],bg.inputs["Color"]); bg.inputs["Strength"].default_value=0.75
def sol(rot, col, fuerza, ang=0.02):
    l=bpy.data.lights.new("s","SUN"); l.energy=fuerza; l.color=col; l.angle=ang
    o=bpy.data.objects.new("s",l); sc.collection.objects.link(o); o.rotation_euler=rot
sol((math.radians(68),0,math.radians(48)),(1.0,0.72,0.45),4.2)
sol((math.radians(72),0,math.radians(-140)),(1.0,0.5,0.25),5.0)
# nubes
nt=w.node_tree; cl=nt.nodes.new("ShaderNodeTexNoise"); cl.inputs["Scale"].default_value=2.2; cl.inputs["Detail"].default_value=9
mp=nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,1,4.5); tco=nt.nodes.new("ShaderNodeTexCoord")
nt.links.new(tco.outputs["Generated"],mp.inputs["Vector"]); nt.links.new(mp.outputs[0],cl.inputs["Vector"])
mr=nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value=0.5; mr.inputs["From Max"].default_value=0.75
nt.links.new(cl.outputs["Fac"],mr.inputs["Value"])
mx=nt.nodes.new("ShaderNodeMix"); mx.data_type="RGBA"; nt.links.new(mr.outputs[0],mx.inputs["Factor"])
nt.links.new(rp.outputs["Color"],mx.inputs["A"]); mx.inputs["B"].default_value=(1.0,0.55,0.35,1)
nt.links.new(mx.outputs["Result"],bg.inputs["Color"])
cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co
cam.dof.use_dof=True
relleno=bpy.data.lights.new("r","AREA"); relleno.energy=0; relleno.size=1.5; relleno.color=(1.0,0.82,0.65)
ro=bpy.data.objects.new("r",relleno); sc.collection.objects.link(ro)
def mundo(n): return rig.matrix_world@hueso(n).head
def mirar(o,p,q): o.location=p; o.rotation_euler=(q-p).to_track_quat("-Z","Y").to_euler()
def encuadre(k):
    if k<45:
        cab=mundo("Head")+Vector((0,0,0.08)); u=k/44
        p=cab+Vector((0.5,2.05-0.35*u,0.02)); mirar(co,p,cab+Vector((0,0,-0.015)))
        cam.lens=125; cam.dof.aperture_fstop=1.4; foco=cab+Vector((0,0.09,0))
        mirar(ro, cab+Vector((-1.0,1.4,0.3)), cab); relleno.energy=14
    elif k<105:
        p=Vector((B0.x+4.5, B0.y+4.1, 0.85)); mirar(co,p,Vector((B0.x,B0.y-0.1,0.92)))
        cam.lens=52; cam.dof.aperture_fstop=1.6; foco=mundo("Head")
        mirar(ro, Vector((B0.x+1.5,B0.y+2.5,1.8)), foco); relleno.energy=35
    else:
        p=Vector((B0.x+1.9, B0.y-4.4, 1.35)); mirar(co,p,Vector((-0.9,B0.y+4.5,0.85)))
        cam.lens=55; cam.dof.aperture_fstop=2.2; foco=Vector((0,B0.y+6,1)); relleno.energy=0
    cam.dof.focus_distance=(foco-co.location).length
def cara(k):
    parpadeo=max(0,1-abs(k-16)/3.0)
    gesto("ojos", max(parpadeo, 0.08))
    gesto("cejas", rampa(k,[(0,0.1),(22,0.2),(34,0.9),(104,0.8),(120,0.1)]))
    gesto("boca", rampa(k,[(0,0.0),(30,0.6),(45,0.4),(60,0.2),(104,0.0)]))
    gesto("esfuerzo", rampa(k,[(60,0.0),(72,0.5),(95,0.3),(110,0.1),(149,0.2)]))
    gesto("media_sonrisa", rampa(k,[(125,0.0),(140,0.8)]))
sc.render.engine="CYCLES"
pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="METAL"; pr.get_devices()
for d_ in pr.devices: d_.use=True
sc.cycles.device="GPU"; sc.cycles.samples=80; sc.cycles.use_denoising=True
sc.render.resolution_x=1080; sc.render.resolution_y=1920
sc.view_settings.view_transform="AgX"
sc.render.use_persistent_data=True
sc.render.image_settings.file_format="PNG"
cuadros=range(150)
if os.environ.get("REVISION"):
    sc.render.resolution_percentage=50; sc.cycles.samples=24; cam.dof.use_dof=False
    for k in (10,60,74,94,140):
        sc.frame_set(k); cara(k); bpy.context.view_layer.update()
        c=mundo("Spine1")
        for nombre,d in (("frente",Vector((0,4.6,0.1))),("lado",Vector((4.6,0,0.1)))):
            mirar(co, c+d, c+Vector((0,0,-0.15))); cam.lens=60
            sc.render.filepath=f"{OUT}/r{k:03d}_{nombre}.png"; bpy.ops.render.render(write_still=True)
    sys.exit(0)
if BORRADOR:
    sc.render.resolution_percentage=30; sc.cycles.samples=12
    cuadros=[0,16,36,45,56,66,74,82,94,104,106,118,128,138,149]
for k in cuadros:
    sc.frame_set(k); cara(k); bpy.context.view_layer.update()
    mover_balon = balon_en(t_balon(k) if k>=45 else -1)
    bola.location=mover_balon[0]; bola.rotation_euler=mover_balon[1]
    mover_red(t_balon(k) if k>=45 else -1); mover_polvo(t_balon(k) if 45<=k else -1)
    encuadre(k)
    sc.render.filepath=f"{OUT}/f{k:03d}.png"
    if not BORRADOR and os.path.exists(sc.render.filepath): continue
    bpy.ops.render.render(write_still=True)
    print("HECHO", k, flush=True)

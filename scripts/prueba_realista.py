# PRUEBA (sin aprobar): un plano realista en Blender con MPFB.
# Uso: Blender --background --python scripts/prueba_realista.py -- carpeta borrador|final
import bpy, sys, math, random, importlib, glob
from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index("--")+1]; BORRADOR = sys.argv[sys.argv.index("--")+2]=="borrador"
N = 90  # 3 s a 30 fps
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
import bmesh
Hh = max((base.matrix_world@v.co).z for v in base.data.vertices)
def prenda(nombre, dentro, grosor, mat):
    o=base.copy(); o.data=base.data.copy(); o.name=nombre; sc.collection.objects.link(o)
    if o.data.shape_keys: o.shape_key_clear()
    gi=o.vertex_groups["body"].index
    bm=bmesh.new(); bm.from_mesh(base.evaluated_get(bpy.context.evaluated_depsgraph_get()).data) if False else bm.from_mesh(o.data)
    dl=bm.verts.layers.deform.active
    # forma final del cuerpo (con sus ajustes de edad y complexión)
    mezcla=base.shape_key_add(name="_m", from_mix=True); co=[k.co.copy() for k in mezcla.data]; base.shape_key_remove(mezcla)
    bm.verts.ensure_lookup_table()
    for i,v in enumerate(bm.verts): v.co=co[i]
    fuera=[v for v in bm.verts if gi not in v[dl] or not dentro(base.matrix_world@v.co)]
    bmesh.ops.delete(bm, geom=fuera, context="VERTS")
    bm.normal_update()
    for v in bm.verts: v.co += v.normal*(grosor/base.scale.x)
    bm.to_mesh(o.data); bm.free()
    for md in list(o.modifiers):
        if md.type=="MASK": o.modifiers.remove(md)
    o.data.materials.clear(); o.data.materials.append(mat)
    for p in o.data.polygons: p.material_index=0
    return o
prenda("pantalon", lambda c: 0.315*Hh<c.z<0.575*Hh and abs(c.x)<0.13*Hh, 0.022, pbr("pantalon",(0.008,0.035,0.22),0.75,300,0.3))
prenda("interior", lambda c: 0.57*Hh<c.z<0.78*Hh and abs(c.x)<0.12*Hh, 0.006, pbr("interior",(0.80,0.78,0.74),0.85,300,0.2,0.04))
# medias blancas: material propio sobre las espinillas del cuerpo
media = pbr("media",(0.75,0.73,0.7),0.9,250,0.4,0.05)
base.data.materials.append(media); idx=len(base.data.materials)-1
H = max((base.matrix_world@v.co).z for v in base.data.vertices)
for p in base.data.polygons:
    z = sum((base.matrix_world@base.data.vertices[i].co).z for i in p.vertices)/len(p.vertices)
    if 0.0 < z < 0.27*H: p.material_index = idx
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
# ---- movimiento de Mixamo (chute) ----
antes=set(bpy.data.objects)
fbx = glob.glob("/Users/jandru/GitHub/reels-carrera/assets/mixamo/animaciones/chutar_derecha*.fbx")[0]
bpy.ops.import_scene.fbx(filepath=fbx)
nuevos=[o for o in bpy.data.objects if o not in antes]; src=[o for o in nuevos if o.type=="ARMATURE"][0]
f0,f1=src.animation_data.action.frame_range
fps_src = sc.render.fps
def nom(n): return n.split(":")[-1]
fuente={nom(b.name):b for b in src.pose.bones}
def orden(bs):
    for b in bs:
        yield b
        yield from orden(b.children)
for o in nuevos: o.hide_render=True
S=src.matrix_world; T=rig.matrix_world
def posar(t):
    f=min(f1, max(f0, f0+t*fps_src)); sc.frame_set(int(f), subframe=f-int(f))
    bpy.context.view_layer.update()
    for pb in orden([b for b in rig.pose.bones if not b.parent]):
        s=fuente.get(nom(pb.name))
        if not s: continue
        delta=(S@s.matrix).to_quaternion() @ (S@s.bone.matrix_local).to_quaternion().inverted()
        q=delta @ (T@pb.bone.matrix_local).to_quaternion()
        bpy.context.view_layer.update()
        cab=T@pb.head
        if nom(pb.name)=="Hips":
            escala=(T@pb.bone.head_local).z/max(1e-4,(S@s.bone.head_local).z)
            d=(S@s.head)-(S@s.bone.head_local); cab=(T@pb.bone.head_local)+d*escala
        pb.matrix=T.inverted()@Matrix.LocRotScale(cab,q,T.to_scale())
        bpy.context.view_layer.update()

def punta():
    return rig.matrix_world@[b for b in rig.pose.bones if b.name.endswith("RightToeBase")][0].head
# instante del golpe: cuando la punta del pie va más rápida estando baja
dur=(f1-f0)/fps_src; tray=[]
for k in range(int(dur*30)+1):
    posar(k/30); tray.append(punta().copy())
bajos=[k for k in range(1,len(tray)) if tray[k].z<0.35]
KC=max(bajos, key=lambda k:(tray[k]-tray[k-1]).length)
TC=KC/30; DIR=(tray[KC]-tray[KC-1]); DIR.z=0; DIR.normalize()
posar(TC)
g=math.pi/2-math.atan2(DIR.y,DIR.x); R=Matrix.Rotation(g,4,"Z")
src.matrix_world=R@src.matrix_world; rig.matrix_world=R@rig.matrix_world
bpy.context.view_layer.update(); S=src.matrix_world.copy(); T=rig.matrix_world.copy()
DIR=(R@DIR).normalized()
def tiempo(k):  # segundos del vídeo -> segundos del movimiento, con cámara lenta en el golpe
    s=k/30; a=TC-0.12; b=TC+0.22
    if s<a: return s
    lenta=(b-a)/0.3
    if s<a+lenta: return a+(s-a)*0.3
    return min(dur, b+(s-a-lenta)*0.55)
print("GOLPE", TC, "DUR", dur, "DIR", tuple(DIR))
posar(TC)

d=shirt.modifiers.new("holgura","DISPLACE"); d.strength=0.012/shirt.scale.x; d.mid_level=0.0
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
for x in (-3.66,3.66): obj(bpy.ops.mesh.primitive_cylinder_add,blanco,radius=0.07,depth=2.44,location=(x,12,1.22))
o=obj(bpy.ops.mesh.primitive_cylinder_add,blanco,radius=0.07,depth=7.4,location=(0,12,2.44)); o.rotation_euler=(0,math.pi/2,0)
for i in range(61): obj(bpy.ops.mesh.primitive_cylinder_add,blanco,radius=0.004,depth=2.44,location=(-3.66+i*0.122,13.2,1.22))
for j in range(20):
    o=obj(bpy.ops.mesh.primitive_cylinder_add,blanco,radius=0.004,depth=7.32,location=(0,13.2,j*0.128)); o.rotation_euler=(0,math.pi/2,0)
hoja=pbr("hoja",(0.02,0.07,0.015),0.9,6,1.0,0.6); tronco=pbr("tronco",(0.07,0.035,0.015),0.9,20,0.8)
muro=pbr("muro",(0.45,0.24,0.12),0.9,3,0.5,0.25); teja=pbr("teja",(0.25,0.06,0.03),0.8,8,0.6,0.3)
for i in range(16):
    x,y=random.uniform(-28,28),random.uniform(24,34)
    obj(bpy.ops.mesh.primitive_cylinder_add,tronco,radius=0.2,depth=2,location=(x,y,1))
    for k in range(4): obj(bpy.ops.mesh.primitive_ico_sphere_add,hoja,subdivisions=4,radius=random.uniform(0.8,1.4),location=(x+random.uniform(-0.8,0.8),y,2.4+random.uniform(0,1.2)))
for i in range(9):
    x=-24+i*6+random.uniform(-1,1); a=random.uniform(2.5,4.5)
    o=obj(bpy.ops.mesh.primitive_cube_add,muro,size=1,location=(x,40,a/2)); o.scale=(5,4,a)
    o=obj(bpy.ops.mesh.primitive_cone_add,teja,vertices=4,radius1=3.7,depth=1.6,location=(x,40,a+0.8)); o.rotation_euler=(0,0,math.pi/4)
obj(bpy.ops.mesh.primitive_cylinder_add,blanco,radius=BR if False else 0.11,depth=0.0001,location=(0,-50,0))
cuero=pbr("cuero",(0.7,0.68,0.64),0.45,60,0.2)
nt=cuero.node_tree; b=nt.nodes["Principled BSDF"]
tc=nt.nodes.new("ShaderNodeTexCoord"); vo=nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value=11
nt.links.new(tc.outputs["Object"],vo.inputs["Vector"])
rr=nt.nodes.new("ShaderNodeValToRGB"); rr.color_ramp.interpolation="CONSTANT"; e=rr.color_ramp.elements
e[0].color=(0.02,0.02,0.025,1); e[1].position=0.34; e[1].color=(0.72,0.7,0.66,1)
nt.links.new(vo.outputs["Distance"],rr.inputs["Fac"]); nt.links.new(rr.outputs["Color"],b.inputs["Base Color"])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11,segments=48,ring_count=24); bola=bpy.context.object; pinta(bola,cuero); bpy.ops.object.shade_smooth()
pie=punta()
B0=Vector((pie.x,pie.y,0.11))+DIR*0.1
def mover_balon(t):
    dt=t-TC
    if dt<=0: bola.location=B0; bola.rotation_euler=(0,0,0); return
    bola.location=B0+(DIR+Vector((-0.11,0,0))).normalized()*min(11.0*dt, 13.0-B0.y)+Vector((0,0,max(0,3.4*dt-4.9*dt*dt)))
    bola.rotation_euler=(dt*18, dt*7, 0)

# ---- polvo volumétrico ----
def humo(loc, esc, dens):
    bpy.ops.mesh.primitive_cube_add(size=2, location=loc); o=bpy.context.object; o.scale=esc
    m=bpy.data.materials.new("humo"); m.use_nodes=True; nt=m.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"])
    v=nt.nodes.new("ShaderNodeVolumePrincipled"); v.inputs["Color"].default_value=(0.75,0.52,0.3,1)
    tc=nt.nodes.new("ShaderNodeTexCoord"); n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=3.2; n.inputs["Detail"].default_value=8
    nt.links.new(tc.outputs["Object"],n.inputs["Vector"])
    le=nt.nodes.new("ShaderNodeVectorMath"); le.operation="LENGTH"; nt.links.new(tc.outputs["Object"],le.inputs[0])
    ca=nt.nodes.new("ShaderNodeMapRange"); ca.inputs["From Min"].default_value=1.0; ca.inputs["From Max"].default_value=0.2
    nt.links.new(le.outputs["Value"],ca.inputs["Value"])
    r=nt.nodes.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value=0.45; r.inputs["From Max"].default_value=0.75; r.inputs["To Max"].default_value=dens
    nt.links.new(n.outputs["Fac"],r.inputs["Value"])
    mu=nt.nodes.new("ShaderNodeMath"); mu.operation="MULTIPLY"; nt.links.new(r.outputs[0],mu.inputs[0]); nt.links.new(ca.outputs[0],mu.inputs[1])
    nt.links.new(mu.outputs[0],v.inputs["Density"]); nt.links.new(v.outputs[0],nt.nodes["Material Output"].inputs["Volume"])
    pinta(o,m)
    return o, mu
polvo, dens = humo((B0.x,B0.y,0.15),(0.3,0.3,0.15),22.0)
rango = [n for n in polvo.data.materials[0].node_tree.nodes if n.type=="MAP_RANGE" and n.inputs["To Max"].default_value>1][0]
def mover_polvo(t):
    dt=t-TC
    polvo.hide_render = dt<=0
    if dt<=0: return
    a=1-math.exp(-dt/0.35)
    polvo.scale=(0.25+0.9*a, 0.22+0.65*a, 0.12+0.35*a)
    polvo.location=Vector((B0.x,B0.y,0.1+0.25*a))-DIR*(0.25*a)
    rango.inputs["To Max"].default_value=30.0*math.exp(-dt/0.8)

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
cam=bpy.data.cameras.new("c"); cam.lens=46; co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co
cabeza=rig.matrix_world@[b for b in rig.pose.bones if b.name.endswith("Head")][0].head
centro=Vector((rig.matrix_world@[b for b in rig.pose.bones if b.name.endswith("Hips")][0].head))
co.location=(B0.x+2.7,B0.y-6.3,1.35)
mira=Vector((B0.x-0.4,B0.y+1.3,0.8))
co.rotation_euler=(mira-co.location).to_track_quat("-Z","Y").to_euler()
cam.dof.use_dof=True; cam.dof.focus_distance=(cabeza-co.location).length; cam.dof.aperture_fstop=1.1
sc.render.engine="CYCLES"
pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="METAL"; pr.get_devices()
for d in pr.devices: d.use=True
sc.cycles.device="GPU"; sc.cycles.samples=96; sc.cycles.use_denoising=True
sc.render.resolution_x=1080; sc.render.resolution_y=1920
sc.view_settings.view_transform="AgX"
sc.render.use_persistent_data=True
if BORRADOR:
    sc.render.resolution_percentage=25; sc.cycles.samples=12
sc.render.image_settings.file_format="PNG"
for k in (range(0,N,6) if BORRADOR else range(N)):
    tt=tiempo(k)
    posar(tt); mover_balon(tt); mover_polvo(tt)
    sc.render.filepath=f"{OUT}/f{k:03d}.png"
    if not BORRADOR and __import__("os").path.exists(sc.render.filepath): continue
    bpy.ops.render.render(write_still=True)
    print("HECHO", k, flush=True)

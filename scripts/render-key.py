"""Render the Actoglyph switch with Blender 5, no external assets.
blender -b -t 6 --factory-startup -P scripts/render-key.py -- /tmp/key 1280 28
node --input-type=module -e 'import sharp from "sharp"; for(let i=0;i<6;i++) await sharp("/tmp/key-"+i+".png").webp({quality:i%5?80:93}).toFile("public/key-"+i+".webp")'
"""
import bpy
import math
import sys
from mathutils import Vector

output, size, samples = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(samples)
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = int(size)
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.view_settings.exposure = -.62
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.39,.38,.48)

def resin(name, rgb, rough=.32, metallic=0, grain=False):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb,1)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    surface = nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = (*rgb,1)
    surface.inputs['Roughness'].default_value = rough
    surface.inputs['Metallic'].default_value = metallic
    if grain:
        texture = nodes.new('ShaderNodeTexNoise')
        texture.inputs['Scale'].default_value = 200
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .29
        bump.inputs['Distance'].default_value = .015
        m.node_tree.links.new(texture.outputs['Fac'], bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs[0], surface.inputs['Normal'])
    return m

lime = resin('Citrus',(.43,.98,.025),.36,0,True)
ink = resin('Ink',(.005,.016,.013),.34)
skin = resin('Evergreen',(.009,.051,.041),.29,.17,True)
violet = resin('Iris',(.32,.16,.9),.29,.08,True)
lilac = resin('Lavender',(.64,.53,.98))
gold = resin('Copper',(.98,.37,.075),.21,.87)
chrome = resin('Chrome',(.78,.84,.9),.18,.95)
light = resin('Beacon',(1,.045,.009),.2)

def finish(obj, mat, radius=0):
    obj.data.materials.append(mat)
    if radius:
        mod = obj.modifiers.new('Fillet','BEVEL')
        mod.width, mod.segments = radius, 6
        mod.harden_normals = True
        obj.modifiers.new('Normals','WEIGHTED_NORMAL')
    return obj

def box(pos, dims, mat, radius=.02, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.rotation_euler.z = angle
    return finish(obj,mat,radius)

def pin(x,y,z,r,h,mat,bevel=.014):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h,location=(x,y,z))
    return finish(bpy.context.object,mat,bevel)

def plate(rings,mat,bevel):
    points, faces = [],[]
    n = 52
    for z, width, radius in rings:
        for i in range(n):
            quadrant, k = divmod(i,13)
            theta = math.pi/2*(quadrant+k/12)
            a = width/2-radius
            points.append(((1 if quadrant in [0,3] else -1)*a+radius*math.cos(theta),
                           (1 if quadrant < 2 else -1)*a+radius*math.sin(theta),z))
    for j in range(len(rings)-1):
        for i in range(n):
            u,v = j*n+i,j*n+(i+1)%n
            faces.append((u,v,v+n,u+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(points)-n,len(points)))])
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata(points,[],faces)
    obj = bpy.data.objects.new(mat.name,mesh)
    scene.collection.objects.link(obj)
    return finish(obj,mat,bevel)

def wire(points,r,mat):
    path = bpy.data.curves.new('Wire','CURVE')
    path.dimensions = '3D'
    path.bevel_depth, path.bevel_resolution = r,5
    poly = path.splines.new('POLY')
    poly.points.add(len(points)-1)
    for v,p in zip(poly.points,points):
        v.co = (*p,1)
    obj = bpy.data.objects.new('Wire',path)
    scene.collection.objects.link(obj)
    return finish(obj,mat)

plate([(-2.39,4.27,.45),(-1.89,4.43,.47)],skin,.13)
plate([(-1.93,4.22,.39),(-1.82,4.22,.39)],chrome,.04)
plate([(-1.82,4.16,.41),(-1.58,4.16,.41)],ink,.05)
plate([(-1.61,4.32,.42),(-1.36,4.32,.42)],violet,.055)
for i in range(13):
    box((2.178,-1.34+.218*i,-2.14),(.084,.1,.24),ink,.038)
for i,mat in enumerate([light,lime,lilac]):
    box((-1.37+i*.28,-2.191,-2.123),(.19,.056,.1),mat,.026)
for x in [-1,1]:
    for y in [-1,1]:
        a,b = x*1.72,y*1.72
        pin(a,b,-1.356,.221,.044,ink)
        pin(a,b,-1.306,.172,.089,chrome,.03)
        for t in (0,math.pi/2):
            box((a,b,-1.261),(.215,.045,.005),ink,.002,t+.23)
        for i in range(3):
            c=.94+.2*i
            wire([(x*.66,y*(.15+.2*i),-1.355),(x*c,y*(.15+.2*i),-1.355),
                  (x*(c+.22),y*(.37+.2*i),-1.355),(x*(c+.22),y*1.17,-1.355)],.019,gold)
            pin(x*(c+.22),y*1.17,-1.349,.058,.02,gold,.004)
        pin(x*1.33,y*1.32,-1.3,.185,.107,ink)
        pin(x*1.33,y*1.32,-1.05,.128,.48,chrome,.035)
        pin(x*1.33,y*1.32,-.8,.086,.038,gold)
    for i in range(7):
        box((x*(.32+i*.143),-1.89,-1.348),(.09,.36,.027),gold,.011)
    box((x*1.86,.02,-1.28),(.36,.87,.151),ink,.035)
    for i in range(5):
        box((x*1.86,-.306+i*.157,-1.323),(.51,.058,.044),chrome,.01)
for z,r,h,mat in [(-1.27,.89,.16,skin),(-1.13,.73,.12,chrome),(-.98,.49,.25,ink),(-.63,.32,.71,lilac)]:
    pin(0,0,z,r,h,mat,.045)

def aim(obj):
    obj.rotation_euler = (-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(5,-9,6.6))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 7.65
aim(scene.camera)
for p,power,sz,color in [((-4,-5,7),980,5,(1,.97,.87)),((4,4,5),1350,4,(.85,.89,1)),
                          ((-5,3,1),700,3,(.81,.69,1)),((4,-5,1),265,2,(1,1,1))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    lamp = bpy.context.object
    lamp.data.energy,lamp.data.size,lamp.data.color = power,sz,color
    aim(lamp)

# The upper housing and plunger descend together. Spring ends stay on the seats.
for frame in range(6):
    lift = 1.22 - 1.11 * frame / 5
    state = str(frame)
    if 0 < frame < 5:
        scene.render.resolution_percentage = 52
        scene.cycles.samples = 8
    else:
        scene.render.resolution_percentage = 100
        scene.cycles.samples = int(samples)
    before = set(scene.objects)
    pin(0,0,lift-.43,.31,.7,ink)
    pin(0,0,lift-.22,.74,.19,gold,.05)
    plate([(lift-.22,3.54,.41),(lift+.04,3.54,.41)],skin,.085)
    for x in [-1.33,1.33]:
        for y in [-1.32,1.32]:
            pin(x,y,lift-.42,.194,.44,ink,.028)
            pin(x,y,lift-.63,.195,.09,gold)
    wire([(.585*math.cos(i*.046),.585*math.sin(i*.046),-.99+(lift+.61)*i/480)
          for i in range(481)],.064,chrome)
    plate([(lift,4.36,.5),(lift+.29,4.36,.5),(lift+1.12,3.86,.51)],lime,.14)
    # Inlaid vector pointer, facing the viewer.
    outline = [(-.91,.99),(-.37,-1.11),(.035,-.46),(.66,-1.12),(1,-.8),(.35,-.135),(1.05,.22)]
    mesh = bpy.data.meshes.new('Pointer')
    mesh.from_pydata([(x*1.16,y*1.16,lift+1.124) for x,y in outline],[],[list(range(len(outline)))])
    obj = bpy.data.objects.new('Pointer',mesh)
    scene.collection.objects.link(obj)
    finish(obj,ink)
    bpy.ops.object.text_add(location=(0,-2.121,lift+.51),rotation=(1.277,0,0))
    label = bpy.context.object
    label.data.body, label.data.size, label.data.align_x = 'Actoglyph',.39,'CENTER'
    label.data.extrude = .003
    finish(label,ink)
    scene.render.filepath = output+'-'+state+'.png'
    bpy.ops.render.render(write_still=True)
    for obj in set(scene.objects)-before:
        bpy.data.objects.remove(obj,do_unlink=True)

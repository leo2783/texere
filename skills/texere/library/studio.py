# Center subject in a fresh scene. t=0..1 completes one orbit. Use frame/frameCount for a loop.
# Radius 5 and height 2.3 are scene units. Increase the 48 mm lens to tighten framing.
# Raise lamp size to soften highlights, power to brighten them and Cycles samples above 8 for less noise.
"""blender -b --factory-startup -P studio.py -- output.png 0.4"""
import bpy, math, sys
from mathutils import Vector

def aim(obj):
    obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()

def studio(subject,t):
    scene=bpy.context.scene
    if subject.location.length>1e-5:raise ValueError('Center the subject at the origin')
    angle=math.tau*t
    bpy.ops.object.camera_add(location=(5*math.sin(angle),-5*math.cos(angle),2.3))
    scene.camera=bpy.context.object
    scene.camera.data.lens=48
    aim(scene.camera)
    for pos,power,size in [((-3,-4,5),570,4),((2,3,3),820,2)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.energy=power
        lamp.data.size=size
        aim(lamp)
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.render.film_transparent=True
    return scene

if __name__=='__main__':
    output,t=sys.argv[sys.argv.index('--')+1:]
    scene=bpy.context.scene
    # Drop only factory objects in a new, unsaved background process.
    if not bpy.app.background or bpy.data.filepath:raise RuntimeError('Use factory startup in background')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.mesh.primitive_cube_add(scale=(1.1,.2,.72))
    obj=bpy.context.object
    bevel=obj.modifiers.new('Edge','BEVEL')
    bevel.width=.09
    bevel.segments=6
    mat=bpy.data.materials.new('Enamel')
    mat.diffuse_color=(.08,.29,.7,1)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Metallic'].default_value=.34
    shader.inputs['Roughness'].default_value=.26
    obj.data.materials.append(mat)
    scene=studio(obj,float(t))
    scene.render.resolution_x,scene.render.resolution_y=640,360
    scene.render.filepath=output
    bpy.ops.render.render(write_still=True)

# Template: a sculptural 3D hero clip for a `renderer: "blender"` shot. Deterministic (fixed seed, no physics caches).
# Edit the scene; keep the argument handling. Run by lf (Blender headless): renders PNG frames into --out.
import bpy, sys, math, argparse
argv = sys.argv[sys.argv.index("--") + 1:]
ap = argparse.ArgumentParser(); [ap.add_argument(f"--{k}") for k in ("out", "fps", "seconds", "width", "height", "seed")]; a = ap.parse_args(argv)
fps, secs, W, H = int(a.fps), float(a.seconds), int(a.width), int(a.height)
sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y, sc.render.fps = W, H, fps
sc.frame_start, sc.frame_end = 1, max(1, round(secs * fps))
sc.render.filepath = a.out.rstrip("/") + "/f_"; sc.render.image_settings.file_format = "PNG"
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
world = bpy.data.worlds.new("w"); sc.world = world; world.use_nodes = True; world.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.013, 0.018, 1)
bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.32, major_segments=96, minor_segments=48); obj = bpy.context.object
mat = bpy.data.materials.new("glass"); mat.use_nodes = True; b = mat.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (1.0, 0.48, 0.27, 1); b.inputs["Roughness"].default_value = 0.22; b.inputs["Metallic"].default_value = 0.15
obj.data.materials.append(mat); bpy.ops.object.shade_smooth()
obj.rotation_euler = (math.radians(60), 0, 0); obj.keyframe_insert("rotation_euler", frame=sc.frame_start)
obj.rotation_euler = (math.radians(60), 0, math.radians(110)); obj.keyframe_insert("rotation_euler", frame=sc.frame_end)
bpy.ops.object.light_add(type="AREA", location=(3, -3, 4)); bpy.context.object.data.energy = 900; bpy.context.object.data.size = 3
bpy.ops.object.light_add(type="AREA", location=(-4, 2, 1)); bpy.context.object.data.energy = 250
bpy.ops.object.camera_add(location=(0, -4.6, 1.2), rotation=(math.radians(78), 0, 0)); sc.camera = bpy.context.object
bpy.ops.render.render(animation=True)

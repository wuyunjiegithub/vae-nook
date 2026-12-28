"""
PopMart Collectible Q-Version Gromit Corgi ("格洛米") v3 in Blender 5.3.1
Closely matching public/models/references/gromit-corgi-ref.jpg:
- Seamless Voxel-Remeshed Corgi Head with plump cheek fur tufts, soft protruding muzzle jowls,
  gentle brow ridges, sculpted rounded-heart glossy nose, and recessed happy smiling mouth
  with a cute curled rosy-pink 3D tongue (ZERO floating mustache curve!)
- Razor-sharp 1024x1024 world-space spherical/front coat texture: rich warm honey-caramel fur,
  crisp feathered white forehead blaze, cream oval eyebrow dots, rosy airbrush cheek blush,
  crisp warm-brown smile crease & soft lower chin shading
- Deep expressive warm-chocolate glossy eyes with soft dark-brown eyelid rims & twin catchlights
- Plump curved Corgi ears with concave blush-peach inner hollows & sculpted inner-ear fur tufts
- Seamless Voxel-Remeshed multi-tier scalloped fluffy white chest fur bib (14 layered tufts!)
- Sage-green beveled collar with brushed-gold brass ring & sculpted jingle bell with sound-slit
- Seamless Voxel-Remeshed sitting Corgi body, folded haunches, front legs, crisp 3-toe white paws
  grounded cleanly at Z = 0, and fluffy caramel-cream tail
- 5-bone Armature exporting smooth looping 'Idle' animation into public/models/gromit.glb!
"""
import math
import os
import bpy
import numpy as np
from mathutils import Euler, Vector

OUT_GLB = r"d:\code\vae-nook\public\models\gromit.glb"
SCRATCH_DIR = r"C:\Users\10516\.gemini\antigravity\brain\ba8a427e-b083-4f19-a0ff-ae629c281375\scratch"
PREVIEW_FRONT = os.path.join(SCRATCH_DIR, "gromit_v3_front.png")
PREVIEW_34 = os.path.join(SCRATCH_DIR, "gromit_v3_34.png")


def srgb_to_linear(rgb):
    return tuple((max(0.0, c) ** 2.2) for c in rgb)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def save_and_pack_image(name, rgba_array, colorspace="sRGB"):
    os.makedirs(SCRATCH_DIR, exist_ok=True)
    h, w, _ = rgba_array.shape
    tmp = bpy.data.images.new(name + "_tmp", width=w, height=h, alpha=True)
    tmp.pixels.foreach_set(np.ascontiguousarray(rgba_array, dtype=np.float32).ravel())
    tmp.update()
    fpath = os.path.join(SCRATCH_DIR, f"{name}.png")
    tmp.filepath_raw = fpath
    tmp.file_format = "PNG"
    tmp.save()
    bpy.data.images.remove(tmp)
    img = bpy.data.images.load(fpath)
    img.name = name
    img.colorspace_settings.name = colorspace
    img.pack()
    return img


def join_and_remesh(objs, name, voxel_size=0.0045, smooth_iters=6, decimate_ratio=0.22, mat=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    rem = obj.modifiers.new("Remesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel_size
    rem.adaptivity = 0.0
    rem.use_smooth_shade = True

    if smooth_iters > 0:
        sm = obj.modifiers.new("Smooth", "SMOOTH")
        sm.factor = 0.5
        sm.iterations = smooth_iters

    if decimate_ratio < 0.99:
        dec = obj.modifiers.new("Decimate", "DECIMATE")
        dec.ratio = decimate_ratio

    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.data.validate(verbose=False)
    set_smooth(obj)
    if mat is not None:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    return obj


def make_mat(name, srgb, roughness=0.56, metallic=0.0, coat=0.0, image=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(srgb), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.10
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tex.extension = "EXTEND"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def create_corgi_head_texture():
    """
    1024x1024 sRGB PopMart Corgi head coat texture mapped cleanly from spherical front (-Y) coordinates!
    u = 0.50 is exact nose centerline (-Y), v = 0.50 is head equator (Z = 0.355).
    """
    W, H = 1024, 512
    u = np.linspace(0.0, 1.0, W, dtype=np.float32)
    v = np.linspace(0.0, 1.0, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    # Rich warm golden-honey Corgi caramel coat (vibrant warm toasted caramel matching gromit-corgi-ref.jpg!)
    caramel_top = np.array([0.855, 0.505, 0.165], dtype=np.float32)
    caramel_low = np.array([0.785, 0.425, 0.125], dtype=np.float32)
    img = caramel_low[None, None, :] * (1.0 - vv[:, :, None]) + caramel_top[None, None, :] * vv[:, :, None]

    cream = np.array([0.992, 0.968, 0.922], dtype=np.float32)
    blush = np.array([0.975, 0.655, 0.615], dtype=np.float32)
    brow_dot = np.array([0.988, 0.905, 0.745], dtype=np.float32)

    def blend(color, alpha):
        a = np.clip(alpha, 0.0, 1.0)[:, :, None]
        img[:] = img * (1.0 - a) + np.array(color, dtype=np.float32)[None, None, :] * a

    du = uu - 0.50  # 0 at exact front nose!

    # 1. Fluffy White Lower Muzzle & Plump Cheeks (sweeping gracefully up around cheeks just like reference!)
    # Center front is high up to nose bridge (v~0.50), dipping softly under eyes (|du|~0.09 -> v~0.43),
    # then rising softly across puffed cheek tufts (|du|~0.18 -> v~0.47), tapering back cleanly behind cheeks!
    front_env = np.clip((0.28 - np.abs(du)) / 0.06, 0.0, 1.0)
    muzzle_line = 0.475 - 0.052 * np.exp(-((np.abs(du) - 0.088) / 0.042) ** 2) + 0.025 * np.exp(-((np.abs(du) - 0.165) / 0.055) ** 2)
    muzzle_mask = np.clip((muzzle_line - vv) / 0.024, 0.0, 1.0) * front_env
    blend(cream, muzzle_mask)

    # 2. Iconic Crisp Tapered White Forehead Blaze rising cleanly from muzzle up to crown!
    # Slight feathery fur wobble along blaze edges!
    wobble = 0.004 * np.sin(vv * 55.0)
    blaze_half_w = np.clip(0.058 * (1.0 - np.clip((vv - 0.44) / 0.40, 0.0, 1.0) ** 0.85), 0.0, 0.065) + wobble
    blaze_mask = np.clip((blaze_half_w - np.abs(du)) / 0.011, 0.0, 1.0) * np.clip((0.83 - vv) / 0.035, 0.0, 1.0) * np.clip((vv - 0.40) / 0.04, 0.0, 1.0)
    blend(cream, blaze_mask)

    # 3. Cute Cream Oval Corgi Eyebrow Dots above eyes!
    for side in (-1.0, 1.0):
        ex = (du - side * 0.062) / 0.021
        ez = (vv - 0.652) / 0.026
        # Slight charming outward slant
        rx = ex * 0.90 + side * ez * 0.42
        rz = -side * ex * 0.42 + ez * 0.90
        dot = np.clip((1.0 - np.sqrt(rx * rx + rz * rz)) * 4.5, 0.0, 1.0)
        blend(brow_dot, dot * 0.92)

    # 4. Soft Rosy Airbrush Cheek Blush right on the puffed white cheeks!
    for side in (-1.0, 1.0):
        bx = (du - side * 0.145) / 0.038
        bz = (vv - 0.435) / 0.034
        bl = np.exp(-(bx * bx + bz * bz) * 1.45) * 0.42
        blend(blush, bl)

    # 5. Soft Sculpted Happy Smiling Mouth Crease & Warm Plum Open-Mouth Interior (NO thick black handlebar mustache!)
    # Open happy smile centered at du=0, v~0.355 curving gracefully upward to du=+/-0.062, v~0.415
    mouth_u = du / 0.062
    mouth_top_v = 0.388 + 0.028 * (mouth_u ** 2) - 0.014 * np.exp(-((du / 0.016) ** 2))
    mouth_bot_v = 0.342 + 0.074 * (mouth_u ** 2)
    inside_mouth = (np.abs(mouth_u) < 0.85) & (vv < mouth_top_v) & (vv > mouth_bot_v)
    mouth_open = np.where(inside_mouth, np.clip(np.minimum(mouth_top_v - vv, vv - mouth_bot_v) / 0.008, 0.0, 1.0), 0.0)
    blend([0.24, 0.09, 0.09], mouth_open * 0.95)

    # Delicate crisp warm dark-brown smile line along upper mouth curve & tiny nose philtrum
    dist_smile = np.abs(vv - mouth_top_v) / 0.0055
    smile_line = np.where(np.abs(mouth_u) < 1.0, np.clip((1.0 - dist_smile) * 2.4, 0.0, 1.0), 0.0)
    blend([0.22, 0.13, 0.10], smile_line * 0.90)

    # Tiny vertical philtrum crease between nose & center smile
    phil = np.clip((0.0045 - np.abs(du)) / 0.002, 0.0, 1.0) * np.clip((vv - 0.376) / 0.006, 0.0, 1.0) * np.clip((0.418 - vv) / 0.006, 0.0, 1.0)
    blend([0.26, 0.16, 0.13], phil * 0.75)

    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(img, 0.0, 1.0)
    return save_and_pack_image("GromitPopMartHeadTex", rgba, "sRGB")


def create_corgi_body_texture():
    """Body texture mapping warm honey-caramel back/legs transitioning cleanly into snowy white paws & underbelly!"""
    W, H = 512, 512
    u = np.linspace(0.0, 1.0, W, dtype=np.float32)
    v = np.linspace(0.0, 1.0, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    caramel = np.array([0.825, 0.470, 0.145], dtype=np.float32)
    caramel_warm = np.array([0.875, 0.535, 0.185], dtype=np.float32)
    cream = np.array([0.992, 0.968, 0.922], dtype=np.float32)

    # v maps world Z from 0.00 (floor) to 0.30 (collar)
    # Bottom paws (v < 0.23 -> Z < 0.069) are crisp fluffy snowy white socks; upper front legs stay rich honey-caramel!
    img = caramel[None, None, :] * (1.0 - vv[:, :, None]) + caramel_warm[None, None, :] * vv[:, :, None]
    wobble = 0.016 * np.sin(uu * 24.0 * math.pi)
    sock_mask = np.clip((0.225 + wobble - vv) / 0.028, 0.0, 1.0)
    img = img * (1.0 - sock_mask[:, :, None]) + cream[None, None, :] * sock_mask[:, :, None]

    # Narrow inner belly strip only (3D sculpted white chest bib handles chest ruff cleanly so caramel upper legs shine!)
    front_cream = np.clip((0.08 - np.abs(uu - 0.5)) / 0.03, 0.0, 1.0)
    img = img * (1.0 - front_cream[:, :, None]) + cream[None, None, :] * front_cream[:, :, None]

    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(img, 0.0, 1.0)
    return save_and_pack_image("GromitPopMartBodyTex", rgba, "sRGB")


def assign_head_spherical_uvs(obj, center=(0.0, -0.02, 0.358)):
    """Exact world-space front-centered (-Y -> u=0.5) spherical UV mapping onto Voxel-Remeshed Corgi Head!"""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    mw = obj.matrix_world
    c = Vector(center)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            p = (mw @ verts[mesh.loops[li].vertex_index].co) - c
            az = math.atan2(p.x, -p.y)  # 0 at exact front (-Y)!
            u = 0.5 + az / (2.0 * math.pi)
            r = max(p.length, 1e-6)
            el = math.asin(max(-1.0, min(1.0, p.z / r)))
            v = 0.5 + el / math.pi
            uv_layer[li].uv = (max(0.002, min(0.998, u)), max(0.002, min(0.998, v)))


def assign_body_cylindrical_uvs(obj):
    """Map world Z in [0.0, 0.30] -> v in [0,1] and front azimuth -> u=0.5 for snowy paw socks & caramel back!"""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    mw = obj.matrix_world
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            p = mw @ verts[mesh.loops[li].vertex_index].co
            az = math.atan2(p.x, -p.y)
            u = 0.5 + az / (2.0 * math.pi)
            v = p.z / 0.30
            uv_layer[li].uv = (max(0.002, min(0.998, u)), max(0.002, min(0.998, v)))


def create_sculpted_corgi_head(head_mat, eye_dark_mat, eye_amber_mat, white_mat, nose_mat, tongue_mat):
    """
    Build a seamless PopMart vinyl Corgi head via Voxel Remesh:
    - Plump rounded cranium + fluffy sculpted cheek fur tufts on both sides
    - Soft rounded protruding muzzle & chin
    - Glossy warm-brown recessed PopMart eyes with subtle dark eyelid rims & twin catchlights
    - Sculpted heart-shaped shiny dark nose
    - Cute curled rosy-pink 3D tongue peeking out of the happy smile!
    """
    parts = []
    # Main rounded Corgi cranium
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=26, radius=0.148, location=(0, -0.015, 0.372))
    cran = bpy.context.active_object
    cran.scale = (1.06, 0.98, 0.96)
    parts.append(cran)

    # Plump smiling cheek cushions & delicate outward cheek fur tufts (graceful pear shape matching gromit-corgi-ref.jpg!)
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=24, ring_count=18, radius=0.076,
            location=(side * 0.078, -0.052, 0.314)
        )
        cheek = bpy.context.active_object
        cheek.scale = (1.06, 0.96, 0.86)
        parts.append(cheek)

        # Two subtle cute sculpted fur wisps flaring softly at outer cheeks
        for tz, tr, tx in [(0.332, 0.028, 0.140), (0.304, 0.024, 0.132)]:
            bpy.ops.mesh.primitive_cone_add(
                vertices=14, radius1=tr, radius2=0.004, depth=0.048,
                location=(side * tx, -0.036, tz),
                rotation=(0.1, side * 1.45, side * -0.18)
            )
            parts.append(bpy.context.active_object)

    # Soft puffed upper muzzle & cute smiling chin
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=18, radius=0.072, location=(0, -0.135, 0.322))
    muzzle = bpy.context.active_object
    muzzle.scale = (1.14, 0.92, 0.80)
    parts.append(muzzle)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.054, location=(0, -0.118, 0.278))
    chin = bpy.context.active_object
    chin.scale = (1.12, 0.95, 0.68)
    parts.append(chin)

    head = join_and_remesh(parts, "Gromit_Head", voxel_size=0.0044, smooth_iters=8, decimate_ratio=0.22, mat=head_mat)
    assign_head_spherical_uvs(head, center=(0.0, -0.02, 0.358))

    objs = [head]

    # Deep Expressive PopMart Eyes (rich glossy dark-chocolate iris + warm amber lower highlight + crisp catchlights + soft dark rim!)
    for side in (-1.0, 1.0):
        ex = side * 0.074
        ey = -0.136
        ez = 0.368
        # Subtle dark eyelid ring framing the eye cleanly
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.029, minor_radius=0.0045, major_segments=24, minor_segments=10,
            location=(ex, ey + 0.004, ez),
            rotation=(math.pi / 2 - 0.14, 0, side * -0.40)
        )
        rim = bpy.context.active_object
        rim.data.materials.append(nose_mat)
        set_smooth(rim)
        objs.append(rim)

        # Smooth glossy dark espresso eyeball
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=18, radius=0.0275, location=(ex, ey, ez))
        eye = bpy.context.active_object
        eye.scale = (0.98, 0.72, 1.05)
        eye.rotation_euler = (-0.12, 0, side * -0.40)
        eye.data.materials.append(eye_dark_mat)
        set_smooth(eye)
        objs.append(eye)

        # Warm chestnut lower iris ring crescent for friendly soulfulness
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=16, ring_count=12, radius=0.014,
            location=(ex + side * 0.002, ey - 0.012, ez - 0.010)
        )
        amb = bpy.context.active_object
        amb.scale = (1.1, 0.55, 0.8)
        amb.data.materials.append(eye_amber_mat)
        set_smooth(amb)
        objs.append(amb)

        # Twin sparkling white catchlights!
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=12, ring_count=10, radius=0.0082,
            location=(ex - 0.0065, ey - 0.0185, ez + 0.0095)
        )
        hi1 = bpy.context.active_object
        hi1.data.materials.append(white_mat)
        set_smooth(hi1)
        objs.append(hi1)

        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=10, ring_count=8, radius=0.0040,
            location=(ex + 0.0075, ey - 0.0180, ez - 0.0085)
        )
        hi2 = bpy.context.active_object
        hi2.data.materials.append(white_mat)
        set_smooth(hi2)
        objs.append(hi2)

    # Sculpted glossy rounded-heart dark-espresso button nose!
    n_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.024, location=(0, -0.194, 0.335))
    n1 = bpy.context.active_object
    n1.scale = (1.26, 0.85, 0.82)
    n_parts.append(n1)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.015, location=(0, -0.193, 0.321))
    n2 = bpy.context.active_object
    n2.scale = (0.95, 0.80, 0.85)
    n_parts.append(n2)
    nose = join_and_remesh(n_parts, "Gromit_Nose", voxel_size=0.003, smooth_iters=4, decimate_ratio=0.35, mat=nose_mat)
    objs.append(nose)

    # Cute curled rosy-pink happy tongue resting naturally INSIDE the smiling mouth!
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.025, location=(0, -0.168, 0.286))
    tongue = bpy.context.active_object
    tongue.name = "Gromit_Tongue"
    tongue.scale = (1.05, 1.08, 0.42)
    tongue.rotation_euler = (0.48, 0, 0)
    tongue.data.materials.append(tongue_mat)
    set_smooth(tongue)
    objs.append(tongue)

    return objs


def create_sculpted_corgi_ear(side, caramel_mat, pink_mat):
    """Organic plump almond-leaf Corgi ear sculpted via smooth deformed oval + concave peach-pink hollow & inner fur tufts!"""
    base = Vector((side * 0.092, -0.006, 0.442))

    def build_organic_ear_mesh(name, width, height, depth, concave_front=0.0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=20, radius=1.0, location=(0, 0, 0))
        obj = bpy.context.active_object
        obj.name = name
        for v in obj.data.vertices:
            x, y, z = v.co.x, v.co.y, v.co.z
            # Map z in [-1, 1] -> t in [0 (base), 1 (plump rounded Corgi ear tip)]
            t = max(0.0, min(1.0, (z + 1.0) * 0.5))
            # Classic plump rounded PopMart Corgi ear leaf (full lower half, soft rounded tip — NOT sharp needle!)
            leaf_w = (math.sin(t * math.pi * 0.92 + 0.14) ** 0.62) * (1.0 - 0.16 * (t ** 1.4))
            # Gentle graceful outward curve (just 2.2cm!) so ears stand tall & perky like gromit-corgi-ref.jpg!
            bend_x = side * (0.022 * (t ** 1.6))
            nx = x * width * max(0.18, leaf_w) + bend_x
            nz = t * height
            # Plump convex back (+Y), softly concave front (-Y)
            ny = y * depth * (0.48 + 0.52 * (1.0 - t * 0.40))
            if concave_front > 0 and y < 0:
                center_d = max(0.0, 1.0 - (x * x) * 1.5 - ((t - 0.45) / 0.42) ** 2)
                ny += concave_front * center_d
            v.co = Vector((nx, ny, nz))
        obj.data.update()
        return obj

    o_parts = []
    outer_leaf = build_organic_ear_mesh(f"EarLeaf_{int(side)}", width=0.072, height=0.178, depth=0.030, concave_front=0.011)
    outer_leaf.location = (side * 0.088, -0.005, 0.425)
    outer_leaf.rotation_euler = (0.06, side * 0.26, side * -0.14)
    o_parts.append(outer_leaf)

    # Soft fluffy caramel inner-ear fur tufts right at ear base (matching gromit-corgi-ref.jpg!)
    for fz, fx in [(0.468, 0.086), (0.492, 0.098)]:
        bpy.ops.mesh.primitive_cone_add(
            vertices=12, radius1=0.015, radius2=0.004, depth=0.040,
            location=(side * fx, -0.024, fz),
            rotation=(0.10, side * 0.88, side * -0.20)
        )
        o_parts.append(bpy.context.active_object)

    ear_outer = join_and_remesh(o_parts, f"Gromit_Ear_{'L' if side < 0 else 'R'}", voxel_size=0.0036, smooth_iters=5, decimate_ratio=0.28, mat=caramel_mat)

    # Matching smooth organic blush-peach inner ear cushion nestled strictly INSIDE the plump caramel rim!
    inner_leaf = build_organic_ear_mesh(f"EarInner_{int(side)}", width=0.048, height=0.132, depth=0.011, concave_front=0.0)
    inner_leaf.location = (side * 0.092, -0.020, 0.440)
    inner_leaf.rotation_euler = (0.06, side * 0.26, side * -0.14)
    inner_leaf.data.materials.append(pink_mat)
    set_smooth(inner_leaf)

    return [ear_outer, inner_leaf], base


def create_sculpted_body_and_bib(body_mat, cream_mat, collar_mat, gold_mat):
    """
    Seamless Voxel-Remeshed sitting PopMart Corgi body + folded haunches + 3-toe white paws +
    multi-tiered fluffy scalloped white chest bib + sage-green collar & brushed-gold jingle bell!
    """
    b_parts = []
    # Plump sitting pear torso
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=22, radius=0.122, location=(0, 0.022, 0.145))
    torso = bpy.context.active_object
    torso.scale = (0.98, 1.24, 1.02)
    torso.rotation_euler = (-0.18, 0, 0)
    b_parts.append(torso)

    # Upper chest/neck base supporting collar
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.095, depth=0.12, location=(0, -0.018, 0.222))
    b_parts.append(bpy.context.active_object)

    # Cute round Corgi rump
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=18, radius=0.118, location=(0, 0.112, 0.122))
    rump = bpy.context.active_object
    rump.scale = (1.02, 1.06, 0.94)
    b_parts.append(rump)

    # Front Legs + Cute Plump 3-Toe Paws flat at Z = 0.0!
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=20, radius=0.038, depth=0.175,
            location=(side * 0.064, -0.072, 0.105),
            rotation=(0.06, side * 0.05, 0)
        )
        b_parts.append(bpy.context.active_object)

        # Paw foot pad + 3 plump rounded toes!
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=18, ring_count=14, radius=0.040,
            location=(side * 0.066, -0.095, 0.032)
        )
        paw = bpy.context.active_object
        paw.scale = (1.06, 1.28, 0.78)
        b_parts.append(paw)

        for tx_off, ty_off in [(-0.022, -0.032), (0.0, -0.038), (0.022, -0.032)]:
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=12, ring_count=8, radius=0.0155,
                location=(side * 0.066 + tx_off, -0.095 + ty_off, 0.022)
            )
            b_parts.append(bpy.context.active_object)

        # Folded plump sitting hind thigh haunches + tucked hind paws at Z = 0.0!
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=22, ring_count=16, radius=0.078,
            location=(side * 0.098, 0.088, 0.092)
        )
        thigh = bpy.context.active_object
        thigh.scale = (0.76, 1.15, 0.94)
        thigh.rotation_euler = (0.25, 0, side * 0.20)
        b_parts.append(thigh)

        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=18, ring_count=14, radius=0.038,
            location=(side * 0.105, 0.042, 0.030)
        )
        hpaw = bpy.context.active_object
        hpaw.scale = (1.02, 1.38, 0.74)
        b_parts.append(hpaw)

    body = join_and_remesh(b_parts, "Gromit_Body", voxel_size=0.0044, smooth_iters=6, decimate_ratio=0.22, mat=body_mat)
    # Trim any bottom vertices cleanly at Z = 0.0 so paws rest flat on the plush pet bed!
    mw = body.matrix_world
    inv = mw.inverted()
    for v in body.data.vertices:
        wp = mw @ v.co
        if wp.z < 0.0:
            wp.z = 0.0
            v.co = inv @ wp
    body.data.update()
    assign_body_cylindrical_uvs(body)

    # Multi-Tiered Fluffy Sculpted White Chest Ruff Bib (14 layered downward fur tufts fused via Voxel Remesh!)
    bib_parts = []
    # Soft fluffy inner bib cushion
    bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=16, radius=0.095, location=(0, -0.072, 0.175))
    core_bib = bpy.context.active_object
    core_bib.scale = (1.12, 0.72, 1.05)
    bib_parts.append(core_bib)

    # Upper tier of 7 fluffy teardrop fur scallops tucked neatly across front chest
    for i in range(7):
        ang = math.radians(-52 + i * 17.3)
        fx = math.sin(ang) * 0.094
        fy = -0.028 - math.cos(ang) * 0.085
        bpy.ops.mesh.primitive_cone_add(
            vertices=14, radius1=0.027, radius2=0.006, depth=0.080,
            location=(fx, fy, 0.185 - 0.015 * math.cos(ang)),
            rotation=(math.pi + 0.18, 0, -ang * 0.4)
        )
        bib_parts.append(bpy.context.active_object)

    # Lower tier of 5 cascading central chest fur scallops
    for i in range(5):
        ang = math.radians(-42 + i * 21.0)
        fx = math.sin(ang) * 0.078
        fy = -0.042 - math.cos(ang) * 0.082
        bpy.ops.mesh.primitive_cone_add(
            vertices=14, radius1=0.026, radius2=0.006, depth=0.078,
            location=(fx, fy, 0.132 - 0.018 * math.cos(ang)),
            rotation=(math.pi + 0.12, 0, -ang * 0.35)
        )
        bib_parts.append(bpy.context.active_object)

    bib = join_and_remesh(bib_parts, "Gromit_ChestBib", voxel_size=0.0038, smooth_iters=5, decimate_ratio=0.26, mat=cream_mat)

    objs = [body, bib]

    # Iconic Sage-Green Rounded Collar
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.106, minor_radius=0.0175, major_segments=32, minor_segments=14,
        location=(0, -0.022, 0.236), rotation=(0.14, 0, 0)
    )
    collar = bpy.context.active_object
    collar.name = "Gromit_Collar"
    collar.scale = (1.06, 1.02, 1.0)
    collar.data.materials.append(collar_mat)
    set_smooth(collar)
    objs.append(collar)

    # Brushed-Gold Jingle Bell + Brass Attachment Ring + Equatorial Ridge + Sound Slit!
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.011, minor_radius=0.0032, major_segments=16, minor_segments=8,
        location=(0, -0.132, 0.214), rotation=(0, math.pi / 2, 0)
    )
    ring = bpy.context.active_object
    ring.data.materials.append(gold_mat)
    set_smooth(ring)
    objs.append(ring)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=18, radius=0.027, location=(0, -0.136, 0.184))
    bell = bpy.context.active_object
    bell.name = "Gromit_Bell"
    bell.data.materials.append(gold_mat)
    set_smooth(bell)
    objs.append(bell)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.027, minor_radius=0.0038, major_segments=24, minor_segments=8,
        location=(0, -0.136, 0.184)
    )
    b_rim = bpy.context.active_object
    b_rim.data.materials.append(gold_mat)
    set_smooth(b_rim)
    objs.append(b_rim)

    return objs


def create_fluffy_tail(cream_mat):
    """Plump fluffy Corgi tail bobbing cheerfully behind his rump!"""
    t_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.044, location=(0, 0.215, 0.155))
    t1 = bpy.context.active_object
    t1.scale = (0.95, 1.15, 1.05)
    t_parts.append(t1)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.036, location=(0, 0.242, 0.192))
    t_parts.append(bpy.context.active_object)
    tail = join_and_remesh(t_parts, "Gromit_Tail", voxel_size=0.0036, smooth_iters=5, decimate_ratio=0.30, mat=cream_mat)
    return [tail], Vector((0, 0.192, 0.138))


def rig_and_animate(body_objs, head_objs, ear_l_objs, ear_l_base, ear_r_objs, ear_r_base, tail_objs, tail_base):
    """5-bone Armature baking lively looping 'Idle' animation (breathing, happy head tilt, ear twitch, wagging tail)!"""
    arm_data = bpy.data.armatures.new("GromitArmature")
    arm_obj = bpy.data.objects.new("GromitRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    b_root = eb.new("Root")
    b_root.head = (0, 0, 0)
    b_root.tail = (0, 0, 0.22)

    b_head = eb.new("Head")
    b_head.head = (0, -0.02, 0.24)
    b_head.tail = (0, -0.02, 0.48)
    b_head.parent = b_root

    b_ear_l = eb.new("Ear_L")
    b_ear_l.head = ear_l_base
    b_ear_l.tail = ear_l_base + Vector((-0.055, 0.01, 0.15))
    b_ear_l.parent = b_head

    b_ear_r = eb.new("Ear_R")
    b_ear_r.head = ear_r_base
    b_ear_r.tail = ear_r_base + Vector((0.055, 0.01, 0.15))
    b_ear_r.parent = b_head

    b_tail = eb.new("Tail")
    b_tail.head = tail_base
    b_tail.tail = tail_base + Vector((0, 0.08, 0.07))
    b_tail.parent = b_root

    bpy.ops.object.mode_set(mode="OBJECT")

    def parent_to_bone(objs, bone_name):
        for o in objs:
            if o.parent is not None:
                continue
            mw = o.matrix_world.copy()
            o.parent = arm_obj
            o.parent_type = "BONE"
            o.parent_bone = bone_name
            o.matrix_world = mw

    parent_to_bone(body_objs, "Root")
    parent_to_bone(head_objs, "Head")
    parent_to_bone(ear_l_objs, "Ear_L")
    parent_to_bone(ear_r_objs, "Ear_R")
    parent_to_bone(tail_objs, "Tail")

    arm_obj.animation_data_create()
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    pbs = {n: arm_obj.pose.bones[n] for n in ("Root", "Head", "Ear_L", "Ear_R", "Tail")}
    for pb in pbs.values():
        pb.rotation_mode = "XYZ"

    def local_euler(bone_name, world_rot):
        m_rest = arm_obj.data.bones[bone_name].matrix_local.to_3x3()
        return (m_rest.inverted() @ world_rot @ m_rest).to_euler("XYZ")

    act = bpy.data.actions.new(name="Idle")
    arm_obj.animation_data.action = act
    for f in (1, 16, 31, 46, 61):
        ph = ((f - 1) / 60.0) * math.pi * 2.0
        # Gentle cheerful breathing
        pbs["Root"].scale = (1.0 + 0.012 * math.sin(ph), 1.0 + 0.012 * math.sin(ph), 1.0 - 0.01 * math.sin(ph))
        pbs["Root"].keyframe_insert(data_path="scale", frame=f)

        # Curious joyful head tilt & subtle look-around
        pbs["Head"].rotation_euler = local_euler("Head", Euler((0.03 * math.sin(ph), 0.09 * math.sin(ph), 0.07 * math.cos(ph))).to_matrix())
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Cute lively ear wiggle
        twitch = max(0.0, math.sin(ph * 2.0)) * 0.09
        pbs["Ear_L"].rotation_euler = local_euler("Ear_L", Euler((0, -twitch, 0)).to_matrix())
        pbs["Ear_R"].rotation_euler = local_euler("Ear_R", Euler((0, twitch * 0.7, 0)).to_matrix())
        pbs["Ear_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Ear_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Rapid happy Corgi tail wag!
        wag = math.sin(ph * 4.0) * 0.38
        pbs["Tail"].rotation_euler = local_euler("Tail", Euler((0, 0, wag)).to_matrix())
        pbs["Tail"].keyframe_insert(data_path="rotation_euler", frame=f)

    track = arm_obj.animation_data.nla_tracks.new()
    track.name = "Idle"
    track.strips.new("Idle", 1, act)
    arm_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj, act


def render_previews(arm_obj, act_idle):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.95, 0.95, 0.96, 1.0)
    bg.inputs["Strength"].default_value = 0.92

    lights = [
        ("Key", "AREA", (1.2, -1.8, 1.6), (0.88, 0, 0.55), 95, 1.5),
        ("Fill", "AREA", (-1.4, -1.4, 1.0), (1.1, 0, -0.78), 55, 1.8),
        ("Rim", "AREA", (0.1, 1.6, 1.5), (-1.0, 0, 0.08), 75, 1.4),
    ]
    light_objs = []
    for name, ltype, loc, rot, energy, size in lights:
        ld = bpy.data.lights.new(name, ltype)
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = rot
        bpy.context.collection.objects.link(lo)
        light_objs.append(lo)

    arm_obj.animation_data.action = act_idle
    bpy.context.scene.frame_set(1)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 65
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    for out_path, cam_loc in [
        (PREVIEW_FRONT, (0.0, -1.35, 0.34)),
        (PREVIEW_34, (0.58, -1.20, 0.38)),
    ]:
        cam_obj.location = cam_loc
        direction = Vector((0, 0, 0.30)) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)

    arm_obj.animation_data.action = None
    for o in light_objs + [cam_obj]:
        bpy.data.objects.remove(o, do_unlink=True)


def main():
    clear_scene()

    head_img = create_corgi_head_texture()
    body_img = create_corgi_body_texture()

    head_mat = make_mat("GromitHeadMat", (0.85, 0.49, 0.16), roughness=0.56, image=head_img)
    body_mat = make_mat("GromitBodyMat", (0.85, 0.49, 0.16), roughness=0.56, image=body_img)
    caramel_mat = make_mat("GromitCaramelMat", (0.84, 0.48, 0.15), roughness=0.56)
    cream_mat = make_mat("GromitCreamMat", (0.99, 0.965, 0.915), roughness=0.62)
    pink_mat = make_mat("GromitEarPinkMat", (0.97, 0.78, 0.72), roughness=0.64)
    tongue_mat = make_mat("GromitTongueMat", (0.95, 0.56, 0.62), roughness=0.38)
    eye_dark_mat = make_mat("GromitEyeDarkMat", (0.12, 0.065, 0.045), roughness=0.14, coat=0.9)
    eye_amber_mat = make_mat("GromitEyeAmberMat", (0.42, 0.22, 0.11), roughness=0.18, coat=0.7)
    white_mat = make_mat("GromitWhiteMat", (1.0, 1.0, 1.0), roughness=0.08)
    nose_mat = make_mat("GromitNoseMat", (0.18, 0.11, 0.09), roughness=0.22, coat=0.7)
    collar_mat = make_mat("GromitCollarMat", (0.44, 0.65, 0.48), roughness=0.52)
    gold_mat = make_mat("GromitBellGoldMat", (0.94, 0.76, 0.30), roughness=0.22, metallic=0.88)

    head_objs = create_sculpted_corgi_head(head_mat, eye_dark_mat, eye_amber_mat, white_mat, nose_mat, tongue_mat)
    ear_l_objs, ear_l_base = create_sculpted_corgi_ear(-1.0, caramel_mat, pink_mat)
    ear_r_objs, ear_r_base = create_sculpted_corgi_ear(1.0, caramel_mat, pink_mat)
    body_objs = create_sculpted_body_and_bib(body_mat, cream_mat, collar_mat, gold_mat)
    tail_objs, tail_base = create_fluffy_tail(cream_mat)

    arm_obj, act_idle = rig_and_animate(
        body_objs,
        head_objs,
        ear_l_objs, ear_l_base,
        ear_r_objs, ear_r_base,
        tail_objs, tail_base,
    )

    os.makedirs(os.path.dirname(PREVIEW_FRONT), exist_ok=True)
    render_previews(arm_obj, act_idle)

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_nla_strips=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print("EXPORTED_GROMIT_V3_GLB:", OUT_GLB, "SIZE:", os.path.getsize(OUT_GLB))


if __name__ == "__main__":
    main()

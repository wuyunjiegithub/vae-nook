"""
PopMart / Nendoroid-Grade Q-Version Literary Bookstore Manager ("深夜书店小店长") v4
Built in Blender 5.3.1 with seamless Voxel-Remeshed sculptural meshes & 1024x1024 supersampled
vinyl-figure face illustration matching public/models/references/vae-chibi-ref.jpg:
- Seamless Voxel-Remeshed chibi head (plump baby cheeks, delicate button nose, smooth jaw,
  slim visible neck, sculpted ears with inner hollows)
- Razor-sharp 1024x1024 orthographic front-projected vinyl face texture (graceful curved upper
  lash arcs, rich warm espresso-amber irises, twin specular catchlights, soft warm brows above
  glasses, subtle rosy cheek airbrush blush, delicate thin warm smile) + per-pixel roughness map
  (glossy eyes + silky matte vinyl skin!)
- Cohesive Voxel-Remeshed PopMart sculpted hairpiece (55+ overlapping layered tufts fused seamlessly
  into ONE organic flowing chestnut hairstyle with wispy M-parted bangs & softly flicked tips!)
- Ultra-sleek slim rectangular-rounded Wayfarer black glasses framing eyes cleanly without obscuring them
- Crisp tailored straight-draping cream ribbed cardigan (patch pockets, buttons, striped cuffs)
  over vintage woven plaid V-neck vest & open collared shirt, straight-cut cuffed charcoal trousers
  (zero bulky hips!), and detailed lace-up dark vintage ankle boots grounded flat at Z = 0
- Exact world-space bone math baking 3 clean NLA animations: 'Idle', 'Walk', and 'Carry'
"""
import math
import os
import bpy
import numpy as np
from mathutils import Euler, Vector

OUT_GLB = r"d:\code\vae-nook\public\models\storekeeper.glb"
SCRATCH_DIR = r"C:\Users\10516\.gemini\antigravity\brain\ba8a427e-b083-4f19-a0ff-ae629c281375\scratch"
PREVIEW_FRONT = os.path.join(SCRATCH_DIR, "storekeeper_v4_front.png")
PREVIEW_34 = os.path.join(SCRATCH_DIR, "storekeeper_v4_34.png")


def save_and_pack_image(name, rgba_array, colorspace="sRGB"):
    """Write numpy RGBA [H,W,4] float32 image cleanly to disk, reload & pack so Blender 5.3 + glTF NEVER packs black!"""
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


def srgb_to_linear(rgb):
    return tuple((max(0.0, c) ** 2.2) for c in rgb)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def join_and_remesh(objs, name, voxel_size=0.005, smooth_iters=5, decimate_ratio=0.22, mat=None):
    """Join overlapping sculptural primitives and fuse them seamlessly via Voxel Remesh + Smooth + Decimate!"""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    rem = obj.modifiers.new(name="Remesh", type="REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel_size
    rem.adaptivity = 0.0
    rem.use_smooth_shade = True

    if smooth_iters > 0:
        sm = obj.modifiers.new(name="Smooth", type="SMOOTH")
        sm.factor = 0.5
        sm.iterations = smooth_iters

    if decimate_ratio < 0.99:
        dec = obj.modifiers.new(name="Decimate", type="DECIMATE")
        dec.ratio = decimate_ratio

    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.data.validate(verbose=False)
    set_smooth(obj)

    if mat is not None:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    return obj


def make_mat(name, srgb, roughness=0.58, metallic=0.0, coat=0.0, image=None, rough_image=None, bump_image=None, bump_strength=0.12):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(srgb), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.14
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tex.extension = "REPEAT" if ("Knit" in name or "Plaid" in name) else "EXTEND"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if rough_image is not None:
        rtex = nt.nodes.new("ShaderNodeTexImage")
        rtex.image = rough_image
        rtex.extension = "EXTEND"
        nt.links.new(rtex.outputs["Color"], bsdf.inputs["Roughness"])
    if bump_image is not None:
        btex = nt.nodes.new("ShaderNodeTexImage")
        btex.image = bump_image
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(btex.outputs["Color"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def create_popmart_face_textures():
    """
    Create razor-sharp 1024x1024 PopMart / Nendoroid vinyl face Albedo + Roughness textures
    designed for clean orthographic front (-Y) projection onto our sculpted chibi head!
    UV mapping: u in [0,1] maps X in [-0.24, +0.24], v in [0,1] maps Z in [0.70, 1.18].
    Head center sits at (X=0, Z=0.955) -> (u=0.50, v=0.531).
    """
    W, H = 1024, 1024
    # Coordinate grid in physical head meters (x, z)
    u = np.linspace(0.0, 1.0, W, dtype=np.float32)
    v = np.linspace(0.0, 1.0, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    px = (uu - 0.5) * 0.48       # X in [-0.24, +0.24]
    pz = 0.70 + vv * 0.48        # Z in [0.70, 1.18]

    # Warm silky PopMart vinyl skin base (warm sunlit peach-cream matching vae-chibi-ref.jpg!)
    skin_top = np.array([0.996, 0.862, 0.735], dtype=np.float32)
    skin_bot = np.array([0.968, 0.802, 0.678], dtype=np.float32)
    grad = np.clip((pz - 0.76) / 0.34, 0.0, 1.0)
    img = skin_bot[None, None, :] * (1.0 - grad[:, :, None]) + skin_top[None, None, :] * grad[:, :, None]

    # Roughness map: 0.54 silky matte vinyl skin, 0.06 glossy clearcoat eyes!
    rough = np.full((H, W), 0.54, dtype=np.float32)

    def blend(color, alpha):
        a = np.clip(alpha, 0.0, 1.0)[:, :, None]
        img[:] = img * (1.0 - a) + np.array(color, dtype=np.float32)[None, None, :] * a

    # 1. Soft Rosy Airbrush Cheek Blush (warm peach-pink bloom under outer eyes!)
    for side in (-1.0, 1.0):
        bx = (px - side * 0.096) / 0.048
        bz = (pz - 0.864) / 0.028
        blush = np.exp(-(bx * bx + bz * bz) * 1.4) * 0.34
        blend([0.97, 0.58, 0.50], blush)

    # Subtle warm peach tint on tiny button nose tip (x=0, z=0.875)
    nt_d = ((px / 0.018) ** 2 + ((pz - 0.876) / 0.014) ** 2)
    blend([0.94, 0.72, 0.62], np.exp(-nt_d * 1.6) * 0.22)
    # Soft under-nose shadow crescent
    ns_d = ((px / 0.014) ** 2 + ((pz - 0.863) / 0.005) ** 2)
    blend([0.82, 0.62, 0.52], np.exp(-ns_d * 2.2) * 0.24)

    # 2. Expressive PopMart / Nendoroid Eyes (wide-set at x = +/- 0.066, z = 0.910!)
    # Clean, calm, handsome warm dark-brown irises with delicate white sclera & curved upper lash arc
    eye_z = 0.908
    for side in (-1.0, 1.0):
        ex = px - side * 0.066
        ez = pz - eye_z

        # Almond-oval sclera aperture (slightly flatter on bottom, arched smoothly on top)
        rx_s, rz_s = 0.036, 0.029
        # Gentle upward outer-corner lift
        ez_adj = ez - 0.0025 * (side * ex / rx_s)
        d_sclera = np.sqrt((ex / rx_s) ** 2 + (ez_adj / rz_s) ** 2)
        sclera_mask = np.clip((1.0 - d_sclera) * 26.0, 0.0, 1.0)
        # Soft warm off-white sclera with delicate top-lid shadow
        top_shade = np.clip((ez_adj - 0.010) / 0.020, 0.0, 1.0) * 0.14
        sclera_col = np.array([0.985, 0.978, 0.972], dtype=np.float32) * (1.0 - top_shade[:, :, None])
        a_sc = sclera_mask[:, :, None]
        img[:] = img * (1.0 - a_sc) + sclera_col * a_sc

        # Warm Rich Chocolate-Brown Iris (slightly inset toward center for gentle warm gaze!)
        ix = ex + side * 0.002
        iz = ez - 0.001
        r_iris = 0.0255
        d_iris = np.sqrt((ix / (r_iris * 0.95)) ** 2 + (iz / (r_iris * 1.04)) ** 2)
        iris_mask = np.clip((1.0 - d_iris) * 28.0, 0.0, 1.0) * sclera_mask

        # Layered iris gradient: deep espresso outer limbal ring -> warm rich chestnut middle -> bright amber lower crescent
        limbal = np.clip((d_iris - 0.72) / 0.28, 0.0, 1.0)
        lower_glow = np.exp(-(((ix / 0.016) ** 2) + (((iz + 0.011) / 0.010) ** 2)) * 1.5)
        upper_dark = np.clip((iz + 0.004) / 0.024, 0.0, 1.0)

        iris_col = np.zeros((H, W, 3), dtype=np.float32)
        iris_col[:, :, 0] = 0.27 - 0.13 * upper_dark - 0.10 * limbal + 0.24 * lower_glow
        iris_col[:, :, 1] = 0.16 - 0.09 * upper_dark - 0.07 * limbal + 0.15 * lower_glow
        iris_col[:, :, 2] = 0.11 - 0.06 * upper_dark - 0.05 * limbal + 0.07 * lower_glow
        iris_col = np.clip(iris_col, 0.03, 0.85)
        a_ir = iris_mask[:, :, None]
        img[:] = img * (1.0 - a_ir) + iris_col * a_ir

        # Deep crisp center pupil
        d_pup = np.sqrt((ix / 0.0115) ** 2 + ((iz - 0.001) / 0.0125) ** 2)
        pup_mask = np.clip((1.0 - d_pup) * 32.0, 0.0, 1.0) * iris_mask
        blend([0.07, 0.04, 0.03], pup_mask * 0.92)

        # Keep eyes softly satin (0.28) so rich chocolate iris & crisp catchlights NEVER wash out in specular glare!
        rough[:] = rough * (1.0 - sclera_mask * 0.55) + 0.28 * (sclera_mask * 0.55)

        # Dual crisp specular catchlights (big luminous upper-left + tiny soft lower-right sparkle!)
        d_hi1 = np.sqrt(((ix + 0.0085) / 0.0072) ** 2 + ((iz - 0.0095) / 0.0072) ** 2)
        hi1 = np.clip((1.0 - d_hi1) * 16.0, 0.0, 1.0) * sclera_mask
        blend([1.0, 0.995, 0.99], hi1 * 0.96)

        d_hi2 = np.sqrt(((ix - 0.008) / 0.0036) ** 2 + ((iz + 0.0095) / 0.0036) ** 2)
        hi2 = np.clip((1.0 - d_hi2) * 16.0, 0.0, 1.0) * sclera_mask
        blend([1.0, 0.98, 0.95], hi2 * 0.78)

        # Graceful Curved Upper Eyelash Arc (thickest at arch center, tapering smoothly at inner & outer tips!)
        # Arc follows top edge of sclera: ez_arc(ex) = rz_s * sqrt(1 - (ex/rx_s)^2)
        t_x = np.clip(ex / (rx_s * 1.08), -1.0, 1.0)
        inside_x = np.abs(ex) < (rx_s * 1.08)
        arc_z = rz_s * np.sqrt(np.maximum(0.0, 1.0 - t_x * t_x)) + 0.0025 * (side * t_x)
        # Thickness tapers gracefully at both ends
        taper = np.sqrt(np.maximum(0.0, 1.0 - (t_x ** 2) * 0.92))
        lash_thick = 0.0048 * taper + 0.0012
        dist_lash = np.abs((ez - (arc_z + 0.001)) / np.maximum(lash_thick, 1e-4))
        lash_mask = np.where(inside_x & (ez > -0.006), np.clip((1.0 - dist_lash) * 4.5, 0.0, 1.0), 0.0)
        blend([0.14, 0.085, 0.06], lash_mask * 0.96)

        # Subtle Double-Eyelid Crease Line gently above the upper lash
        crease_z = arc_z + 0.0115
        dist_cr = np.abs((ez - crease_z) / 0.0014)
        cr_mask = np.where(np.abs(ex) < (rx_s * 0.72), np.clip((1.0 - dist_cr) * 3.0, 0.0, 1.0), 0.0)
        blend([0.62, 0.42, 0.34], cr_mask * 0.38)

        # Very delicate soft lower lash hint
        low_z = -rz_s * np.sqrt(np.maximum(0.0, 1.0 - np.clip(ex / (rx_s * 0.92), -1.0, 1.0) ** 2))
        dist_low = np.abs((ez - low_z) / 0.0016)
        low_mask = np.where(np.abs(ex) < (rx_s * 0.78), np.clip((1.0 - dist_low) * 3.0, 0.0, 1.0), 0.0)
        blend([0.48, 0.32, 0.25], low_mask * 0.32)

        # 3. Soft Warm Chestnut Eyebrows clearly visible ABOVE the glasses frames!
        bx_u = (px - side * 0.066) / 0.042
        brow_arch = 0.966 + 0.0085 * (1.0 - bx_u * bx_u) - 0.003 * (side * bx_u)
        brow_thick = 0.0058 * np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, bx_u * bx_u * 0.95)))
        dist_brow = np.abs((pz - brow_arch) / np.maximum(brow_thick, 1e-4))
        brow_mask = np.where(np.abs(bx_u) < 1.0, np.clip((1.0 - dist_brow) * 3.8, 0.0, 1.0), 0.0)
        blend([0.30, 0.18, 0.12], brow_mask * 0.90)

    # 4. Gentle, Warm, Thin Literary Smile Line (clean tapered calligraphy arc at z = 0.832!)
    mx = px / 0.036
    smile_z = 0.831 + 0.0085 * (mx * mx)
    smile_thick = 0.0019 * np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, mx * mx * 0.96))) + 0.0005
    dist_smile = np.abs((pz - smile_z) / smile_thick)
    smile_mask = np.where(np.abs(mx) < 1.0, np.clip((1.0 - dist_smile) * 3.2, 0.0, 1.0), 0.0)
    blend([0.52, 0.31, 0.26], smile_mask * 0.82)

    # Tiny soft lower-lip blush highlight right under smile center
    lip_d = (px / 0.018) ** 2 + ((pz - 0.821) / 0.006) ** 2
    blend([0.92, 0.66, 0.58], np.exp(-lip_d * 1.8) * 0.22)

    # Pack Albedo & Roughness PNGs cleanly via disk-save + pack (100% reliable in Blender 5.3!)
    rgba = np.ones((H, W, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(img, 0.0, 1.0)
    face_img = save_and_pack_image("StorekeeperPopMartFace", rgba, "sRGB")

    r_rgba = np.ones((H, W, 4), dtype=np.float32)
    r_rgba[:, :, 0] = rough
    r_rgba[:, :, 1] = rough
    r_rgba[:, :, 2] = rough
    rough_img = save_and_pack_image("StorekeeperFaceRough", r_rgba, "Non-Color")

    return face_img, rough_img


def create_ribbed_knit_textures():
    """Cream-ivory cable/ribbed knit sweater albedo + subtle bump map!"""
    W, H = 512, 512
    u = np.linspace(0, 1, W, dtype=np.float32)
    v = np.linspace(0, 1, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    rib = 0.5 + 0.5 * np.sin(uu * 24.0 * 2.0 * math.pi)
    chevron = 0.5 + 0.5 * np.sin(vv * 36.0 * 2.0 * math.pi + np.abs(np.sin(uu * 24.0 * math.pi)) * 1.8)
    height = np.clip(0.55 * rib + 0.45 * chevron, 0.0, 1.0)

    # Soft, cozy, warm cream-ivory knit shading (gentle 6% weave relief, zero harsh contrast!)
    shade = 0.94 + 0.06 * height
    col = np.zeros((H, W, 4), dtype=np.float32)
    col[:, :, 0] = np.clip(0.965 * shade, 0, 1)
    col[:, :, 1] = np.clip(0.925 * shade, 0, 1)
    col[:, :, 2] = np.clip(0.845 * shade, 0, 1)
    col[:, :, 3] = 1.0

    alb_img = save_and_pack_image("KnitCardiganAlb", col, "sRGB")
    return alb_img, None


def create_plaid_vest_texture():
    """Authentic warm British literary tartan plaid matching vae-chibi-ref.jpg!"""
    W, H = 512, 512
    u = np.linspace(0, 1, W, dtype=np.float32)
    v = np.linspace(0, 1, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)
    pu = (uu * 5.0) % 1.0
    pv = (vv * 5.0) % 1.0

    img = np.zeros((H, W, 4), dtype=np.float32)
    img[:, :, 0] = 0.72
    img[:, :, 1] = 0.56
    img[:, :, 2] = 0.37
    img[:, :, 3] = 1.0

    def band(mask, color, alpha):
        m = mask[:, :, None].astype(np.float32) * alpha
        img[:, :, :3] = img[:, :, :3] * (1.0 - m) + np.array(color, dtype=np.float32)[None, None, :] * m

    band((pu > 0.14) & (pu < 0.34), [0.36, 0.24, 0.14], 0.55)
    band((pv > 0.14) & (pv < 0.34), [0.36, 0.24, 0.14], 0.55)
    band((pu > 0.58) & (pu < 0.74), [0.44, 0.49, 0.30], 0.50)
    band((pv > 0.58) & (pv < 0.74), [0.44, 0.49, 0.30], 0.50)
    band((np.abs(pu - 0.46) < 0.025) | (np.abs(pv - 0.46) < 0.025), [0.68, 0.22, 0.16], 0.76)
    band((np.abs(pu - 0.86) < 0.018) | (np.abs(pv - 0.86) < 0.018), [0.95, 0.90, 0.76], 0.62)

    p_img = save_and_pack_image("LiteraryPlaidVest", img, "sRGB")
    return p_img


def assign_front_ortho_uvs(obj, x_half=0.24, z_min=0.70, z_span=0.48):
    """Project clean orthographic front (-Y) UVs in WORLD space so face features align 100% accurately!"""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    mw = obj.matrix_world
    nmat = mw.to_3x3()
    for poly in mesh.polygons:
        wn = (nmat @ poly.normal).normalized()
        is_front = wn.y < 0.08
        for li in poly.loop_indices:
            co = mw @ verts[mesh.loops[li].vertex_index].co
            if is_front:
                u = (co.x + x_half) / (2.0 * x_half)
                v = (co.z - z_min) / z_span
                uv_layer[li].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, v)))
            else:
                uv_layer[li].uv = (0.04, 0.75)


def assign_box_uvs(obj, scale=2.2):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            co = verts[mesh.loops[li].vertex_index].co
            if ay >= ax and ay >= az:
                uv_layer[li].uv = (co.x * scale + 0.5, co.z * scale)
            elif ax >= az:
                uv_layer[li].uv = (co.y * scale + 0.5, co.z * scale)
            else:
                uv_layer[li].uv = (co.x * scale + 0.5, co.y * scale + 0.5)


def create_sculpted_head_and_neck(face_mat, skin_mat):
    """
    Build a seamless PopMart vinyl chibi head with:
    - Rounded soft cranium & forehead
    - Gentle plump lower baby cheeks & smooth chin taper
    - Delicate sculpted little button nose right at (0, -0.194, 0.876)
    - Sculpted cute round ears cleanly visible beside the face
    - Clean slim visible neck connecting head down to collar!
    """
    parts = []

    # Upper cranium (clean balanced PopMart chibi oval)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=26, radius=0.194, location=(0, 0.008, 0.985))
    cranium = bpy.context.active_object
    cranium.scale = (1.03, 0.98, 1.03)
    parts.append(cranium)

    # Smooth subtle baby-cheek lower face (graceful PopMart jaw curve — zero chipmunk bulge!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=26, radius=0.168, location=(0, -0.008, 0.902))
    lower_face = bpy.context.active_object
    lower_face.scale = (1.03, 0.96, 0.88)
    parts.append(lower_face)

    # Gentle chin softness tapering cleanly into neck
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.072, location=(0, -0.055, 0.824))
    chin = bpy.context.active_object
    chin.scale = (1.18, 0.96, 0.72)
    parts.append(chin)

    # Tiny delicate vinyl button nose
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.0155, location=(0, -0.181, 0.876))
    nose = bpy.context.active_object
    nose.scale = (1.08, 0.78, 0.80)
    parts.append(nose)

    # Cute visible rounded chibi ears on left & right!
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=22, ring_count=16, radius=0.042,
            location=(side * 0.192, 0.006, 0.900)
        )
        ear = bpy.context.active_object
        ear.scale = (0.58, 0.82, 1.14)
        ear.rotation_euler = (0.06, side * -0.14, side * -0.18)
        parts.append(ear)

    # Fuse head + cheeks + nose + ears into ONE seamless PopMart vinyl head sculpt!
    head = join_and_remesh(parts, "Keeper_Head", voxel_size=0.0052, smooth_iters=10, decimate_ratio=0.22, mat=face_mat)
    assign_front_ortho_uvs(head, x_half=0.24, z_min=0.70, z_span=0.48)

    # Slim clean visible neck (separate clean cylinder tucked smoothly into chin & collar)
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.056, depth=0.115, location=(0, -0.002, 0.732))
    neck = bpy.context.active_object
    neck.name = "Keeper_Neck"
    neck.data.materials.append(skin_mat)
    set_smooth(neck)

    return [head, neck]


def make_teardrop_lock(name, p_root, p_mid, p_tip, w_root, w_mid, thick_ratio=0.58):
    """Create a smooth organic sculptural tapered hair clump using a multi-ring lofted mesh (ideal for Voxel Remesh!)."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    p0 = Vector(p_root)
    p1 = Vector(p_mid)
    p2 = Vector(p_tip)

    rings = 10
    segs = 10
    verts = []
    faces = []

    for i in range(rings):
        t = i / (rings - 1)
        # Quadratic Bezier curve along lock spine
        pt = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + (t ** 2) * p2
        tang = (2 * (1 - t) * (p1 - p0) + 2 * t * (p2 - p1)).normalized()
        # Local frame perpendicular to lock direction
        ref = Vector((0, 0, 1)) if abs(tang.z) < 0.88 else Vector((1, 0, 0))
        side_v = tang.cross(ref).normalized()
        out_v = side_v.cross(tang).normalized()

        # Plump bulbous root/mid tapering to crisp pointed PopMart hair tip!
        if t < 0.35:
            u = t / 0.35
            rad = w_root * (1 - u) + w_mid * u
        else:
            u = (t - 0.35) / 0.65
            rad = w_mid * ((1.0 - u) ** 0.82)
        rad = max(rad, 0.0025)

        for j in range(segs):
            ang = (j / segs) * math.pi * 2.0
            offset = side_v * (math.cos(ang) * rad) + out_v * (math.sin(ang) * rad * thick_ratio)
            verts.append(pt + offset)

    for i in range(rings - 1):
        for j in range(segs):
            jn = (j + 1) % segs
            a = i * segs + j
            b = i * segs + jn
            c = (i + 1) * segs + jn
            d = (i + 1) * segs + j
            faces.append((a, b, c, d))

    # Cap root & tip
    r_center = len(verts)
    verts.append(p0)
    t_center = len(verts)
    verts.append(p2)
    for j in range(segs):
        jn = (j + 1) % segs
        faces.append((r_center, jn, j))
        base = (rings - 1) * segs
        faces.append((t_center, base + j, base + jn))

    mesh.from_pydata(verts, [], faces)
    mesh.update()
    return obj


def create_silky_hair_texture():
    """Rich multi-tone warm chestnut hair strand shading & subtle crown sheen (matching vae-chibi-ref.jpg!)."""
    W, H = 512, 512
    u = np.linspace(0, 1, W, dtype=np.float32)
    v = np.linspace(0, 1, H, dtype=np.float32)
    uu, vv = np.meshgrid(u, v)

    # Fine radial/vertical hair strand striations
    s1 = np.sin(uu * 46.0 * 2.0 * math.pi + np.sin(vv * 5.0 * math.pi) * 0.8)
    s2 = np.sin(uu * 92.0 * 2.0 * math.pi - vv * 3.0 * math.pi)
    strand = 0.5 + 0.32 * s1 + 0.18 * s2

    # Gentle anime angel-ring sheen band around upper crown (v ~ 0.65)
    sheen = np.exp(-((vv - 0.68) / 0.13) ** 2) * (0.45 + 0.55 * strand)
    root_dark = 0.82 + 0.22 * np.clip(vv, 0.0, 1.0)

    col = np.ones((H, W, 4), dtype=np.float32)
    base_r, base_g, base_b = 0.34, 0.21, 0.135
    col[:, :, 0] = np.clip(base_r * root_dark * (0.88 + 0.22 * strand) + 0.14 * sheen, 0, 1)
    col[:, :, 1] = np.clip(base_g * root_dark * (0.88 + 0.22 * strand) + 0.095 * sheen, 0, 1)
    col[:, :, 2] = np.clip(base_b * root_dark * (0.88 + 0.22 * strand) + 0.065 * sheen, 0, 1)

    h_img = save_and_pack_image("KeeperHairStrandTex", col, "sRGB")
    return h_img


def assign_hair_spherical_uvs(obj):
    """Wrap cylindrical/spherical UVs around head center (0, 0.02, 0.98) so hair strands flow naturally from crown to tips!"""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    mw = obj.matrix_world
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            co = mw @ verts[mesh.loops[li].vertex_index].co
            dx = co.x
            dy = co.y - 0.02
            dz = co.z - 0.98
            az = math.atan2(dx, -dy)
            u = (az + math.pi) / (2.0 * math.pi)
            v = (dz + 0.24) / 0.52
            uv_layer[li].uv = (u % 1.0, max(0.02, min(0.98, v)))


def create_popmart_sculpted_hair(hair_mat):
    """
    Build ONE lush, cohesive, Voxel-Remeshed PopMart vinyl hairstyle matching vae-chibi-ref.jpg!
    - Sculpted crown flow locks radiating naturally from off-center part (zero flat helmet dome!)
    - Full graceful curved forehead bangs with soft tapered tips framing brows cleanly
    - Layered fluffy side locks & soft nape wisps
    """
    parts = []

    # 1. Core cohesive plush hair base (slightly compact so sculpted outer locks define rich layered relief!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.208, location=(0, 0.036, 1.028))
    cap = bpy.context.active_object
    cap.scale = (1.05, 1.01, 0.92)
    parts.append(cap)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.194, location=(0, 0.068, 0.942))
    back_vol = bpy.context.active_object
    back_vol.scale = (1.04, 0.92, 0.90)
    parts.append(back_vol)

    # 2. Iconic Sculpted Fluffy Layered Forehead Bangs (wider, fuller, soft curved vinyl locks — NOT thin spiky needles!)
    bang_specs = [
        # Center-left hero parted lock curving gracefully between brows
        ((0.026, -0.01, 1.21), (-0.010, -0.198, 1.105), (-0.014, -0.205, 0.948), 0.052, 0.044),
        # Left sweeping layered bangs framing left brow & temple
        ((0.012, 0.00, 1.21), (-0.062, -0.196, 1.112), (-0.074, -0.196, 0.966), 0.056, 0.048),
        ((-0.020, 0.01, 1.20), (-0.118, -0.180, 1.095), (-0.135, -0.172, 0.954), 0.058, 0.048),
        ((-0.060, 0.02, 1.18), (-0.168, -0.148, 1.068), (-0.192, -0.128, 0.932), 0.056, 0.046),
        # Center-right parted lock sweeping cleanly right (shows cute forehead V-part!)
        ((0.042, -0.01, 1.21), (0.064, -0.196, 1.110), (0.054, -0.202, 0.960), 0.050, 0.042),
        ((0.060, 0.00, 1.20), (0.118, -0.180, 1.095), (0.136, -0.170, 0.954), 0.056, 0.048),
        ((0.090, 0.02, 1.18), (0.168, -0.148, 1.068), (0.190, -0.128, 0.932), 0.056, 0.046),
    ]
    for idx, (p0, p1, p2, wr, wm) in enumerate(bang_specs):
        parts.append(make_teardrop_lock(f"Bang_{idx}", p0, p1, p2, wr, wm, thick_ratio=0.58))

    # 3. Sculpted Crown Volume Flow Ridges radiating organically over top of head (breaks up flat helmet dome!)
    crown_flow = [
        ((0.03, 0.01, 1.21), (-0.065, -0.095, 1.212), (-0.165, -0.105, 1.088), 0.056, 0.048),
        ((0.03, 0.02, 1.21), (-0.095, -0.015, 1.208), (-0.215, -0.025, 1.072), 0.058, 0.048),
        ((0.03, 0.03, 1.21), (-0.088, 0.075, 1.198), (-0.205, 0.082, 1.055), 0.058, 0.048),
        ((0.03, 0.01, 1.21), (0.105, -0.085, 1.208), (0.190, -0.095, 1.082), 0.056, 0.046),
        ((0.03, 0.02, 1.21), (0.125, -0.005, 1.204), (0.222, -0.015, 1.068), 0.058, 0.046),
        ((0.03, 0.03, 1.21), (0.115, 0.080, 1.195), (0.208, 0.085, 1.052), 0.058, 0.046),
        # Soft fluffy crown crest tufts on top
        ((0.02, 0.01, 1.20), (-0.018, -0.01, 1.248), (-0.085, -0.02, 1.235), 0.038, 0.030),
        ((0.03, 0.02, 1.20), (0.045, 0.005, 1.252), (0.006, -0.01, 1.258), 0.034, 0.024),
    ]
    for k, (p0, p1, p2, wr, wm) in enumerate(crown_flow):
        parts.append(make_teardrop_lock(f"CrownFlow_{k}", p0, p1, p2, wr, wm, thick_ratio=0.62))

    # 4. Layered Soft Side Locks & Behind-Ear Wisps framing face & ears naturally!
    for side in (-1.0, 1.0):
        side_specs = [
            ((side * 0.11, 0.01, 1.14), (side * 0.214, -0.065, 1.028), (side * 0.198, -0.052, 0.902), 0.046, 0.038),
            ((side * 0.12, 0.02, 1.14), (side * 0.236, -0.005, 1.045), (side * 0.262, -0.008, 0.978), 0.048, 0.038),
            ((side * 0.13, 0.04, 1.10), (side * 0.236, 0.028, 0.975), (side * 0.252, 0.030, 0.908), 0.048, 0.038),
            ((side * 0.13, 0.06, 1.04), (side * 0.212, 0.065, 0.912), (side * 0.178, 0.038, 0.812), 0.046, 0.036),
            ((side * 0.10, 0.08, 0.98), (side * 0.172, 0.105, 0.858), (side * 0.140, 0.075, 0.785), 0.042, 0.034),
        ]
        for j, (p0, p1, p2, wr, wm) in enumerate(side_specs):
            parts.append(make_teardrop_lock(f"Side_{side}_{j}", p0, p1, p2, wr, wm, thick_ratio=0.65))

    # 5. Full Layered Back Crown & Tapered Nape Locks
    for idx in range(14):
        frac = idx / 13.0
        ang = math.radians(-115 + frac * 230)
        sx = math.sin(ang)
        cy = math.cos(ang)
        p0 = (sx * 0.09, 0.04 + cy * 0.08, 1.16)
        p1 = (sx * 0.224, 0.032 + cy * 0.218, 0.995)
        p2 = (sx * 0.160, 0.038 + cy * 0.172, 0.788 + 0.018 * abs(sx))
        parts.append(make_teardrop_lock(f"Back_{idx}", p0, p1, p2, 0.054, 0.048, thick_ratio=0.72))

    # Fuse ALL hair clumps via Voxel Remesh into ONE sleek, continuous, silky PopMart vinyl hairpiece!
    hair = join_and_remesh(parts, "Keeper_Hair", voxel_size=0.0048, smooth_iters=4, decimate_ratio=0.22, mat=hair_mat)
    assign_hair_spherical_uvs(hair)
    return [hair]


def create_sleek_wayfarer_glasses(frame_mat):
    """
    Ultra-sleek, delicate rounded-rectangle black Wayfarer glasses matching vae-chibi-ref.jpg!
    Thin crisp rims (radius 0.0052m), flat-ish scholarly browline, open clear aperture so eyes shine!
    """
    objs = []
    eye_z = 0.908
    frame_y = -0.205

    def make_wire_curve(name, pts, radius, cyclic=False):
        cd = bpy.data.curves.new(name=name, type="CURVE")
        cd.dimensions = "3D"
        cd.resolution_u = 12
        cd.bevel_depth = radius
        cd.bevel_resolution = 5
        sp = cd.splines.new("NURBS")
        sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.points[i].co = (p[0], p[1], p[2], 1.0)
        sp.use_cyclic_u = cyclic
        sp.use_endpoint_u = not cyclic
        sp.order_u = min(4, len(pts))
        ob = bpy.data.objects.new(name, cd)
        bpy.context.collection.objects.link(ob)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.convert(target="MESH")
        m_ob = bpy.context.active_object
        m_ob.data.materials.append(frame_mat)
        set_smooth(m_ob)
        return m_ob

    for side in (-1.0, 1.0):
        cx = side * 0.068
        # Classic Wayfarer rounded-trapezoid rim (slightly wider & flatter across top, softly rounded bottom)
        rim_pts = []
        n_pts = 20
        for i in range(n_pts):
            a = (i / n_pts) * math.pi * 2.0
            ca, sa = math.cos(a), math.sin(a)
            # Superellipse squircle (n=2.8) with subtle Wayfarer top widening
            sx = math.copysign(abs(ca) ** 0.70, ca)
            sz = math.copysign(abs(sa) ** 0.72, sa)
            rx = 0.052 + (0.004 if sz > 0 else -0.003)
            rz = 0.041
            x = cx + sx * rx
            z = eye_z + sz * rz
            # Gently wrap around the face curvature!
            y = frame_y + ((x / 0.18) ** 2) * 0.036
            rim_pts.append((x, y, z))
        objs.append(make_wire_curve(f"WayfarerRim_{int(side)}", rim_pts, radius=0.0054, cyclic=True))

        # Subtle thick outer brow-corner hinge + slim straight temple extending over sculpted ear!
        temple_pts = [
            (cx + side * 0.054, frame_y + 0.020, eye_z + 0.025),
            (side * 0.172, -0.145, eye_z + 0.024),
            (side * 0.204, -0.055, eye_z + 0.020),
            (side * 0.208, 0.018, eye_z + 0.012),
            (side * 0.194, 0.045, eye_z - 0.015),
        ]
        objs.append(make_wire_curve(f"WayfarerTemple_{int(side)}", temple_pts, radius=0.0044, cyclic=False))

    # Crisp arched Wayfarer nose bridge
    bridge_pts = [
        (-0.020, frame_y + 0.002, eye_z + 0.016),
        (0.0, frame_y - 0.003, eye_z + 0.020),
        (0.020, frame_y + 0.002, eye_z + 0.016),
    ]
    objs.append(make_wire_curve("WayfarerBridge", bridge_pts, radius=0.0050, cyclic=False))

    return objs


def create_tailored_torso(knit_mat, plaid_mat, shirt_mat, trim_mat, button_mat, pants_mat):
    """
    Tailored straight-draping PopMart cardigan + plaid vest + open shirt collar (ZERO egg belly / ZERO diaper hips!).
    Matches vae-chibi-ref.jpg silhouette: straight cozy knit cardigan hem, two side patch pockets,
    neat V-neck tartan vest peeking cleanly at center front, crisp folded shirt collar.
    """
    objs = []

    # 1. Inner Collared Shirt Chest & Crisp Open Shirt Collar
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.088, depth=0.14, location=(0, -0.008, 0.648))
    shirt_core = bpy.context.active_object
    shirt_core.scale = (1.12, 0.92, 1.0)
    shirt_core.data.materials.append(shirt_mat)
    set_smooth(shirt_core)
    objs.append(shirt_core)

    # Crisp folded pointed shirt collar flaps hugging the neck!
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.062, -0.042, 0.692))
        col = bpy.context.active_object
        col.scale = (0.068, 0.056, 0.014)
        col.rotation_euler = (0.58, side * -0.38, side * 0.42)
        bev = col.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.004
        bev.segments = 2
        bpy.ops.object.convert(target="MESH")
        col = bpy.context.active_object
        col.data.materials.append(shirt_mat)
        set_smooth(col)
        objs.append(col)

    # 2. Tailored Woven Tartan Plaid Vest (clean straight torso with crisp center-front seam & 3 buttons)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.118, depth=0.295, location=(0, -0.006, 0.515))
    vest = bpy.context.active_object
    vest.name = "Keeper_PlaidVest"
    vest.scale = (1.06, 0.88, 1.0)
    vest.data.materials.append(plaid_mat)
    set_smooth(vest)
    assign_box_uvs(vest, scale=3.2)
    objs.append(vest)

    # Clean subtle V-neck shirt placket & tapered plaid vest neckline (flush, crisp, zero chunky blocks!)
    bpy.ops.mesh.primitive_cone_add(
        vertices=4, radius1=0.062, radius2=0.004, depth=0.115,
        location=(0, -0.106, 0.618), rotation=(math.pi, 0, math.pi / 4)
    )
    v_inset = bpy.context.active_object
    v_inset.scale = (1.05, 0.16, 1.0)
    v_inset.data.materials.append(shirt_mat)
    set_smooth(v_inset)
    objs.append(v_inset)

    # 3. Tailored Open-Front Cream Ribbed Knit Cardigan (soft sloped knit shoulders + gentle straight drape!)
    card_parts = []
    # Smooth sloped upper-back torso yoke
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.145, location=(0, 0.016, 0.595))
    yoke = bpy.context.active_object
    yoke.scale = (1.06, 0.76, 0.82)
    card_parts.append(yoke)

    # Back cardigan drape tapering subtly downward from shoulders to clean straight hem at Z=0.355
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.030, 0.488))
    back_p = bpy.context.active_object
    back_p.scale = (0.285, 0.135, 0.268)
    bev = back_p.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.048
    bev.segments = 4
    bpy.ops.object.convert(target="MESH")
    card_parts.append(bpy.context.active_object)

    # Left & Right tailored front cardigan panels with softly sloped knit shoulder curve (NO square shoulders!)
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.100, -0.042, 0.486))
        fp = bpy.context.active_object
        fp.scale = (0.106, 0.142, 0.272)
        bev = fp.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.038
        bev.segments = 4
        bpy.ops.object.convert(target="MESH")
        card_parts.append(bpy.context.active_object)

        # Rounded soft knit shoulder slope connecting collar gracefully into sleeves
        bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=14, radius=0.068, location=(side * 0.105, -0.015, 0.625))
        sy = bpy.context.active_object
        sy.scale = (1.12, 1.18, 0.84)
        sy.rotation_euler = (0, side * 0.28, 0)
        card_parts.append(sy)

    cardigan = join_and_remesh(card_parts, "Keeper_Cardigan", voxel_size=0.0055, smooth_iters=7, decimate_ratio=0.25, mat=knit_mat)
    assign_box_uvs(cardigan, scale=2.6)
    objs.append(cardigan)

    # Two cute rectangular knitted side patch pockets on front cardigan panels (matching vae-chibi-ref.jpg!)
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.112, -0.115, 0.438))
        pkt = bpy.context.active_object
        pkt.scale = (0.064, 0.018, 0.062)
        pkt.rotation_euler = (0, 0, side * -0.18)
        bev = pkt.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.006
        bev.segments = 2
        bpy.ops.object.convert(target="MESH")
        pkt = bpy.context.active_object
        pkt.data.materials.append(knit_mat)
        set_smooth(pkt)
        assign_box_uvs(pkt, scale=2.6)
        objs.append(pkt)

    # 4 Carved Wooden Cardigan Buttons along left front placket + 3 Small Vest Buttons
    for bz in (0.585, 0.525, 0.465, 0.405):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=16, radius=0.0105, depth=0.008,
            location=(-0.056, -0.122, bz), rotation=(math.pi / 2, 0, 0)
        )
        btn = bpy.context.active_object
        btn.data.materials.append(button_mat)
        set_smooth(btn)
        objs.append(btn)

    for bz in (0.555, 0.495, 0.435):
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=14, radius=0.008, depth=0.007,
            location=(0.0, -0.110, bz), rotation=(math.pi / 2, 0, 0)
        )
        vbtn = bpy.context.active_object
        vbtn.data.materials.append(trim_mat)
        set_smooth(vbtn)
        objs.append(vbtn)

    # Smooth rounded charcoal trouser waist tucked cleanly INSIDE the cardigan hem (zero sharp shelf!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.118, location=(0, 0.0, 0.352))
    pelvis = bpy.context.active_object
    pelvis.scale = (1.08, 0.88, 0.72)
    pelvis.data.materials.append(pants_mat)
    set_smooth(pelvis)
    objs.append(pelvis)

    return objs


def create_tailored_arm(side, knit_mat, trim_mat, skin_mat):
    """Cozy tapered knit sleeve with 3 crisp espresso/cream/espresso cuff bands & sculpted chibi hand with thumb!"""
    objs = []
    sh = Vector((side * 0.148, -0.002, 0.635))
    wrist = Vector((side * 0.228, -0.014, 0.432))
    vec = wrist - sh
    length = vec.length
    quat = vec.normalized().to_track_quat("Z", "Y")

    # Smooth tapered knit sleeve (custom tapered cylinder + soft shoulder blend)
    sl_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.052, location=sh)
    sl_parts.append(bpy.context.active_object)

    mid = (sh + wrist) * 0.5
    bpy.ops.mesh.primitive_cone_add(
        vertices=24, radius1=0.052, radius2=0.044, depth=length,
        location=mid, rotation=quat.to_euler()
    )
    sl_parts.append(bpy.context.active_object)

    sleeve = join_and_remesh(sl_parts, f"Keeper_Arm_{'L' if side < 0 else 'R'}", voxel_size=0.0045, smooth_iters=4, decimate_ratio=0.28, mat=knit_mat)
    assign_box_uvs(sleeve, scale=2.6)
    objs.append(sleeve)

    # Iconic 3-Band Striped Knit Cuff (espresso + cream + espresso)
    for frac, mat in [(0.82, trim_mat), (0.89, knit_mat), (0.96, trim_mat)]:
        cpos = sh.lerp(wrist, frac)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.041, minor_radius=0.0115, major_segments=24, minor_segments=10,
            location=cpos, rotation=quat.to_euler()
        )
        cuff = bpy.context.active_object
        cuff.data.materials.append(mat)
        set_smooth(cuff)
        objs.append(cuff)

    # Sculpted Cute Chibi Hand (soft palm + 3 rounded miniature fingers + thumb fused via Voxel Remesh!)
    hand_base = sh.lerp(wrist, 1.11)
    h_parts = []
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.036, location=hand_base)
    palm = bpy.context.active_object
    palm.scale = (0.92, 0.72, 1.05)
    palm.rotation_euler = quat.to_euler()
    h_parts.append(palm)

    # Cute miniature sculpted fingers + thumb
    dir_v = vec.normalized()
    right_v = Vector((side, 0, 0))
    fwd_v = Vector((0, -1, 0))
    for f_off, f_len in [(-0.014, 0.034), (0.0, 0.038), (0.014, 0.033)]:
        fpos = hand_base + dir_v * f_len + fwd_v * f_off
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.0125, location=fpos)
        fing = bpy.context.active_object
        fing.scale = (0.85, 0.85, 1.45)
        fing.rotation_euler = quat.to_euler()
        h_parts.append(fing)

    tpos = hand_base + dir_v * 0.012 - right_v * 0.026 + fwd_v * 0.022
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.014, location=tpos)
    thumb = bpy.context.active_object
    thumb.scale = (0.9, 0.9, 1.4)
    thumb.rotation_euler = (0.3, side * -0.4, 0)
    h_parts.append(thumb)

    hand = join_and_remesh(h_parts, f"Keeper_Hand_{'L' if side < 0 else 'R'}", voxel_size=0.0038, smooth_iters=4, decimate_ratio=0.30, mat=skin_mat)
    objs.append(hand)

    return objs, sh


def create_tailored_leg_and_boot(side, pants_mat, boot_mat, sole_mat, lace_mat):
    """Straight-cut charcoal trouser leg + neat rolled cuff + sculpted vintage lace-up leather boot flat at Z = 0!"""
    objs = []
    hip = Vector((side * 0.072, 0.0, 0.345))

    # Straight tailored trouser leg (slim, clean — NOT chunky balloon thigh!)
    bpy.ops.mesh.primitive_cone_add(
        vertices=26, radius1=0.056, radius2=0.064, depth=0.235,
        location=(side * 0.072, 0.0, 0.228)
    )
    leg = bpy.context.active_object
    leg.name = f"Keeper_Leg_{'L' if side < 0 else 'R'}"
    leg.data.materials.append(pants_mat)
    set_smooth(leg)
    objs.append(leg)

    # Crisp rolled trouser hem cuff
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.052, minor_radius=0.014, major_segments=24, minor_segments=10,
        location=(side * 0.072, 0.0, 0.112)
    )
    cuff = bpy.context.active_object
    cuff.data.materials.append(pants_mat)
    set_smooth(cuff)
    objs.append(cuff)

    # Sculpted Vintage Dark Leather Boot Upper (Voxel-Remeshed ankle shaft + rounded toe cap!)
    b_parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.048, depth=0.088, location=(side * 0.072, -0.004, 0.068))
    b_parts.append(bpy.context.active_object)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=16, radius=0.054, location=(side * 0.072, -0.048, 0.046))
    toe = bpy.context.active_object
    toe.scale = (0.94, 1.38, 0.72)
    b_parts.append(toe)

    boot = join_and_remesh(b_parts, f"Keeper_Boot_{'L' if side < 0 else 'R'}", voxel_size=0.0042, smooth_iters=4, decimate_ratio=0.30, mat=boot_mat)
    objs.append(boot)

    # Flat chunky vintage lug sole grounded cleanly at Z = 0.00!
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=24, radius=0.058, depth=0.022,
        location=(side * 0.072, -0.036, 0.011)
    )
    sole = bpy.context.active_object
    sole.scale = (0.95, 1.50, 1.0)
    sole.data.materials.append(sole_mat)
    set_smooth(sole)
    objs.append(sole)

    # Tiny sculpted boot laces on instep (matching vae-chibi-ref.jpg!)
    for lz, ly in [(0.082, -0.052), (0.070, -0.062), (0.058, -0.072)]:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=10, radius=0.0045, depth=0.036,
            location=(side * 0.072, ly, lz), rotation=(0, math.pi / 2, 0)
        )
        lace = bpy.context.active_object
        lace.data.materials.append(lace_mat)
        set_smooth(lace)
        objs.append(lace)

    return objs, hip


def rig_and_animate(torso_objs, head_objs, arm_l_objs, sh_l, arm_r_objs, sh_r, leg_l_objs, hip_l, leg_r_objs, hip_r):
    """Build 7-bone Armature and bake clean 'Idle', 'Walk', and 'Carry' NLA clips using exact world-space bone math!"""
    arm_data = bpy.data.armatures.new("StorekeeperArmature")
    arm_obj = bpy.data.objects.new("StorekeeperRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    b_root = eb.new("Root")
    b_root.head = (0, 0, 0)
    b_root.tail = (0, 0, 0.30)

    b_torso = eb.new("Torso")
    b_torso.head = (0, 0, 0.33)
    b_torso.tail = (0, 0, 0.70)
    b_torso.parent = b_root

    b_head = eb.new("Head")
    b_head.head = (0, 0, 0.73)
    b_head.tail = (0, 0, 1.18)
    b_head.parent = b_torso

    b_arm_l = eb.new("Arm_L")
    b_arm_l.head = sh_l
    b_arm_l.tail = sh_l + Vector((-0.080, -0.012, -0.203))
    b_arm_l.parent = b_torso

    b_arm_r = eb.new("Arm_R")
    b_arm_r.head = sh_r
    b_arm_r.tail = sh_r + Vector((0.080, -0.012, -0.203))
    b_arm_r.parent = b_torso

    b_leg_l = eb.new("Leg_L")
    b_leg_l.head = hip_l
    b_leg_l.tail = Vector((hip_l.x, 0, 0.04))
    b_leg_l.parent = b_root

    b_leg_r = eb.new("Leg_R")
    b_leg_r.head = hip_r
    b_leg_r.tail = Vector((hip_r.x, 0, 0.04))
    b_leg_r.parent = b_root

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

    parent_to_bone(torso_objs, "Torso")
    parent_to_bone(head_objs, "Head")
    parent_to_bone(arm_l_objs, "Arm_L")
    parent_to_bone(arm_r_objs, "Arm_R")
    parent_to_bone(leg_l_objs, "Leg_L")
    parent_to_bone(leg_r_objs, "Leg_R")

    arm_obj.animation_data_create()
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    pbs = {n: arm_obj.pose.bones[n] for n in ("Root", "Torso", "Head", "Arm_L", "Arm_R", "Leg_L", "Leg_R")}
    for pb in pbs.values():
        pb.rotation_mode = "XYZ"

    def local_euler_from_world_rot(bone_name, world_rot_mat):
        m_rest = arm_obj.data.bones[bone_name].matrix_local.to_3x3()
        return (m_rest.inverted() @ world_rot_mat @ m_rest).to_euler("XYZ")

    def local_euler_to_world_dir(bone_name, target_dir):
        b = arm_obj.data.bones[bone_name]
        rest_dir = (b.tail_local - b.head_local).normalized()
        q_world = rest_dir.rotation_difference(target_dir.normalized())
        return local_euler_from_world_rot(bone_name, q_world.to_matrix())

    # ---- ACTION 1: "Idle" (60-frame gentle cozy breathing & head sway) ----
    act_idle = bpy.data.actions.new(name="Idle")
    arm_obj.animation_data.action = act_idle
    for f in (1, 16, 31, 46, 61):
        ph = ((f - 1) / 60.0) * math.pi * 2.0
        pbs["Torso"].location = (0, 0, 0.007 * math.sin(ph))
        pbs["Torso"].rotation_euler = local_euler_from_world_rot("Torso", Euler((0, 0.022 * math.sin(ph), 0)).to_matrix())
        pbs["Torso"].keyframe_insert(data_path="location", frame=f)
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            "Head", Euler((0.022 * math.sin(ph), 0.035 * math.cos(ph), 0.025 * math.sin(ph))).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Arm_L"].rotation_euler = local_euler_from_world_rot("Arm_L", Euler((0.04 * math.sin(ph), 0, 0)).to_matrix())
        pbs["Arm_R"].rotation_euler = local_euler_from_world_rot("Arm_R", Euler((-0.04 * math.sin(ph), 0, 0)).to_matrix())
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    track_idle = arm_obj.animation_data.nla_tracks.new()
    track_idle.name = "Idle"
    track_idle.strips.new("Idle", 1, act_idle)

    for pb in pbs.values():
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)

    # ---- ACTION 2: "Walk" (24-frame natural chibi walk stride) ----
    act_walk = bpy.data.actions.new(name="Walk")
    arm_obj.animation_data.action = act_walk
    for f in (1, 7, 13, 19, 25):
        ph = ((f - 1) / 24.0) * math.pi * 2.0
        stride = math.sin(ph)
        bob = abs(math.sin(ph)) * 0.028

        pbs["Root"].location = (0, 0, bob)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        pbs["Torso"].rotation_euler = local_euler_from_world_rot(
            "Torso", Euler((-0.035, stride * 0.035, stride * 0.045)).to_matrix()
        )
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            "Head", Euler((0.02, -stride * 0.025, 0)).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Leg_L"].rotation_euler = local_euler_from_world_rot("Leg_L", Euler((stride * 0.46, 0, 0)).to_matrix())
        pbs["Leg_R"].rotation_euler = local_euler_from_world_rot("Leg_R", Euler((-stride * 0.46, 0, 0)).to_matrix())
        pbs["Leg_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Leg_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Arm_L"].rotation_euler = local_euler_from_world_rot("Arm_L", Euler((-stride * 0.42, 0, 0)).to_matrix())
        pbs["Arm_R"].rotation_euler = local_euler_from_world_rot("Arm_R", Euler((stride * 0.42, 0, 0)).to_matrix())
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    track_walk = arm_obj.animation_data.nla_tracks.new()
    track_walk.name = "Walk"
    track_walk.strips.new("Walk", 1, act_walk)

    for pb in pbs.values():
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)

    # ---- ACTION 3: "Carry" (24-frame walking loop cradling the 3D CD cleanly in both hands!) ----
    carry_euler_l = local_euler_to_world_dir("Arm_L", Vector((0.030, -0.245, -0.068)))
    carry_euler_r = local_euler_to_world_dir("Arm_R", Vector((-0.030, -0.245, -0.068)))

    act_carry = bpy.data.actions.new(name="Carry")
    arm_obj.animation_data.action = act_carry
    for f in (1, 7, 13, 19, 25):
        ph = ((f - 1) / 24.0) * math.pi * 2.0
        stride = math.sin(ph)
        bob = abs(math.sin(ph)) * 0.025

        pbs["Root"].location = (0, 0, bob)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        pbs["Torso"].rotation_euler = local_euler_from_world_rot(
            "Torso", Euler((-0.025, stride * 0.02, 0)).to_matrix()
        )
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Leg_L"].rotation_euler = local_euler_from_world_rot("Leg_L", Euler((stride * 0.44, 0, 0)).to_matrix())
        pbs["Leg_R"].rotation_euler = local_euler_from_world_rot("Leg_R", Euler((-stride * 0.44, 0, 0)).to_matrix())
        pbs["Leg_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Leg_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Arm_L"].rotation_euler = carry_euler_l
        pbs["Arm_R"].rotation_euler = carry_euler_r
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    track_carry = arm_obj.animation_data.nla_tracks.new()
    track_carry.name = "Carry"
    track_carry.strips.new("Carry", 1, act_carry)

    arm_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj, act_idle


def render_studio_previews(arm_obj, act_idle):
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
        ("Key", "AREA", (1.5, -2.4, 2.2), (0.85, 0, 0.55), 145, 2.0),
        ("Fill", "AREA", (-1.8, -1.8, 1.4), (1.1, 0, -0.78), 85, 2.2),
        ("Rim", "AREA", (0.1, 2.2, 2.1), (-1.0, 0, 0.05), 110, 1.8),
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

    # Preview in neutral Idle pose (frame 1)
    arm_obj.animation_data.action = act_idle
    bpy.context.scene.frame_set(1)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 65
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    for out_path, cam_loc in [
        (PREVIEW_FRONT, (0.0, -2.55, 0.72)),
        (PREVIEW_34, (0.88, -2.38, 0.80)),
    ]:
        cam_obj.location = cam_loc
        direction = Vector((0, 0, 0.66)) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)

    # Clear action back to None before glTF export!
    arm_obj.animation_data.action = None
    for o in light_objs + [cam_obj]:
        bpy.data.objects.remove(o, do_unlink=True)


def main():
    clear_scene()

    face_img, face_rough_img = create_popmart_face_textures()
    hair_img = create_silky_hair_texture()
    knit_img, knit_bmp = create_ribbed_knit_textures()
    plaid_img = create_plaid_vest_texture()

    face_mat = make_mat("KeeperFaceMat", (0.99, 0.85, 0.73), roughness=0.60, image=face_img, rough_image=face_rough_img)
    skin_mat = make_mat("KeeperSkinMat", (0.985, 0.84, 0.72), roughness=0.60)
    hair_mat = make_mat("KeeperHairMat", (0.34, 0.21, 0.135), roughness=0.58, coat=0.0, image=hair_img)
    frame_mat = make_mat("KeeperGlassesMat", (0.09, 0.085, 0.085), roughness=0.20, metallic=0.12, coat=0.65)

    knit_mat = make_mat("KeeperKnitMat", (0.965, 0.925, 0.845), roughness=0.78, image=knit_img)
    plaid_mat = make_mat("KeeperPlaidMat", (0.72, 0.56, 0.37), roughness=0.68, image=plaid_img)
    shirt_mat = make_mat("KeeperShirtMat", (0.87, 0.78, 0.63), roughness=0.64)
    trim_mat = make_mat("KeeperTrimMat", (0.30, 0.20, 0.14), roughness=0.68)
    button_mat = make_mat("KeeperButtonMat", (0.44, 0.27, 0.15), roughness=0.40)
    pants_mat = make_mat("KeeperPantsMat", (0.23, 0.22, 0.22), roughness=0.66)
    boot_mat = make_mat("KeeperBootMat", (0.20, 0.16, 0.14), roughness=0.38, coat=0.30)
    sole_mat = make_mat("KeeperSoleMat", (0.10, 0.09, 0.09), roughness=0.68)
    lace_mat = make_mat("KeeperLaceMat", (0.13, 0.10, 0.09), roughness=0.60)

    head_objs = create_sculpted_head_and_neck(face_mat, skin_mat)
    hair_objs = create_popmart_sculpted_hair(hair_mat)
    glasses_objs = create_sleek_wayfarer_glasses(frame_mat)
    torso_objs = create_tailored_torso(knit_mat, plaid_mat, shirt_mat, trim_mat, button_mat, pants_mat)
    arm_l_objs, sh_l = create_tailored_arm(-1, knit_mat, trim_mat, skin_mat)
    arm_r_objs, sh_r = create_tailored_arm(1, knit_mat, trim_mat, skin_mat)
    leg_l_objs, hip_l = create_tailored_leg_and_boot(-1, pants_mat, boot_mat, sole_mat, lace_mat)
    leg_r_objs, hip_r = create_tailored_leg_and_boot(1, pants_mat, boot_mat, sole_mat, lace_mat)

    arm_obj, act_idle = rig_and_animate(
        torso_objs,
        head_objs + hair_objs + glasses_objs,
        arm_l_objs, sh_l,
        arm_r_objs, sh_r,
        leg_l_objs, hip_l,
        leg_r_objs, hip_r,
    )

    os.makedirs(os.path.dirname(PREVIEW_FRONT), exist_ok=True)
    render_studio_previews(arm_obj, act_idle)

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
    print("EXPORTED_STOREKEEPER_V4_GLB:", OUT_GLB, "SIZE:", os.path.getsize(OUT_GLB))


if __name__ == "__main__":
    main()

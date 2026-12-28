"""
Precision Analytical Skinning & Animation Rig for the user's PopMart GLB models in Blender 5.3.1!
- Preserves 100% of original mesh geometry, UVs, normals, and PBR textures (ZERO remove_doubles / UV loss!)
- Computes silky-smooth anatomical vertex weights per region:
    * Storekeeper: 100% rigid Head/Glasses (zero facial distortion!), smooth knit shoulder arm bend,
      smooth hip/trouser walk stride, baking 'Idle', 'Walk', and 'Carry' (holding 3D CD forward!)
    * Gromit: Smooth collar-neck head tilt, perky ear-base twitch, cute tail wag, flat grounded paws
- Renders Walk / Carry / Tilt verification PNGs so we visually confirm ZERO skinning artifacts!
"""
import math
import os
import bpy
from mathutils import Euler, Vector

USER_KEEPER = r"d:\code\vae-nook\assets-backup\20261228135345_70f742fe.glb"
USER_GROMIT = r"d:\code\vae-nook\assets-backup\20261228161934_f39cedba.glb"
if not os.path.exists(USER_KEEPER):
    USER_KEEPER = r"d:\code\vae-nook\public\models\20261228135345_70f742fe.glb"
if not os.path.exists(USER_GROMIT):
    USER_GROMIT = r"d:\code\vae-nook\assets-backup\20261228134837_a02b4bd6.glb"
OUT_KEEPER = r"d:\code\vae-nook\public\models\storekeeper.glb"
OUT_GROMIT = r"d:\code\vae-nook\public\models\gromit.glb"
SCRATCH = r"C:\Users\10516\.gemini\antigravity\brain\ba8a427e-b083-4f19-a0ff-ae629c281375\scratch"


def smoothstep(edge0, edge1, x):
    if edge1 == edge0:
        return 1.0 if x >= edge1 else 0.0
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def local_euler_from_world_rot(arm_obj, bone_name, world_rot_mat):
    m_rest = arm_obj.data.bones[bone_name].matrix_local.to_3x3()
    return (m_rest.inverted() @ world_rot_mat @ m_rest).to_euler("XYZ")


def local_euler_to_world_dir(arm_obj, bone_name, target_dir):
    b = arm_obj.data.bones[bone_name]
    rest_dir = (b.tail_local - b.head_local).normalized()
    q_world = rest_dir.rotation_difference(target_dir.normalized())
    return local_euler_from_world_rot(arm_obj, bone_name, q_world.to_matrix())


def setup_studio(center, max_dim):
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("StudioW")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.93, 0.93, 0.95, 1.0)
    bg.inputs["Strength"].default_value = 0.95

    objs = []
    for name, loc, energy in [
        ("K", center + Vector((max_dim * 1.4, -max_dim * 2.0, max_dim * 1.6)), 65 * max_dim * max_dim),
        ("F", center + Vector((-max_dim * 1.6, -max_dim * 1.5, max_dim * 1.0)), 38 * max_dim * max_dim),
        ("R", center + Vector((0, max_dim * 2.0, max_dim * 1.5)), 48 * max_dim * max_dim),
    ]:
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy
        ld.size = max_dim * 1.5
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (center - loc).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lo)
        objs.append(lo)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 55
    co = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(co)
    scene.camera = co
    objs.append(co)
    return co, objs


def bind_weights(mesh_obj, arm_obj, weight_fn):
    """Attach Armature modifier & populate normalized vertex groups analytically (100% reliable!)."""
    mesh_obj.parent = arm_obj
    mesh_obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    groups = {}
    for b in arm_obj.data.bones:
        groups[b.name] = mesh_obj.vertex_groups.new(name=b.name)

    mw = mesh_obj.matrix_world
    for v in mesh_obj.data.vertices:
        p = mw @ v.co
        wdict = weight_fn(p)
        total = sum(val for val in wdict.values() if val > 1e-4)
        if total <= 1e-6:
            groups["Root"].add([v.index], 1.0, "REPLACE")
        else:
            for bname, val in wdict.items():
                if val > 1e-4:
                    groups[bname].add([v.index], val / total, "REPLACE")


def rig_storekeeper():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=USER_KEEPER)

    mesh_obj = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Exact chibi Armature matching 20261228135345_70f742fe.glb (H=1.142, X in [-0.339, 0.339])
    arm_data = bpy.data.armatures.new("StorekeeperArmature")
    arm_obj = bpy.data.objects.new("StorekeeperRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    b_root = eb.new("Root")
    b_root.head = (0.0, 0.0, 0.31)
    b_root.tail = (0.0, 0.0, 0.42)

    b_torso = eb.new("Torso")
    b_torso.head = (0.0, 0.0, 0.42)
    b_torso.tail = (0.0, 0.0, 0.62)
    b_torso.parent = b_root

    b_head = eb.new("Head")
    b_head.head = (0.0, 0.0, 0.635)
    b_head.tail = (0.0, 0.0, 1.08)
    b_head.parent = b_torso

    # Shoulder pivots tucked cleanly at cardigan shoulder seams (X = +/-0.125, Z = 0.565)
    b_arm_l = eb.new("Arm_L")
    b_arm_l.head = (-0.125, 0.004, 0.565)
    b_arm_l.tail = (-0.305, 0.004, 0.365)
    b_arm_l.parent = b_torso

    b_arm_r = eb.new("Arm_R")
    b_arm_r.head = (0.125, 0.004, 0.565)
    b_arm_r.tail = (0.305, 0.004, 0.365)
    b_arm_r.parent = b_torso

    b_leg_l = eb.new("Leg_L")
    b_leg_l.head = (-0.078, 0.0, 0.325)
    b_leg_l.tail = (-0.082, 0.0, 0.04)
    b_leg_l.parent = b_root

    b_leg_r = eb.new("Leg_R")
    b_leg_r.head = (0.078, 0.0, 0.325)
    b_leg_r.tail = (0.082, 0.0, 0.04)
    b_leg_r.parent = b_root

    bpy.ops.object.mode_set(mode="OBJECT")

    def keeper_weights(p):
        x, y, z = p.x, p.y, p.z
        # 1. Head & Glasses: 100% rigid above Z=0.655, smooth neck blend across [0.605, 0.655]
        w_head = smoothstep(0.605, 0.655, z)
        if w_head >= 0.999:
            return {"Head": 1.0}

        # 2. Legs below hip/cardigan hem (Z < 0.335), smoothly blended across Z in [0.275, 0.345]
        leg_zone = 1.0 - smoothstep(0.275, 0.345, z)
        # Keep hands (|x| > 0.165) strictly excluded from legs!
        leg_x_mask = 1.0 - smoothstep(0.145, 0.175, abs(x))
        leg_w = leg_zone * leg_x_mask
        w_leg_l = leg_w * smoothstep(0.012, -0.016, x)
        w_leg_r = leg_w * smoothstep(-0.012, 0.016, x)

        # 3. Arms in A-pose: exact diagonal armpit-to-sleeve boundary so cardigan bottom hem NEVER gets pulled!
        # At shoulder z=0.56 -> |x|=0.128; at mid-torso z=0.45 -> |x|=0.176; at cardigan hem z=0.35 -> |x|=0.218!
        seam_x = 0.128 + max(0.0, 0.56 - z) * 0.43
        arm_z_mask = (1.0 - w_head) * smoothstep(0.24, 0.30, z)
        w_arm_l = arm_z_mask * smoothstep(-seam_x + 0.012, -seam_x - 0.036, x)
        w_arm_r = arm_z_mask * smoothstep(seam_x - 0.012, seam_x + 0.036, x)

        # 4. Remaining torso / pelvis core
        used = w_head + w_leg_l + w_leg_r + w_arm_l + w_arm_r
        rem = max(0.0, 1.0 - used)
        torso_split = smoothstep(0.32, 0.44, z)
        w_torso = rem * torso_split
        w_root = rem * (1.0 - torso_split)

        return {
            "Head": w_head,
            "Torso": w_torso,
            "Root": w_root,
            "Arm_L": w_arm_l,
            "Arm_R": w_arm_r,
            "Leg_L": w_leg_l,
            "Leg_R": w_leg_r,
        }

    bind_weights(mesh_obj, arm_obj, keeper_weights)

    # Bake 3 clean NLA animations: Idle, Walk, Carry
    arm_obj.animation_data_create()
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    pbs = {n: arm_obj.pose.bones[n] for n in ("Root", "Torso", "Head", "Arm_L", "Arm_R", "Leg_L", "Leg_R")}
    for pb in pbs.values():
        pb.rotation_mode = "XYZ"

    # ---- ACTION 1: "Idle" (60-frame calm cozy breathing & gently relaxed arms!) ----
    act_idle = bpy.data.actions.new(name="Idle")
    arm_obj.animation_data.action = act_idle
    for f in (1, 16, 31, 46, 61):
        ph = ((f - 1) / 60.0) * math.pi * 2.0
        # Root points straight +Z world -> local +Y is world +Z (vertical breathing!)
        pbs["Root"].location = (0, 0.004 * math.sin(ph), 0)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        pbs["Torso"].rotation_euler = local_euler_from_world_rot(arm_obj, "Torso", Euler((0, 0.02 * math.sin(ph), 0)).to_matrix())
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Head", Euler((0.022 * math.sin(ph), 0.032 * math.cos(ph), 0.028 * math.sin(ph))).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Gently lower A-pose arms closer to cozy sides while breathing!
        pbs["Arm_L"].rotation_euler = local_euler_to_world_dir(arm_obj, "Arm_L", Vector((-0.115, -0.01 + 0.01 * math.sin(ph), -0.22)))
        pbs["Arm_R"].rotation_euler = local_euler_to_world_dir(arm_obj, "Arm_R", Vector((0.115, -0.01 - 0.01 * math.sin(ph), -0.22)))
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    t_idle = arm_obj.animation_data.nla_tracks.new()
    t_idle.name = "Idle"
    t_idle.strips.new("Idle", 1, act_idle)

    for pb in pbs.values():
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)

    # ---- ACTION 2: "Walk" (24-frame lively natural chibi walk stride!) ----
    act_walk = bpy.data.actions.new(name="Walk")
    arm_obj.animation_data.action = act_walk
    for f in (1, 7, 13, 19, 25):
        ph = ((f - 1) / 24.0) * math.pi * 2.0
        stride = math.sin(ph)
        bob = abs(math.sin(ph)) * 0.018

        pbs["Root"].location = (0, bob, 0)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        pbs["Torso"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Torso", Euler((-0.028, stride * 0.028, stride * 0.045)).to_matrix()
        )
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Head", Euler((0.02, -stride * 0.022, 0)).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Leg_L"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_L", Euler((stride * 0.34, 0, 0)).to_matrix())
        pbs["Leg_R"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_R", Euler((-stride * 0.34, 0, 0)).to_matrix())
        pbs["Leg_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Leg_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Arm_L"].rotation_euler = local_euler_to_world_dir(arm_obj, "Arm_L", Vector((-0.12, -0.01 - stride * 0.085, -0.215)))
        pbs["Arm_R"].rotation_euler = local_euler_to_world_dir(arm_obj, "Arm_R", Vector((0.12, -0.01 + stride * 0.085, -0.215)))
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    t_walk = arm_obj.animation_data.nla_tracks.new()
    t_walk.name = "Walk"
    t_walk.strips.new("Walk", 1, act_walk)

    for pb in pbs.values():
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)

    # ---- ACTION 3: "Carry" (24-frame walking loop with BOTH arms opened cleanly wide to cradle the 0.22m 3D CD edges with ZERO clipping!) ----
    # Open shoulders slightly outward so palms & thumbs cradle the outer edges of a 0.21m 3D CD case with ZERO clipping!
    carry_l = local_euler_to_world_dir(arm_obj, "Arm_L", Vector((-0.030, -0.225, -0.052)))
    carry_r = local_euler_to_world_dir(arm_obj, "Arm_R", Vector((0.030, -0.225, -0.052)))

    act_carry = bpy.data.actions.new(name="Carry")
    arm_obj.animation_data.action = act_carry
    for f in (1, 7, 13, 19, 25):
        ph = ((f - 1) / 24.0) * math.pi * 2.0
        stride = math.sin(ph)
        # Keep vertical bob subtle (0.008m) so the held CD stays rock-steady cradled between both hands!
        bob = abs(math.sin(ph)) * 0.008

        pbs["Root"].location = (0, bob, 0)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        pbs["Torso"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Torso", Euler((-0.015, stride * 0.012, 0)).to_matrix()
        )
        pbs["Torso"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Leg_L"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_L", Euler((stride * 0.32, 0, 0)).to_matrix())
        pbs["Leg_R"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_R", Euler((-stride * 0.32, 0, 0)).to_matrix())
        pbs["Leg_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Leg_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Arm_L"].rotation_euler = carry_l
        pbs["Arm_R"].rotation_euler = carry_r
        pbs["Arm_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Arm_R"].keyframe_insert(data_path="rotation_euler", frame=f)

    t_carry = arm_obj.animation_data.nla_tracks.new()
    t_carry.name = "Carry"
    t_carry.strips.new("Carry", 1, act_carry)

    bpy.ops.object.mode_set(mode="OBJECT")

    cam, studio_objs = setup_studio(Vector((0, 0, 0.57)), 1.15)
    cam.location = Vector((0.88, -2.05, 0.80))
    cam.rotation_euler = (Vector((0, 0, 0.56)) - cam.location).to_track_quat("-Z", "Y").to_euler()

    arm_obj.animation_data.action = act_walk
    bpy.context.scene.frame_set(7)
    bpy.context.scene.render.filepath = os.path.join(SCRATCH, "rigged_keeper_walk.png")
    bpy.ops.render.render(write_still=True)

    # Compute exact rest-pose bounding box so Blender ref CD maps 1:1 to Three.js CustomGlbStorekeeperMesh!
    arm_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    pts = [mesh_obj.matrix_world @ v.co for v in mesh_obj.data.vertices]
    min_x, max_x = min(p.x for p in pts), max(p.x for p in pts)
    min_y, max_y = min(p.y for p in pts), max(p.y for p in pts)
    min_z, max_z = min(p.z for p in pts), max(p.z for p in pts)
    s_3js = 1.28 / (max_z - min_z)
    cx_bl = 0.5 * (min_x + max_x)
    cy_bl = 0.5 * (min_y + max_y)

    # Place reference CD cleanly cradled between palms (0.21m square in Three.js -> 0.21/s_3js in Blender)
    cd_size_3js = 0.21
    cd_thick_3js = 0.022
    cd_bl = Vector((cx_bl, -0.278, 0.520))
    cd_3js_y = (cd_bl.z - min_z) * s_3js
    cd_3js_z = -(cd_bl.y - cy_bl) * s_3js
    print(f"EXACT THREE.JS CD COORDS: pos=[0, {cd_3js_y:.4f}, {cd_3js_z:.4f}], size=[{cd_size_3js}, {cd_size_3js}, {cd_thick_3js}], s={s_3js:.4f}, cy_bl={cy_bl:.4f}, min_z={min_z:.4f}")

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=cd_bl, rotation=(0.18, 0.0, 0.0))
    cd_ref = bpy.context.active_object
    cd_ref.scale = (cd_size_3js / s_3js, cd_thick_3js / s_3js, cd_size_3js / s_3js)
    cd_mat = bpy.data.materials.new("CdRefMat")
    cd_mat.diffuse_color = (0.18, 0.25, 0.42, 1.0)
    cd_ref.data.materials.append(cd_mat)
    studio_objs.append(cd_ref)

    arm_obj.animation_data.action = act_carry
    bpy.context.scene.frame_set(7)
    cam.location = Vector((0.72, -1.65, 0.72))
    cam.rotation_euler = (Vector((0, -0.15, 0.54)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = os.path.join(SCRATCH, "rigged_keeper_carry.png")
    bpy.ops.render.render(write_still=True)

    # Top-front close-up specifically verifying ZERO hand-to-CD clipping!
    cam.location = Vector((0.18, -1.10, 1.25))
    cam.rotation_euler = (Vector((0, -0.22, 0.52)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = os.path.join(SCRATCH, "rigged_keeper_carry_top.png")
    bpy.ops.render.render(write_still=True)

    arm_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    for o in studio_objs:
        bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=OUT_KEEPER,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_nla_strips=True,
        export_skins=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print("EXPORTED SKINNED STOREKEEPER:", OUT_KEEPER, "SIZE:", os.path.getsize(OUT_KEEPER))


def rig_gromit():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=USER_GROMIT)

    mesh_obj = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # True 10-Bone Quadruped Standing Corgi Rig matching 20261228161934_f39cedba.glb!
    # Measured BBOX: X[-0.337, 0.336], Y[-0.336, 0.555], Z[0.000, 1.028], Belly Z_MIN=0.192!
    # Paws: FL(-0.121,-0.115), FR(+0.118,-0.116), BL(-0.142,+0.289), BR(+0.134,+0.288)
    arm_data = bpy.data.armatures.new("GromitArmature")
    arm_obj = bpy.data.objects.new("GromitRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    b_root = eb.new("Root")
    b_root.head = (0.0, 0.04, 0.28)
    b_root.tail = (0.0, 0.04, 0.44)

    b_head = eb.new("Head")
    b_head.head = (0.0, -0.04, 0.44)
    b_head.tail = (0.0, -0.04, 0.80)
    b_head.parent = b_root

    b_ear_l = eb.new("Ear_L")
    b_ear_l.head = (-0.145, -0.01, 0.72)
    b_ear_l.tail = (-0.235, 0.00, 0.96)
    b_ear_l.parent = b_head

    b_ear_r = eb.new("Ear_R")
    b_ear_r.head = (0.145, -0.01, 0.72)
    b_ear_r.tail = (0.235, 0.00, 0.96)
    b_ear_r.parent = b_head

    # Horizontal rear loaf spine (gentle gallop flex & happy Corgi butt wiggle!)
    b_rear = eb.new("Spine_Rear")
    b_rear.head = (0.0, 0.06, 0.30)
    b_rear.tail = (0.0, 0.34, 0.30)
    b_rear.parent = b_root

    b_tail = eb.new("Tail")
    b_tail.head = (0.0, 0.40, 0.34)
    b_tail.tail = (0.0, 0.52, 0.46)
    b_tail.parent = b_rear

    # Four completely independent vertical standing legs pivoted cleanly inside shoulder & hip sockets!
    b_fl = eb.new("Leg_FL")
    b_fl.head = (-0.120, -0.100, 0.255)
    b_fl.tail = (-0.120, -0.115, 0.025)
    b_fl.parent = b_root

    b_fr = eb.new("Leg_FR")
    b_fr.head = (0.120, -0.100, 0.255)
    b_fr.tail = (0.120, -0.115, 0.025)
    b_fr.parent = b_root

    b_bl = eb.new("Leg_BL")
    b_bl.head = (-0.138, 0.275, 0.255)
    b_bl.tail = (-0.138, 0.290, 0.025)
    b_bl.parent = b_rear

    b_br = eb.new("Leg_BR")
    b_br.head = (0.138, 0.275, 0.255)
    b_br.tail = (0.138, 0.290, 0.025)
    b_br.parent = b_rear

    # Articulated panting pink tongue bone (measured TONGUE: X[-0.063,0.061], Y[-0.303,-0.220], Z[0.507,0.585])!
    b_tongue = eb.new("Tongue")
    b_tongue.head = (0.0, -0.222, 0.562)
    b_tongue.tail = (0.0, -0.305, 0.512)
    b_tongue.parent = b_head

    # Smooth curved upper-eyelid blink bones pivoted inside left/right eye centers!
    # Measured EYE_L: (-0.114, -0.188, 0.684), EYE_R: (+0.112, -0.188, 0.684)
    b_lid_l = eb.new("Eyelid_L")
    b_lid_l.head = (-0.112, -0.160, 0.686)
    b_lid_l.tail = (-0.112, -0.220, 0.686)
    b_lid_l.parent = b_head

    b_lid_r = eb.new("Eyelid_R")
    b_lid_r.head = (0.110, -0.160, 0.686)
    b_lid_r.tail = (0.110, -0.220, 0.686)
    b_lid_r.parent = b_head

    bpy.ops.object.mode_set(mode="OBJECT")

    # Add two silky honey-orange curved blinking eyelid shells (+ cute dark lash rims!) driven by Eyelid_L / Eyelid_R!
    def srgb_to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    fur_lin = (0.76, 0.42, 0.16)
    img0 = next((im for im in bpy.data.images if im.size[0] > 0), None)
    if img0 is not None:
        iw, ih = img0.size[0], img0.size[1]
        px = list(img0.pixels)
        uv_l = mesh_obj.data.uv_layers.active.data
        samps = []
        for poly in mesh_obj.data.polygons:
            c = poly.center
            if 0.74 < c.z < 0.80 and -0.18 < c.y < -0.12 and 0.07 < abs(c.x) < 0.16:
                uv = uv_l[poly.loop_indices[0]].uv
                u = int(max(0, min(iw - 1, uv.x * iw)))
                v = int(max(0, min(ih - 1, uv.y * ih)))
                idx = (v * iw + u) * 4
                r, g, b = px[idx], px[idx + 1], px[idx + 2]
                if r > 0.55 and g > 0.35 and b < 0.58:
                    samps.append((srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b)))
        if samps:
            m = len(samps) // 2
            fur_lin = (
                sorted(s[0] for s in samps)[m],
                sorted(s[1] for s in samps)[m],
                sorted(s[2] for s in samps)[m],
            )

    lid_mat = bpy.data.materials.new("GromitEyelidFur")
    lid_bsdf = lid_mat.node_tree.nodes.get("Principled BSDF")
    lid_bsdf.inputs["Base Color"].default_value = (*fur_lin, 1.0)
    lid_bsdf.inputs["Roughness"].default_value = 0.72

    lash_mat = bpy.data.materials.new("GromitEyelidLash")
    lash_bsdf = lash_mat.node_tree.nodes.get("Principled BSDF")
    lash_bsdf.inputs["Base Color"].default_value = (0.045, 0.028, 0.022, 1.0)
    lash_bsdf.inputs["Roughness"].default_value = 0.55

    eyelid_objs = []
    for side_name, bone_name, ex, rot_z in [
        ("EyelidMesh_L", "Eyelid_L", -0.113, -0.26),
        ("EyelidMesh_R", "Eyelid_R",  0.111,  0.26),
    ]:
        # Thin smooth curved dome hugging eye contour (covers 100% of eyeball cleanly on blink!)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1.0, location=(ex, -0.166, 0.680))
        lid = bpy.context.active_object
        lid.name = side_name
        lid.scale = (0.057, 0.054, 0.056)
        lid.rotation_euler = (0.0, 0.0, rot_z)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        for p in lid.data.polygons:
            p.use_smooth = True
        lid.data.materials.append(lid_mat)

        # Cute dark curved smiling eyelash arc right along lower-front eyelid edge!
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.049, minor_radius=0.0068,
            major_segments=20, minor_segments=8,
            location=(ex, -0.174, 0.666),
            rotation=(0.24, 0.0, rot_z),
        )
        lash = bpy.context.active_object
        lash.name = f"{side_name}_Lash"
        lash.scale = (1.02, 0.92, 0.85)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        for p in lash.data.polygons:
            p.use_smooth = True
        lash.data.materials.append(lash_mat)

        # Bind BOTH shell and lash 100% to Eyelid_L / Eyelid_R!
        for part in (lid, lash):
            part.parent = arm_obj
            part.matrix_parent_inverse = arm_obj.matrix_world.inverted()
            mod = part.modifiers.new(name="Armature", type="ARMATURE")
            mod.object = arm_obj
            vg = part.vertex_groups.new(name=bone_name)
            vg.add(list(range(len(part.data.vertices))), 1.0, "REPLACE")
            eyelid_objs.append(part)

    def gromit_weights(p):
        x, y, z = p.x, p.y, p.z
        # 1. Head, Ears & Articulated Panting Tongue (rigid face above green collar Z > 0.43)
        w_head_all = smoothstep(0.42, 0.50, z)
        ear_z = smoothstep(0.70, 0.78, z)
        w_ear_l = w_head_all * ear_z * smoothstep(-0.105, -0.155, x)
        w_ear_r = w_head_all * ear_z * smoothstep(0.105, 0.155, x)
        # Strictly isolate protruding pink tongue (|x|<0.068, y<-0.228, z in [0.495, 0.580])
        t_y = smoothstep(-0.224, -0.252, y)
        t_z = smoothstep(0.492, 0.512, z) * (1.0 - smoothstep(0.562, 0.585, z))
        t_x = 1.0 - smoothstep(0.052, 0.072, abs(x))
        w_tongue = w_head_all * t_y * t_z * t_x
        w_head = max(0.0, w_head_all - w_ear_l - w_ear_r - w_tongue)
        if w_head_all >= 0.999:
            return {"Head": w_head, "Ear_L": w_ear_l, "Ear_R": w_ear_r, "Tongue": w_tongue}

        body_mask = 1.0 - w_head_all

        # 2. Front legs (cleanly isolated at Y < 0.06, Z < 0.28, |X| > 0.02)
        leg_z = 1.0 - smoothstep(0.190, 0.285, z)
        y_front = 1.0 - smoothstep(0.01, 0.10, y)
        w_fl = body_mask * leg_z * y_front * smoothstep(0.01, -0.055, x)
        w_fr = body_mask * leg_z * y_front * smoothstep(-0.01, 0.055, x)

        # 3. Tail at rear rump (Y > 0.37, Z > 0.26)
        w_tail = body_mask * smoothstep(0.37, 0.425, y) * smoothstep(0.26, 0.33, z)

        # 4. Hind legs (cleanly isolated at Y > 0.14, Z < 0.29, |X| > 0.02, excluding tail)
        y_hind = smoothstep(0.12, 0.20, y)
        hind_z = 1.0 - smoothstep(0.195, 0.295, z)
        w_bl = body_mask * (1.0 - w_tail) * hind_z * y_hind * smoothstep(0.01, -0.055, x)
        w_br = body_mask * (1.0 - w_tail) * hind_z * y_hind * smoothstep(-0.01, 0.055, x)

        # 5. Rear torso / butt loaf (behind mid-ribs Y > 0.04, excluding tail & hind legs)
        rear_zone = body_mask * smoothstep(0.02, 0.16, y) * (1.0 - w_tail)
        w_rear = max(0.0, rear_zone - w_bl - w_br)

        used = w_head + w_ear_l + w_ear_r + w_tongue + w_fl + w_fr + w_bl + w_br + w_tail + w_rear
        w_root = max(0.0, 1.0 - used)

        return {
            "Root": w_root,
            "Head": w_head,
            "Ear_L": w_ear_l,
            "Ear_R": w_ear_r,
            "Tongue": w_tongue,
            "Spine_Rear": w_rear,
            "Tail": w_tail,
            "Leg_FL": w_fl,
            "Leg_FR": w_fr,
            "Leg_BL": w_bl,
            "Leg_BR": w_br,
        }

    bind_weights(mesh_obj, arm_obj, gromit_weights)

    arm_obj.animation_data_create()
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")

    pbs = {
        n: arm_obj.pose.bones[n]
        for n in ("Root", "Head", "Ear_L", "Ear_R", "Tongue", "Eyelid_L", "Eyelid_R", "Spine_Rear", "Tail", "Leg_FL", "Leg_FR", "Leg_BL", "Leg_BR")
    }
    for pb in pbs.values():
        pb.rotation_mode = "XYZ"

    # ---- ACTION 1: "Idle" (72-frame lively breathing, curious gaze, natural blinking eyelids, panting tongue & wagging tail!) ----
    act_idle = bpy.data.actions.new(name="Idle")
    arm_obj.animation_data.action = act_idle
    idle_frames = [1, 10, 18, 25, 28, 31, 38, 48, 56, 63, 73]
    for f in idle_frames:
        ph = ((f - 1) / 72.0) * math.pi * 2.0
        # Gentle vertical chest breathing
        pbs["Root"].location = (0.0, 0.005 * math.sin(ph * 2.0), 0.0)
        pbs["Root"].keyframe_insert(data_path="location", frame=f)

        # Curious lively head gaze (looks gently side to side & tilts!)
        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Head", Euler((0.03 * math.sin(ph * 2.0), 0.09 * math.sin(ph), 0.14 * math.sin(ph * 1.0 + 0.4))).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        tw = max(0.0, math.sin(ph * 3.0)) * 0.11
        pbs["Ear_L"].rotation_euler = local_euler_from_world_rot(arm_obj, "Ear_L", Euler((0, -tw, 0)).to_matrix())
        pbs["Ear_R"].rotation_euler = local_euler_from_world_rot(arm_obj, "Ear_R", Euler((0, tw * 0.75, 0)).to_matrix())
        pbs["Ear_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Ear_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Natural cute puppy panting tongue bob & tiny wiggle!
        pant = math.sin(ph * 6.0) * 0.15
        pbs["Tongue"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Tongue", Euler((pant, 0.0, math.sin(ph * 3.0) * 0.06)).to_matrix()
        )
        pbs["Tongue"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Crisp natural blink right at frame 28 (closed ~0.16s, completely tucked invisibly inside skull when open!)
        is_blink = (f == 28)
        lid_scale = (1.0, 1.0, 1.0) if is_blink else (0.01, 0.01, 0.01)
        pbs["Eyelid_L"].scale = lid_scale
        pbs["Eyelid_R"].scale = lid_scale
        pbs["Eyelid_L"].keyframe_insert(data_path="scale", frame=f)
        pbs["Eyelid_R"].keyframe_insert(data_path="scale", frame=f)

        # Tiny cheerful Corgi rump sway + fast happy tail wag!
        wag = math.sin(ph * 5.0) * 0.38
        pbs["Spine_Rear"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Spine_Rear", Euler((0, 0, wag * 0.09)).to_matrix()
        )
        pbs["Spine_Rear"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Tail"].rotation_euler = local_euler_from_world_rot(arm_obj, "Tail", Euler((0, 0, wag)).to_matrix())
        pbs["Tail"].keyframe_insert(data_path="rotation_euler", frame=f)

    track_idle = arm_obj.animation_data.nla_tracks.new()
    track_idle.name = "Idle"
    track_idle.strips.new("Idle", 1, act_idle)

    for pb in pbs.values():
        pb.location = (0, 0, 0)
        pb.rotation_euler = (0, 0, 0)
        pb.scale = (1, 1, 1)

    # ---- ACTION 2: "Run" (16-frame PURE NATURAL 4-LEG QUADRUPED CORGI TROT + bouncy panting tongue & open bright eyes!) ----
    act_run = bpy.data.actions.new(name="Run")
    arm_obj.animation_data.action = act_run
    for f in (1, 5, 9, 13, 17):
        ph = ((f - 1) / 16.0) * math.pi * 2.0
        # Authentic diagonal Corgi puppy trot/bound: FL+BR pair opposite FR+BL pair!
        hop = abs(math.sin(ph)) * 0.036
        body_pitch = math.cos(ph * 2.0) * 0.042
        waddle = math.sin(ph) * 0.048

        # True vertical gallop bounce along world +Z (= Root local +Y)
        pbs["Root"].location = (0.0, hop, 0.0)
        pbs["Root"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Root", Euler((body_pitch, waddle, 0.0)).to_matrix()
        )
        pbs["Root"].keyframe_insert(data_path="location", frame=f)
        pbs["Root"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Lively subtle Corgi butt waddle + spine flex!
        pbs["Spine_Rear"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Spine_Rear", Euler((-body_pitch * 0.9, -waddle * 0.9, math.sin(ph) * 0.06)).to_matrix()
        )
        pbs["Spine_Rear"].keyframe_insert(data_path="rotation_euler", frame=f)

        fl_ang = math.sin(ph) * 0.50
        fr_ang = math.sin(ph + math.pi) * 0.50
        bl_ang = math.sin(ph + math.pi + 0.35) * 0.50
        br_ang = math.sin(ph + 0.35) * 0.50

        pbs["Leg_FL"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_FL", Euler((fl_ang, 0, 0)).to_matrix())
        pbs["Leg_FR"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_FR", Euler((fr_ang, 0, 0)).to_matrix())
        pbs["Leg_BL"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_BL", Euler((bl_ang, 0, 0)).to_matrix())
        pbs["Leg_BR"].rotation_euler = local_euler_from_world_rot(arm_obj, "Leg_BR", Euler((br_ang, 0, 0)).to_matrix())
        for leg_name in ("Leg_FL", "Leg_FR", "Leg_BL", "Leg_BR"):
            pbs[leg_name].keyframe_insert(data_path="rotation_euler", frame=f)

        # Joyful upright head stabilized while trotting + lively panting tongue!
        pbs["Head"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Head", Euler((-body_pitch * 0.65 - 0.03, -waddle * 0.55, 0)).to_matrix()
        )
        pbs["Head"].keyframe_insert(data_path="rotation_euler", frame=f)

        pbs["Tongue"].rotation_euler = local_euler_from_world_rot(
            arm_obj, "Tongue", Euler((math.sin(ph) * 0.22, 0.0, math.cos(ph) * 0.08)).to_matrix()
        )
        pbs["Tongue"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Keep eyelids cleanly tucked while running (occasional joyful blink happens automatically on Idle!)
        pbs["Eyelid_L"].scale = (0.01, 0.01, 0.01)
        pbs["Eyelid_R"].scale = (0.01, 0.01, 0.01)
        pbs["Eyelid_L"].keyframe_insert(data_path="scale", frame=f)
        pbs["Eyelid_R"].keyframe_insert(data_path="scale", frame=f)

        # Cute bouncy Corgi ears!
        eb = math.sin(ph - 0.4) * 0.13
        pbs["Ear_L"].rotation_euler = local_euler_from_world_rot(arm_obj, "Ear_L", Euler((eb * 0.4, -eb, 0)).to_matrix())
        pbs["Ear_R"].rotation_euler = local_euler_from_world_rot(arm_obj, "Ear_R", Euler((eb * 0.4, eb, 0)).to_matrix())
        pbs["Ear_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        pbs["Ear_R"].keyframe_insert(data_path="rotation_euler", frame=f)

        # Fast happy wagging tail!
        wag = math.sin(ph * 2.0) * 0.48
        pbs["Tail"].rotation_euler = local_euler_from_world_rot(arm_obj, "Tail", Euler((0.12, 0, wag)).to_matrix())
        pbs["Tail"].keyframe_insert(data_path="rotation_euler", frame=f)

    track_run = arm_obj.animation_data.nla_tracks.new()
    track_run.name = "Run"
    track_run.strips.new("Run", 1, act_run)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Render close-up BLINK check (Idle frame 28) AND OPEN-EYE PANT check (Idle frame 10)!
    cam, studio_objs = setup_studio(Vector((0, -0.05, 0.62)), 0.85)
    arm_obj.animation_data.action = act_idle

    cam.location = Vector((0.35, -1.25, 0.72))
    cam.rotation_euler = (Vector((0, -0.10, 0.64)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.frame_set(28)
    bpy.context.scene.render.filepath = os.path.join(SCRATCH, "gromit_blink_closed.png")
    bpy.ops.render.render(write_still=True)

    bpy.context.scene.frame_set(10)
    bpy.context.scene.render.filepath = os.path.join(SCRATCH, "gromit_blink_open.png")
    bpy.ops.render.render(write_still=True)

    arm_obj.animation_data.action = None
    bpy.context.scene.frame_set(1)
    for o in studio_objs:
        bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=OUT_GROMIT,
        export_format="GLB",
        export_yup=True,
        export_animations=True,
        export_nla_strips=True,
        export_skins=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print("EXPORTED SKINNED STANDING GROMIT:", OUT_GROMIT, "SIZE:", os.path.getsize(OUT_GROMIT))


if __name__ == "__main__":
    import sys
    if "--gromit-only" not in sys.argv:
        rig_storekeeper()
    if "--keeper-only" not in sys.argv:
        rig_gromit()

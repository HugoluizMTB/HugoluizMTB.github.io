import bpy,glob,os,sys,time,numpy as np
S='/home/claude/w/src/'
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(name,path):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path,import_shading='NORMALS')
    new=[o for o in bpy.data.objects if o not in before]
    ms=[o for o in new if o.type=='MESH']
    c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c)
    for i,o in enumerate(ms):
        m=o.matrix_world.copy(); o.parent=None; o.matrix_world=m
        for cc in list(o.users_collection): cc.objects.unlink(o)
        c.objects.link(o); o.name=f"{name}.{i:02d}"
    for o in new:
        if o.type!='MESH': bpy.data.objects.remove(o)
    return ms
M=["island_tree_01","island_tree_02","tree_small_02","fir_tree_01","fir_sapling_medium","fir_sapling","fern_02","grass_medium_01","grass_medium_02","shrub_02","shrub_03","shrub_04","dead_tree_trunk","dead_tree_trunk_02","rock_moss_set_01","rock_moss_set_02","flower_heliophila","flower_gazania","flower_empodium","celandine_01","periwinkle_plant","nettle_plant","weed_plant_02","dandelion_01","boulder_01","namaqualand_boulder_02","tree_stump_01","dry_branches_medium_01","bark_debris_01","namaqualand_stones_01"]
for m in M:
    p=glob.glob(f"{S}polyhaven-models-nature*/{m}/*/*.gltf")[0]
    t=time.time(); ms=imp(m,p)
    if m=="fir_tree_01":
        ms.sort(key=lambda o:len(o.data.polygons))
        for o in ms[2:]:
            me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        ms=ms[:2]
    print(m,f"{time.time()-t:.1f}s",[(o.name[-2:],[round(v,2) for v in o.dimensions],[round(v,1) for v in o.location],len(o.data.polygons)//1000) for o in ms][:14],flush=True)
imp("deer",S+"odyssey/assets/models/custom/animali/cervo/cervo.gltf")
bpy.data.orphans_purge(do_recursive=True)
for im in bpy.data.images:
    if im.filepath: im.filepath=bpy.path.abspath(im.filepath)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/w/lib.blend',compress=False)
print(len(bpy.data.images))

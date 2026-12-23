import bpy
bpy.ops.wm.open_mainfile(filepath='/home/claude/w/lib.blend')
D=bpy.data
for n in ['fir_tree_01.01','fir_sapling_medium.00']:
    for o in list(D.objects):
        if o.name.startswith(n[:-2]): print(o.name,len(o.data.polygons))
kill=[o for o in D.objects if (o.name.startswith('fir_tree_01') and len(o.data.polygons)>1e6) or (o.name.startswith('fir_sapling_medium') and len(o.data.polygons)>6e5)]
for o in kill: D.objects.remove(o)
for im in D.images:
    if im.size[0]>1024: im.scale(1024,int(1024*im.size[1]/im.size[0])); im.pack()
D.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/w/lib.blend')

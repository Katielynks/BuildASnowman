import bpy, math, random
from mathutils import Vector
from math import sin, cos, pi
random.seed(14)
for collection in list(bpy.data.collections):
    if collection.name.startswith('ChristmasTree_v'):
        for obj in list(collection.objects): bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.collections.remove(collection)
root=bpy.data.collections.new('ChristmasTree_v3'); bpy.context.scene.collection.children.link(root)
parts={k:[] for k in ['Tree','Snow','Trunk','Ornaments','Lights','Star']}
def add(o,k):
    for c in list(o.users_collection): c.objects.unlink(o)
    root.objects.link(o); parts[k].append(o)
    for p in o.data.polygons: p.use_smooth=True
    return o
def mesh(k,v,f):
    m=bpy.data.meshes.new(k);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(k,m);root.objects.link(o);return add(o,k)
def blob(k,loc,scale):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=loc);o=bpy.context.object;o.scale=scale;return add(o,k)
# Build each foliage category as a single mesh directly, without relying
# on selection state or joining dozens of individual branch objects.
geometry = {k: ([], []) for k in ('Tree', 'Snow')}
def append_surface(k, rings):
    v, f = geometry[k]
    base = len(v); n = len(rings[0]); steps = len(rings)-1
    for ring in rings: v.extend(ring)
    for j in range(steps):
        for i in range(n):
            p=base+j*n+i; q=base+j*n+(i+1)%n
            f.append((p,q,q+n,p+n))
    f.append(tuple(base+i for i in reversed(range(n))))
    f.append(tuple(base+steps*n+i for i in range(n)))

def branch(a,z,r,w,phase):
    # Swept, flattened evergreen bough: broad shoulders and a drooping tip.
    def profile(t):
        x=r*(.025+.975*t)
        y=.055*r*sin(pi*t)*sin(phase)
        h=z+r*(.29*(1-t)-.18*t-.15*t**3)
        width=w*max(.025, sin(pi*t)**.55)*(1-.32*t)
        depth=width*.57
        return x,y,h,width,depth
    for k in ('Tree','Snow'):
        rings=[]
        for j in range(25):
            u=j/24; t=u if k=='Tree' else .12+.83*u
            x,y,h,wid,dep=profile(t)
            ring=[]
            for i in range(20):
                b=2*pi*i/20
                if k=='Snow':
                    taper=max(.035,sin(pi*u)**.36)
                    yy=y+wid*.95*taper*cos(b)
                    zz=h+dep*.79+dep*.48*taper*sin(b)
                else:
                    yy=y+wid*cos(b); zz=h+dep*sin(b)
                ring.append((x*cos(a)-yy*sin(a),x*sin(a)+yy*cos(a),zz))
            rings.append(ring)
        append_surface(k,rings)

bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.25,radius2=.12,depth=4.9,location=(0,0,2.45));add(bpy.context.object,'Trunk')
# Continuous tapered interior, hidden behind overlapping boughs.
rings=[]
for z,r in [(0.85,.52),(1.15,1.04),(1.8,.91),(2.5,.75),(3.2,.59),(3.9,.43),(4.6,.28),(5.25,.15),(5.82,.018)]:
    rings.append([(r*cos(2*pi*i/32),r*sin(2*pi*i/32),z) for i in range(32)])
# Interior rings run upwards, so reverse winding relative to radial boughs.
append_surface('Tree',rings)
v,f=geometry['Tree']; f[:]=[tuple(reversed(face)) for face in f]
# Broad overlapping whorls, with staggered angles and smaller secondary tips.
for j,(z,r,count) in enumerate([(1.18,2.12,11),(1.85,1.86,11),(2.52,1.61,10),(3.18,1.35,9),(3.83,1.08,8),(4.43,.83,7),(4.98,.56,6),(5.43,.31,5)]):
    for i in range(count):
        a=2*pi*i/count+j*.79+random.uniform(-.07,.07)
        rr=r*random.uniform(.96,1.04)
        branch(a,z+random.uniform(-.045,.045),rr,r*.39,random.random()*6)
        if j<5:
            branch(a+.19,z+.12,rr*.83,r*.20,random.random()*6)
for k,(v,f) in geometry.items():
    mesh(k,v,f)
bpy.context.view_layer.update()
# Original round baubles, distributed across the foliage.
for j,(z,r) in enumerate([(1.0,2.05),(1.95,1.72),(2.85,1.38),(3.7,1.04),(4.48,.72)]):
    count=5 if j<3 else 3
    for i in range(count):
        a=2*pi*i/count+j*1.1;blob('Ornaments',(r*.91*cos(a),r*.91*sin(a),z-.03),(.14,.14,.14))
# One fine wire with regularly spaced miniature spherical bulbs.
def path(t):
    z=.94+4.36*t;a=2*pi*4.2*t
    rr=2.08-1.74*t
    return Vector((rr*cos(a),rr*sin(a),z+.045*sin(3*a)))
curve=bpy.data.curves.new('Light cord','CURVE');curve.dimensions='3D';curve.bevel_depth=.008;curve.bevel_resolution=2
s=curve.splines.new('POLY');s.points.add(480)
for i,p in enumerate(s.points):p.co=(*path(i/480),1)
o=bpy.data.objects.new('Cord',curve);root.objects.link(o);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');add(bpy.context.object,'Lights')
# Equal arc-length spacing along the spiral.
pts=[path(i/1000) for i in range(1001)];length=0;next_at=0
for i,p in enumerate(pts):
    if i:length+=(p-pts[i-1]).length
    if length>=next_at:
        bulb=blob('Lights',p,(.045,.045,.045));next_at+=.32
# Solid five-point star, facing the front (negative Y in Blender).
v=[];f=[]
for y in [-.075,.075]:
    for i in range(10):
        a=pi/2+i*pi/5;r=.38 if i%2==0 else .17
        v.append((r*cos(a),y,6.12+r*sin(a)))
f.extend([tuple(range(10)),tuple(reversed(range(10,20)))])
for i in range(10):j=(i+1)%10;f.append((i,i+10,j+10,j))
o=mesh('Star',v,f)
for p in o.data.polygons:p.use_smooth=False
mod=o.modifiers.new('Soft edges','BEVEL');mod.width=.025;mod.segments=3
bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
for k,objs in parts.items():
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    o=bpy.context.object;o.name=k;o.data.name=k
    bpy.context.scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.object.select_all(action='DESELECT')

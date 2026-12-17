"""Marinus – Banana Imperium's playable version of the Blue Macaque Soft sculpt.

To regenerate GLB and editable game rig from the unrigged source:
blender -b Blue_Macaque_Soft.blend -t 3 --python tools/avatar_rig.py -- /tmp/avatar
To re-export the included 2.0 game rig use tools/avatar_rig.py -- /tmp/avatar --export-only.
To upgrade an original 1.0 game .blend use tools/avatar_rig.py -- /tmp/avatar --renaissance.
The companion .blend contains the complete skin, materials, animation actions and studio.
Units here are sculpt units, Z-up. Action rotations/offsets use game axes (+Z ahead).
"""
import bpy
import os, sys, json, struct, random
from math import sin, cos, pi, atan2, acos, hypot, sqrt, radians
from mathutils import Vector, Euler
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
os.makedirs(OUT,exist_ok=True)
sc = bpy.context.scene
collection = bpy.data.collections['01 • BLUE MACAQUE']
sides = [('_L',-1),('_R',1)]
FPS = 30
SCALE = 1.75 / 2.0137
tau = 2*pi

def smooth(a,b,x):
    q = max(0.,min(1., (x-a)/(b-a)))
    return q*q*(3.-2.*q)

def blend(a,b,t): return a*(1.-t)+b*t

# All local axes are the same in rest pose. Aim a bone's +Y along Blender +Z;
# after Y-up export anatomical flexion is a pure local X rotation on both sides.
spec = {}
def bone(name,parent,h): spec[name] = (parent,h)
bone('Pelvis',None,(.014,.042,.757))
bone('Spine','Pelvis',(.020,.041,.938))
bone('Chest','Spine',(.028,.026,1.150))
bone('Head','Chest',(.022,-.047,1.398))
bone('Hold','Chest',(0,-.483,1.005))
for suff,s in sides:
    left = s < 0
    bone('Eye'+suff,'Head',(.015+s*.099,-.390,1.7042+(.0 if left else .0018)))
    bone('Arm'+suff,'Chest',(-.2789 if left else .3351,.0141,1.2488))
    bone('Elbow'+suff,'Arm'+suff,(-.4012,.0287,.9933) if left else (.4429,.0287,1.0003))
    bone('Hand'+suff,'Elbow'+suff,(-.4894,-.0656,.6997) if left else (.5092,-.0459,.7253))
    bone('Thigh'+suff,'Pelvis',(-.1526,.0331,.757) if left else (.1757,.0448,.757))
    bone('Knee'+suff,'Thigh'+suff,(-.2248,-.117,.4777) if left else (.2305,-.0472,.4777))
    bone('Foot'+suff,'Knee'+suff,(.2481*s,-.017 if left else .069,.1687))
tail_points = [(.0134,.1558,.7832),(.0459,.5303,.741),(.2842,.8603,.8838),
               (.5204,.865,1.1678),(.5099,.716,1.3228)]
for i,p in enumerate(tail_points):
    bone('Tail%d'%i, 'Tail%d'%(i-1) if i else 'Pelvis', p)

def build_skeleton():
    data = bpy.data.armatures.new('Marinus • biped + grip and curling tail')
    a = bpy.data.objects.new('Marinus', data)
    collection.objects.link(a)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = a
    a.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,h) in spec.items():
        b = data.edit_bones.new(name)
        b.head = h
        b.tail = Vector(h)+Vector((0,0,.115 if name.startswith(('Eye','Hold')) else .166))
        b.roll = 0.
        if parent: b.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    a.show_in_front = True
    data.display_type = 'STICK'
    return a

def body_skin(pos):
    x,y,z = pos
    side = '_R' if x > .02 else '_L'
    w = abs(x-.026)
    # Shoulder gradient follows the natural armpit, not a vertical seam.
    boundary = .373-.084*smooth(.735,.960,z)-.055*smooth(1.05,1.255,z)
    width = .018+.043*smooth(.96,1.20,z)
    arm = smooth(boundary-width,boundary+width,w) * smooth(1.386,1.284,z) * smooth(.50,.60,z)
    head = smooth(1.31,1.457, z-.12*max(-.23,y)-.24*max(0,w-.18))
    upper = smooth(.830,.587,z-.356*min(w,.19)) * smooth(.011,.118,abs(x-.012))
    lower = smooth(.557,.402,z)
    ankle = smooth(.229,.134,z)
    elbow = smooth(1.090,.930, z-.15*(w-.41))
    wrist = smooth(.789,.703,z-(.009 if side=='_R' else -.009))
    back = smooth(.760,1.11,z)
    chest = smooth(.96,1.165,z)
    torso = (1-arm)*(1-head)*(1-upper)
    leg = (1-arm)*upper
    return {
        'Head': (1-arm)*head,
        'Chest': torso*back*chest,
        'Spine': torso*back*(1-chest),
        'Pelvis':torso*(1-back),
        'Thigh'+side: leg*(1-lower),
        'Knee'+side: leg*lower*(1-ankle),
        'Foot'+side: leg*lower*ankle,
        'Arm'+side: arm*(1-elbow),
        'Elbow'+side: arm*elbow*(1-wrist),
        'Hand'+side: arm*elbow*wrist,
    }

def tail_skin(pos):
    # Parameter along the curved tail, projected to the nearest centreline segment.
    best, s = 999., 0.
    for i,(p,q) in enumerate(zip(tail_points,tail_points[1:])):
        p = Vector(p); v = Vector(q)-p
        u = max(0.,min(1.,v.dot(pos-p)/v.length_squared))
        d = (pos-p-u*v).length_squared
        if d < best: best,s = d,i+u
    n = round(s)
    mix = smooth(n-.46,n+.46,s)
    return {('Tail%d'%(n-1) if n else 'Pelvis'):1-mix, 'Tail%d'%n:mix}

def groom_lod(o):
    # Each tuft is a tapered five-vertex lock and an optional three-vertex
    # secondary filament. Keep whole locks (including their painted normals).
    # Independent triangle decimation would leave freely floating shards.
    m = o.data
    tail = 'Tail' in o.name
    rng = random.Random(2170 if tail else 1936)
    normals = [None]*len(m.vertices)
    for loop in m.loops: normals[loop.vertex_index] = tuple(m.corner_normals[loop.index].vector)
    col = m.color_attributes['FurColor']
    vertices, faces, colors, ns, roots = [], [], [], [], []
    polys = m.polygons
    j=0
    while j<len(polys):
        poly=polys[j]
        assert len(poly.vertices)==4 and len(polys[j+1].vertices)==3
        first=poly.vertices[0]
        j+=2
        n=5
        if j<len(polys) and len(polys[j].vertices)==3:
            j+=1; n+=3
        pos = m.vertices[first].co
        chance = .36 if tail else .33 + .33*smooth(1.31,1.63,pos.z)
        if rng.random() > chance: continue
        start=len(vertices)
        for k in range(first,first+n):
            vertices.append(m.vertices[k].co.copy())
            colors.append(tuple(col.data[k].color))
            ns.append(normals[k])
            roots.append(pos.copy())
        faces.extend([(start,start+2,start+3,start+1),(start+2,start+4,start+3)])
        if n>5: faces.append((start+5,start+7,start+6))
    mesh=bpy.data.meshes.new(o.name)
    mesh.from_pydata(vertices,[],faces);mesh.update()
    mesh.materials.append(m.materials[0])
    for p in mesh.polygons:p.use_smooth=True
    mesh.normals_split_custom_set_from_vertices(ns)
    color=mesh.color_attributes.new(name='FurColor',type='BYTE_COLOR',domain='POINT')
    for k,c in enumerate(colors):color.data[k].color=c
    mesh.color_attributes.active_color=color
    mesh.color_attributes.render_color_index=0
    o.data=mesh
    bpy.data.meshes.remove(m)
    return roots

def hull(points):
    def area(a,b,c):
        return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    def half(points):
        stack=[]
        for p in points:
            while len(stack)>1 and area(stack[-2],stack[-1],p)<=0: stack.pop()
            stack.append(p)
        return stack[:-1]
    points=sorted(set(points))
    return half(points)+half(reversed(points))
soles={}

def skin(a):
    bpy.ops.object.select_all(action='DESELECT')
    items=[o for o in collection.objects if o.type=='MESH']
    for o in items:o.select_set(True)
    bpy.context.view_layer.objects.active=items[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    by_mat={}
    for o in items:
        n=o.name
        by_mat.setdefault(o.data.materials[0].name,[]).append(o)
        roots=None
        if n.startswith('Pelt'):
            roots=groom_lod(o)
        else:
            ratio=(.316 if n.startswith('Macaque •') else
                 .48 if n.startswith(('Hand','Foot')) else
                 .54 if n.startswith(('Nails','F02')) else
                 .24 if 'catchlight' in n else .82 if n.startswith(('Macaque tail','F03')) else 1.)
            if ratio<.999:
                bpy.ops.object.select_all(action='DESELECT')
                o.select_set(True);bpy.context.view_layer.objects.active=o
                mod=o.modifiers.new('Game topology • preserve silhouette','DECIMATE');mod.ratio=ratio
                bpy.ops.object.modifier_apply(modifier=mod.name)
        if n.startswith('Foot'):
            side='_'+n[-1]
            _,y,z=spec['Foot'+side][1]
            soles[side]=hull([(v.co.z-z,y-v.co.y) for v in o.data.vertices])
        groups={key:o.vertex_groups.new(name=key) for key in spec}
        bins={}
        for v in o.data.vertices:
            pos=v.co if roots is None else roots[v.index]
            x,y,z=pos
            side='_R' if x>.015 else '_L'
            if n.startswith('F05'): weights={'Eye'+side:1.}
            elif n.startswith('F0'): weights={'Head':1.}
            elif 'Hand' in n: weights={'Hand'+side:1.}
            elif 'Foot' in n: weights={'Foot'+side:1.}
            elif 'tail' in n.lower(): weights=tail_skin(pos)
            else: weights=body_skin(pos)
            weights=sorted([(w,b) for b,w in weights.items() if w>.0008],reverse=True)[:4]
            total=sum(w for w,_ in weights)
            for w,key in weights:
                bins.setdefault((key,round(w/total,4)),[]).append(v.index)
        for (key,w),indices in bins.items():groups[key].add(indices,w,'REPLACE')
        print('Skin:',n,len(o.data.vertices),flush=True)
    # One skinned primitive per shader; tails and face still move independently.
    for material,group in by_mat.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:o.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        if len(group)>1:bpy.ops.object.join()
        o=bpy.context.object
        o.name=material
        o.parent=a
        o.modifiers.new('Marinus • skin','ARMATURE').object=a

# Contact solver: (vertical drop, forward offset) is solved in the sagittal
# plane. The pivot for each foot is derived from its reduced sole contour, not
# an arbitrary centre offset. The stride travels backwards at world speed.
def leg_vectors(suffix):
    _,hy,hz=spec['Thigh'+suffix][1]
    _,ky,kz=spec['Knee'+suffix][1]
    _,fy,fz=spec['Foot'+suffix][1]
    return (hz-kz,hy-ky),(kz-fz,ky-fy)

def ground_legs(pose,height,targets):
    legs=[]
    for suffix,(fwd,pitch,lift) in targets.items():
        u,v=leg_vectors(suffix)
        a,b=hypot(*u),hypot(*v)
        ankle=lift-min(y*cos(pitch)-z*sin(pitch) for y,z in soles[suffix])
        if lift<.001:
            height=min(height,ankle+sqrt(max(.001,(a+b-.004)**2-fwd*fwd)))
        legs.append((suffix,u,v,a,b,ankle,pitch,fwd))
    for suffix,u,v,a,b,ankle,pitch,fwd in legs:
        down=height-ankle
        d=max(.001,min(a+b-.0002,hypot(down,fwd)))
        theta=atan2(fwd,down)
        thigh=theta+acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d))))
        calf=theta-acos(max(-1,min(1,(b*b+d*d-a*a)/(2*b*d))))
        x1=atan2(u[1],u[0])-thigh
        x2=atan2(v[1],v[0])-calf
        pose['Thigh'+suffix]=(x1,0,0)
        pose['Knee'+suffix]=(x2-x1,0,0)
        pose['Foot'+suffix]=(pitch-x2,0,0)
    return height-.757

def gait(pose,t,speed,period,c,high,lean):
    stride=period*speed/SCALE
    step=c*stride
    targets={}
    for suffix,s in sides:
        p=(t+(.5 if s>0 else 0))%1.
        lead=.08*step
        if p<c:
            q=p/c
            fwd=step*(.5-q)-lead
            pitch=-(.13 if speed<3 else .07)*smooth(.23,.0,q)+(.37+lean)*smooth(.50,1,q)
            lift=0.
        else:
            q=(p-c)/(1-c)
            fwd=(smooth(0,1,q)-.5)*step-lead-.079*sin(tau*q)
            pitch=blend(.37+lean,-(.13 if speed<3 else .07),smooth(.20,.92,q))+.265*sin(tau*q)
            lift=high*sin(pi*q)**1.25
        targets[suffix]=(fwd,pitch,lift)
    # Damped two-beat bounce, fastest stride has a clear suspension phase.
    height=(.734 if speed<3 else .732-.152*lean)-(.04+.108*lean)*cos(2*tau*(t-.073))
    return ground_legs(pose,height,targets)

def planted(pose,dy=0):
    return ground_legs(pose,.757+dy,{suf:(sum(v[1] for v in leg_vectors(suf)),0,0) for suf,_ in sides})

durations={'idle':120, 'walk':26, 'run':16, 'sprint':12, 'jump':21, 'land':7,
           'climb':18, 'swim':28, 'harvest':26, 'lift':27, 'carry':20,
           'board':21, 'steer':72, 'interact':35, 'happy':36}

def keypose(name,t):
    p={}
    a=tau*t
    x=y=z=0.
    blink=0.
    tail=.10
    phase=a
    def pulse(start,peak,finish):
        return smooth(start,peak,t)*smooth(finish,peak,t)
    def turn(b,rx=0.,ry=0.,rz=0.): p[b]=(rx,ry,rz)
    def arm(suf,rx,elbow,side=0.,twist=0.,wrist=0.):
        s=-1 if suf=='_L' else 1
        turn('Arm'+suf,rx,s*twist,s*side)
        turn('Elbow'+suf,elbow)
        turn('Hand'+suf,wrist)
    def cradle(t):
        for suf,s in sides:
            arm(suf,-.44*t,-.86*t,-.143*t,-.096*t,.26*t)
    if name=='idle':
        phase=a*2
        y=planted(p,.009*sin(2*a))
        turn('Spine',.018*sin(2*a),.03*sin(a),.018*cos(a))
        turn('Chest',-.015*sin(2*a),.012*sin(a))
        turn('Head',-.051+.038*cos(2*a),.17*sin(a)-.11*sin(2*a),-.067*cos(a))
        blink=.94*max(pulse(.217,.235,.252),pulse(.783,.8,.821))
        for suf,s in sides:arm(suf,.03*s*cos(a),-.04+.026*sin(2*a),-.066+.016*cos(2*a))
    elif name in ['walk','run','sprint','carry']:
        speed,c,lift,lean,swing={
            'walk':(1.4,.527,.095,.07,.45),
            'run':(4.4,.279,.206,.214,.74),
            'sprint':(8.3,.197,.26,.335,.94),
            'carry':(2.4,.39,.117,.06,.36)
        }[name]
        y=gait(p,t,speed,durations[name]/FPS,c,lift,lean)
        wave=cos(a-.12)
        turn('Spine',.77*lean+.032*cos(2*a),.099*wave,.034*sin(a))
        turn('Chest',.23*lean,.077*wave,-.016*sin(a))
        turn('Head',-.86*lean-.025*cos(2*a-.22),-.12*wave,-.018*sin(a))
        for suff,s in sides:
            pendulum=-s*wave
            arm(suff,.44*lean+swing*pendulum,-.075-1.6*lean+.14*pendulum,-.106+.052*cos(2*a),-.058,.07*pendulum)
        tail=.12+.19*lean
        if name=='carry':cradle(1.)
    elif name=='jump':
        spread=sin(pi*t)**.75
        turn('Spine',.17-.23*spread)
        turn('Head',-.23*cos(pi*t))
        for suff,s in sides:
            turn('Thigh'+suff,(-.39+.36*s)*spread)
            turn('Knee'+suff,.115+.76*spread)
            turn('Foot'+suff,.21-.35*spread)
            arm(suff,-.43*spread+s*.37,-.31*spread,.09+.48*spread)
        tail=.18
    elif name=='land':
        mass=pulse(0,.27,1)
        y=planted(p,-.183*mass)
        turn('Spine',.34*mass)
        turn('Head',-.18*mass)
        for suf,s in sides:arm(suf,.37*mass,-.18,.21*mass)
    elif name=='climb':
        turn('Spine',.22,.086*sin(a))
        turn('Head',-.54)
        for suff,s in sides:
            q=sin(a)*s
            turn('Thigh'+suff,-.766+.527*q)
            turn('Knee'+suff,.912-.531*q)
            turn('Foot'+suff,.27+.31*q)
            arm(suff,-1.62-.66*q,-.444+.316*q,-.064,-.074,.12)
        tail=.16
    elif name=='swim':
        # The controller places the root at -0.9 m. Tip the whole body into
        # a dog paddle; keep the cheek and eyes comfortably above the surface.
        y=.144+.054*sin(2*a)
        turn('Pelvis',.85+.042*cos(2*a),0,.092*cos(a))
        turn('Head',-.844,0,-.071*cos(a))
        turn('Chest',.015,.113*cos(a))
        for suff,s in sides:
            q=s*sin(a)
            turn('Thigh'+suff,.162+.301*q)
            turn('Knee'+suff,.149+.232*s*cos(a))
            turn('Foot'+suff,.51)
            arm(suff,-1.73+.80*q,-.536+.43*s*cos(a),.157,-.235,.34*s*cos(a))
        turn('Tail0',-.59,0,0)
        tail=.097
    elif name=='harvest':
        reach=pulse(.03,.46,.91); tug=pulse(.45,.69,1.)
        y=planted(p,.017*reach-.08*tug)
        turn('Spine',.109*reach,-.2*reach,-.092*reach)
        turn('Chest',-.134*reach,.12*tug)
        turn('Head',-.34*reach+.27*tug,-.162*reach,-.064*tug)
        arm('_L',-2.20*reach,-.25*reach-.9*tug,-.118*reach,-.169*reach,.304*tug)
        arm('_R',-.79*reach,-.87*tug,.021,-.177*reach)
        blink=pulse(.66,.728,.818)*.91
    elif name=='lift':
        stoop=pulse(0,.41,1.)
        y=planted(p,-.238*stoop)
        turn('Spine',.77*stoop)
        turn('Head',-.425*stoop+.11*t)
        cradle(smooth(.04,.31,t))
    elif name=='board':
        wave=pulse(.06,.41,.92)
        y=.127*wave
        turn('Spine',.17*wave)
        turn('Head',.11*wave)
        for suff,s in sides:
            mass=pulse(.06 if s<0 else .30,.39 if s<0 else .61,.82 if s<0 else .99)
            turn('Thigh'+suff,(-.99 if s<0 else -.42)*mass)
            turn('Knee'+suff,.86*mass)
            turn('Foot'+suff,-.183*mass)
            arm(suff,-s*.59*wave,-.32*mass,.168*wave)
    elif name=='steer':
        y=planted(p,-.062+.016*cos(2*a))
        turn('Spine',.122,.086*sin(a),.038*cos(a))
        turn('Head',-.117,.14*sin(a),-.04*cos(a))
        blink=.92*pulse(.385,.41,.439)
        for suff,s in sides:
            arm(suff,-.89+s*.137*sin(a),-.43+s*.133*cos(a),-.122,-.126,.21)
    elif name=='interact':
        greet=pulse(0,.295,1.)
        y=planted(p,.01*sin(a))
        turn('Head',-.081*greet+.099*sin(2*a),-.16*greet,-.074*greet)
        turn('Chest',.036*sin(a),-.072*greet)
        arm('_R',-1.*greet,-1.46*greet,.46*greet,0,.346*sin(3*a)*greet)
        arm('_L',.143*greet,-.249*greet,-.032)
    elif name=='happy':
        joy=pulse(.07,.338,.956)
        hop=sin(pi*max(0.,min(1.,(t-.158)/.461)))
        y=planted(p,-.11*pulse(.006,.14,.275)-.106*pulse(.54,.65,.82))+.223*hop
        turn('Spine',-.143*joy,.164*sin(a)*joy)
        turn('Head',-.016-.124*joy,.063*sin(a),-.13*joy)
        for suf,s in sides:arm(suf,-2.16*joy,-.703*joy,-.52*joy,.284*joy,.132*sin(3*a)*joy)
        blink=pulse(.223,.3,.38)*.921
        tail=.17
    for i in range(5):
        if 'Tail%d'%i not in p:
            turn('Tail%d'%i,.65*tail*sin(phase-.54*i),tail*cos(phase-.49*i),.43*tail*sin(phase-.38*i))
    if '--renaissance' in args:
        # Keep the authored ground-contact solver, add secondary motion above
        # the pelvis and time blinks to the natural pauses in the performance.
        def add(b,rx=0.,ry=0.,rz=0.):
            old=p.get(b,(0.,0.,0.))
            turn(b,old[0]+rx,old[1]+ry,old[2]+rz)
        if name=='idle':
            look=pulse(.31,.43,.58)
            add('Head',-.078*look+.022*sin(3*a),-.049*look,.095*look)
            add('Chest',-.022*sin(2*a+.21),0.,.019*sin(2*a))
            for suff,s in sides:
                add('Hand'+suff,.071*cos(2*a+s*.76),s*.055*sin(a),.046*s)
                add('Elbow'+suff,-.068+.029*cos(a+s*.3))
        elif name in ['walk','run','sprint','carry']:
            add('Spine',0.,-.012*cos(a),.035*sin(a-.12))
            add('Head',-.021*sin(2*a),.038*cos(a-.2),-.031*sin(a-.08))
            if name!='carry':
                for suff,s in sides:
                    add('Elbow'+suff,-.092-.058*s*cos(a-.24))
                    add('Hand'+suff,.14*s*cos(a-.44),s*.12*cos(a-.21),.024*s)
                    add('Arm'+suff,0.,.014*s,.022*s)
        elif name=='swim':
            add('Head',-.077+.028*cos(2*a),.085*sin(a-.23))
            add('Chest',.029*cos(2*a-.41),0.,.066*sin(a))
        elif name=='climb':
            add('Chest',-.037*sin(2*a),.059*sin(a-.15),.049*sin(a))
            add('Head',.041*sin(2*a-.32),-.072*sin(a-.13))
        elif name=='steer':
            add('Spine',.032*sin(2*a),.03*cos(a),-.021*sin(a))
            add('Head',.021*cos(a),.112*pulse(.53,.73,.96))
        elif name=='jump':
            add('Head',.054*sin(t*pi),.054*sin(a))
            add('Chest',.044*sin(a),.082*sin(pi*t))
        elif name=='land':
            blink=.84*pulse(.005,.296,.756)
            add('Head',.136*pulse(.17,.48,.96))
        elif name=='interact':
            blink=.933*pulse(.531,.60,.69)
            add('Head',.07*sin(2*a-.09),-.052*sin(a))
        elif name=='lift':
            blink=.94*pulse(.353,.413,.531)
            add('Chest',-.053*pulse(.27,.57,1.))
        elif name=='board':
            add('Chest',0.,-.153*sin(pi*t),-.079*sin(a))
            add('Head',.105*pulse(.005,.35,.85),.128*sin(pi*t))
        elif name=='harvest':
            add('Head',.034*sin(2*a),-.103*pulse(.04,.31,.55))
        elif name=='happy':
            add('Spine',0.,-.043*sin(a),-.068*sin(a))
        for i in range(5):
            amount=(.2+.22*i)
            add('Tail%d'%i,amount*.054*sin(2*phase-.73*i),.041*amount*cos(phase-.69*i),.032*amount*sin(phase-.57*i))
    return p,(x,y,z),blink

def bake(a):
    ad=a.animation_data_create()
    sc.render.fps=FPS
    sc.render.fps_base=1.
    sc.frame_start=0
    actions={}
    for name,length in durations.items():
        action=bpy.data.actions.new(name)
        action.use_fake_user=True
        actions[name]=action
        ad.action=action
        # Fast stance lasts only a fraction of a frame. Bake more samples in
        # place on the timeline, without changing stride time or speed.
        rate=(3 if name=='sprint' else 2 if name in ('run','land','carry') else 1) if '--renaissance' in args else 1
        for sample in range(rate*length+1):
            f=sample/rate
            p,offset,blink=keypose(name,f/length)
            for b in a.pose.bones:
                b.rotation_mode='QUATERNION'
                b.rotation_quaternion=Euler(p.get(b.name,(0.,0.,0.)),'XYZ').to_quaternion()
                b.keyframe_insert('rotation_quaternion',frame=f,group=b.name)
                if b.name=='Pelvis':
                    b.location=offset
                    b.keyframe_insert('location',frame=f,group=b.name)
                if b.name.startswith('Eye'):
                    b.scale=(1.,1.-blink,1.)
                    b.keyframe_insert('scale',frame=f,group=b.name)
        for curve in action.fcurves:
            for k in curve.keyframe_points:k.interpolation='LINEAR'
        print('Baked action',name,length,flush=True)
    ad.action=actions['idle']
    sc.frame_end=durations['idle']
    sc.frame_set(0)
    bpy.context.view_layer.update()

def build_crate(a):
    """The basket follows a dedicated attachment joint. It has a single draw
    call and is hidden by the game when the traveller's bag is empty."""
    vs=[];fs=[];colors=[]
    anchor=Vector(spec['Hold'][1])
    def vertex(x,y,z,c,f=1.):
        vs.append(anchor+Vector((x+.011,-z-.042,y-.066)))
        colors.append((*[min(1.,q*f) for q in c],1.))
        return len(vs)-1
    def board(x,y,z,w,h,d,c):
        # Small chamfers catch a stripe of sunlight along each timber.
        r=min(w*.15,d*.15,.0065)
        ring=[(w/2-r,d/2),(-w/2+r,d/2),(-w/2,d/2-r),(-w/2,-d/2+r),
              (-w/2+r,-d/2),(w/2-r,-d/2),(w/2,-d/2+r),(w/2,d/2-r)]
        first=len(vs)
        for t in [-1,1]:
            for dx,dz in ring: vertex(x+dx,y+t*h/2,z+dz,c,1+t*.13)
        for i in range(8):
            b=first+i;e=first+(i+1)%8
            fs.append((b,b+8,e+8,e))
        fs.extend([tuple(first+i for i in range(8)),tuple(first+8+i for i in reversed(range(8)))])
    oak=(.32,.132,.039);bamboo=(.5,.236,.065);edge=(.62,.31,.083)
    dark=(.13,.052,.020);brass=(.68,.37,.075)
    board(0,-.116,0,.656,.025,.401,dark)
    for s in (-1,1):
        for i in range(4):
            board(0,-.085+i*.062,.198*s,.623,.055,.022,(oak,bamboo,oak,edge)[i])
            board(.329*s,-.085+i*.062,0,.023,.055,.365,(bamboo,oak,bamboo,edge)[i])
        for u in (-1,1):
            board(.325*s,0,.193*u,.046,.277,.05,dark)
            for y in [-.087,.076]:
                board(.325*s,y,.193*u,.050,.023,.054,brass)
        board(.352*s,.04,-.006,.042,.034,.209,dark)
        board(.372*s,.04,-.006,.02,.025,.172,brass)
        board(0,0,.215*s,.091,.088,.015,dark)
        for i in range(4):
            board(.001,.019*i-.024,.226*s,[.031,.055,.055,.031][i],.02,.010,brass)
    # Ribbed curved fruit: narrow broken stem, ochre tips and green shoulders.
    def fruit(x,y,z,turn,tilt,scale):
        start=len(vs);ngon=8
        sections=[(0,.006),(.06,.018),(.18,.036),(.36,.044),(.55,.044),(.76,.039),
                  (.88,.028),(.94,.014),(1.028,.009),(1.062,.009)]
        for j,(u,r) in enumerate(sections):
            color=[(.19,.084,.013),(.91,.42,.012),(.98,.61,.014),(.95,.604,.012),(.94,.56,.01),
                   (.975,.606,.018),(.91,.63,.03),(.51,.452,.028),(.19,.245,.023),(.083,.103,.015)][j]
            dx=(u-.5)*scale
            dy=.46*scale*(2*u-1)**2+tilt*dx
            slope=1.84*(2*u-1)+tilt
            for k in range(ngon):
                angle=tau*k/ngon; nr=r*cos(angle)/sqrt(1.+slope*slope)
                xx=dx-nr*slope;zz=r*sin(angle)
                vertex(x+cos(turn)*xx+sin(turn)*zz,y+dy+nr,z-sin(turn)*xx+cos(turn)*zz,color,.93+.065*cos(angle))
        for j in range(len(sections)-1):
            for i in range(ngon):
                v0=start+ngon*j+i;v1=start+ngon*j+(i+1)%ngon
                fs.append((v0,v1,v1+ngon,v0+ngon))
    for j in range(4):
        for side in (-1,1):
            fruit(.133*side, .046+.028*((j+(side>0))%2), .096*(j-1.5), .21*side,
                  .13*side, .245+.021*((j+1)%2))
    for j in (-1,0,1):
        fruit(.007,.133,.086*j,-.146,-.125,.221)
    m=bpy.data.meshes.new('BananaBasket');m.from_pydata(vs,[],fs);m.update()
    mat=bpy.data.materials.new('Waxed banana slats');mat.use_nodes=True
    attr=m.color_attributes.new(name='WoodAndFruit',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors):attr.data[i].color=c
    t=mat.node_tree;c=t.nodes.new('ShaderNodeVertexColor');c.layer_name='WoodAndFruit'
    t.links.new(c.outputs['Color'],t.nodes.get('Principled BSDF').inputs['Base Color'])
    m.materials.append(mat)
    crate=bpy.data.objects.new('BananaBasket',m);collection.objects.link(crate)
    crate.vertex_groups.new(name='Hold').add(list(range(len(vs))),1.,'REPLACE')
    crate.parent=a;crate.modifiers.new('Cargo • skin','ARMATURE').object=a
    return crate

def export_asset(a):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=a
    for o in collection.objects:o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=OUT+'/marinus-raw.glb',export_format='GLB',use_selection=True,
        export_yup=True,export_skins=True,export_animations=True,
        export_all_influences=False,export_influence_nb=4,
        export_animation_mode='ACTIONS',export_anim_slide_to_zero=True,
        export_optimize_animation_size=True,export_optimize_animation_keep_anim_armature=False,
        export_force_sampling=False,export_copyright='Banana Imperium | Original Blue Macaque Soft',
    )

def compact():
    """Lossless topology; 8-bit normalised vertex colour and exact-sum weights.
    This is baseline glTF: no decoder, extension, web worker or external request."""
    stream=open(OUT+'/marinus-raw.glb','rb').read()
    length=struct.unpack_from('<I',stream,12)[0]
    scene=json.loads(stream[20:20+length])
    data=stream[28+length:]
    updated={}
    for m in scene['meshes']:
        for primitive in m['primitives']:
            for name,index in primitive['attributes'].items():
                if name not in ('WEIGHTS_0','COLOR_0','JOINTS_0'):continue
                info=scene['accessors'][index]
                i=info['bufferView'];view=scene['bufferViews'][i]
                if i in updated or info['componentType']==5121:continue
                assert not info.get('byteOffset',0) and not view.get('byteStride',0)
                offset=view.get('byteOffset',0)
                fmt={'VEC3':'3','VEC4':'4'}[info['type']]+{5126:'f',5123:'H'}[info['componentType']]
                tmp=bytearray()
                for vec in struct.iter_unpack('<'+fmt,data[offset:offset+view['byteLength']]):
                    if name=='JOINTS_0':tmp.extend(vec);continue
                    values=[max(0,min(255,round(v*255))) for v in vec]
                    if name=='WEIGHTS_0':values[values.index(max(values))]+=255-sum(values)
                    if len(values)==3:values.append(255)
                    tmp.extend(values)
                updated[i]=tmp
                info['componentType']=5121
                info['type']='VEC4'
                if name!='JOINTS_0':info['normalized']=True
    packed=bytearray()
    for i,view in enumerate(scene['bufferViews']):
        old=view.get('byteOffset',0)
        blob=updated[i] if i in updated else data[old:old+view['byteLength']]
        view['byteOffset']=len(packed);view['byteLength']=len(blob)
        packed.extend(blob);packed.extend(bytes((-len(packed))%4))
    # Blender doesn't serialize shape-key drivers in ACTIONS mode. Transcribe
    # the authored aperture driver into a glTF weight channel so the same eye
    # blink is present in Three, Blender and external glTF viewers.
    index={node.get('name'):i for i,node in enumerate(scene['nodes'])}
    if 'MarinusLids' in index:
        for clip in scene.get('animations',[]):
            if any(c['target']=={'node':index['MarinusLids'],'path':'weights'} for c in clip['channels']):continue
            key=next((c for c in clip['channels'] if c['target']=={'node':index['Eye_L'],'path':'scale'}),None)
            if not key: continue
            sampler=clip['samplers'][key['sampler']]
            ac=scene['accessors'][sampler['output']]
            off=scene['bufferViews'][ac['bufferView']]['byteOffset']+ac.get('byteOffset',0)
            weights=[min(1.,max(0.,(1.-struct.unpack_from('<f',packed,off+12*i+4)[0])*1.12)) for i in range(ac['count'])]
            if max(weights)<.001: continue
            view=len(scene['bufferViews'])
            scene['bufferViews'].append({'buffer':0,'byteOffset':len(packed),'byteLength':len(weights)*4})
            packed.extend(struct.pack('<%df'%len(weights),*weights))
            clip['channels'].append({'sampler':len(clip['samplers']),'target':{'node':index['MarinusLids'],'path':'weights'}})
            clip['samplers'].append({'input':sampler['input'],'interpolation':'LINEAR','output':len(scene['accessors'])})
            scene['accessors'].append({'bufferView':view,'componentType':5126,'count':len(weights),'type':'SCALAR'})
    scene['buffers'][0]['byteLength']=len(packed)
    meta=json.dumps(scene,ensure_ascii=False,separators=(',',':')).encode('utf-8')
    meta+=b' '*(-len(meta)%4)
    output=OUT+'/macaque.glb'
    with open(output,'wb') as f:
        f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(meta)+len(packed),len(meta),b'JSON'))
        f.write(meta);f.write(struct.pack('<I4s',len(packed),b'BIN\0'));f.write(packed)
    print('Browser skin:',os.path.getsize(output), 'bytes.')
    print('Actions:',[(c['name'],len(c['channels'])) for c in scene.get('animations',[])])

if __name__=='__main__':
    if '--renaissance' in args:
        sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
        from avatar_renaissance import upgrade
        armature=bpy.data.objects['Marinus']
        upgrade(armature,collection)
        # Reconstruct the supporting polygon from the already-rigged foot mesh.
        paws=next(o for o in collection.objects if 'dermis' in o.name)
        for side,_ in sides:
            _,y,z=spec['Foot'+side][1]
            group=paws.vertex_groups['Foot'+side].index
            soles[side]=hull([(v.co.z-z,y-v.co.y) for v in paws.data.vertices
                              if any(w.group==group for w in v.groups)])
        for old in list(bpy.data.actions):
            if old.name in durations:bpy.data.actions.remove(old)
        bake(armature)
        bpy.ops.wm.save_as_mainfile(filepath=OUT+'/avatar_marinus.blend',compress=True)
    elif '--export-only' not in args:
        armature=build_skeleton()
        skin(armature)
        build_crate(armature)
        bake(armature)
        bpy.ops.wm.save_as_mainfile(filepath=OUT+'/avatar_marinus.blend',compress=True)
    else:
        armature=bpy.data.objects['Marinus']
    export_asset(armature)
    compact()

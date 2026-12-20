"""Non-destructive art pass for the original Marinus game rig.
Used by avatar_rig.py -- /tmp/output --renaissance on the 1.0 game .blend.
All shaping below uses the rest position; no change to IDs, scale or bind pose.
The 2.0 .blend already contains this pass. Use --export-only for later edits.
"""
import bpy
from math import exp, sin, cos, pi
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def curve(lo,hi,x):
    t=min(1.,max(0.,(x-lo)/(hi-lo)))
    return t*t*(3.-2.*t)

def lobe(x,w):
    return exp(-(x/w)**2)

def implant(colors, i, rgb):
    colors[i].color=(*[max(.0002,min(1.,v)) for v in rgb],1.)

def tone(mesh, name):
    channel=mesh.color_attributes.get(name) or mesh.color_attributes.new(name=name,type='BYTE_COLOR',domain='POINT')
    mesh.color_attributes.active_color=channel
    mesh.color_attributes.render_color_index=mesh.color_attributes.find(name)
    return channel.data

def painted(mat, attr):
    tree=mat.node_tree
    p=tree.nodes.get('Principled BSDF')
    if not p.inputs['Base Color'].is_linked:
        c=tree.nodes.new('ShaderNodeVertexColor');c.layer_name=attr
        tree.links.new(c.outputs['Color'],p.inputs['Base Color'])
    return p

def refine_body(objs):
    # A lit mantle of long water blue guard hair follows the shoulder blades.
    # The base and independent tapered locks are kept in registration.
    for obj in objs:
        hair='guard hairs' in obj.name
        body='painted ultramarine' in obj.name
        is_tail='tail nap' in obj.name
        palm='dermis' in obj.name
        nail='nail' in obj.name
        if not (body or hair or is_tail or palm or nail):continue
        mesh=obj.data
        colors=tone(mesh,'Dermis' if palm else 'FurColor') if not nail else None
        for v in mesh.vertices:
            x,y,z=v.co
            side=1 if x>.019 else -1
            r=abs(x-.019)
            color=Vector(colors[v.index].color[:3]) if colors else None
            if palm or nail:
                finger=curve(.68,.47,z)*curve(.35,.44,r)*curve(.29,.50,z)
                # The distal span turns inwards on the relaxed grasp; retain thumb gap.
                toe=curve(.13,-.29,y)*curve(.19,.085,z)
                v.co.x-=side*(.018*finger+.003*toe)
                v.co.y+=.023*finger
                v.co.z+=.003*finger
                if nail: continue
                knuckle=curve(.42,.55,r)*lobe(z-.603,.095)+lobe(z-.086,.045)*curve(-.1,-.28,y)
                color=color.lerp(Vector((.242,.32,.412)),min(.42,.3*knuckle))
                cuff=curve(.568,.711,z)+curve(.081,.16,z)*curve(.23,.18,z)
                color=color.lerp(Vector((.019,.098,.301)),min(.89,cuff*.94))
                color*=.99+.033*sin(x*151.+z*24.)*cos(41.*y-39.*z)
                implant(colors,v.index,color)
                continue
            if is_tail or y>.307:
                ramp=curve(.24,.81,y)*curve(.76,1.08,z)
                color=color.lerp(Vector((.042,.32,.633)),.5*ramp)
                plume=curve(1.122,1.301,z)
                color=color.lerp(Vector((.185,.628,.894)),plume*.87)
                # A continuous taper from the last tail joint.
                taper=curve(.69,.88,y)*curve(1.12,.864,z)
                v.co.z+=taper*.011
                implant(colors,v.index,color)
                continue
            # Lift the occiput and give it a centre parting, softer temples and
            # a subtle asymmetric wave rather than the old spherical dome.
            head=curve(1.29,1.49,z)
            top=curve(1.767,1.983,z)
            sideburn=curve(.217,.304,r)*lobe(z-1.566,.113)*curve(.017,-.167,y)
            v.co.x+=side*(.018*sideburn-.014*head*curve(.23,.35,r)*curve(1.63,1.85,z))-.033*top
            v.co.z+=.026*top*lobe(x+.037,.104)-.035*sideburn
            v.co.y+=.027*top
            nape=curve(-.032,.164,y)*head
            # Broad silvery-blue streaks break up the crown, shoulder and back at gameplay distance.
            streak=lobe(r-(.062+.88*(1.859-z)+.012*sin(16*z)),.105)
            color=color.lerp(Vector((.031,.29,.726)),.72*nape*streak)
            color=color.lerp(Vector((.055,.33,.711)),.80*top)
            color=color.lerp(Vector((.181,.526,.804)),.74*sideburn)
            shoulder=lobe(z-1.193+.23*(r-.205),.118)*curve(.08,.27,r)
            rear=curve(.03,.171,y)*curve(.66,.93,z)*curve(1.40,1.19,z)
            stripe=lobe(r-.15-.36*(z-1.067),.087)
            color=color.lerp(Vector((.041,.268,.652)),.62*shoulder)
            color=color.lerp(Vector((.079,.404,.711)),.59*rear*stripe)
            # Original short cuffs were abruptly separated from the wrist skin.
            cuff=curve(.439,.52,r)*curve(.837,.663,z)
            color=color.lerp(Vector((.03,.115,.314)),.71*cuff)
            bib=curve(-.092,-.152,y)*curve(.205,.083,r)*lobe(z-1.089,.247)
            color=color.lerp(Vector((.235,.56,.81)),.89*bib)
            # Less blocky shoulders; add shallow pectoral, scapular and elbow planes.
            collar=lobe(z-1.264,.092)*lobe(r-.319,.085)
            v.co.z-=.026*collar
            v.co.x-=side*.011*collar
            v.co.y-=.024*lobe(z-1.079,.139)*lobe(r-.113,.092)*curve(-.04,-.132,y)
            v.co.y+=.014*stripe*rear
            v.co.y+=.013*lobe(z-1.006,.082)*curve(.29,.408,r)*curve(-.04,.082,y)
            if hair:
                # Restore tonal variation even under flat hemispheric lighting.
                color*=.94+.111*sin(189*x+97*y+63*z)+.045*sin(31*y+68*z)
            implant(colors,v.index,color)
        mesh.update()

def refine_face(objs, arm, collection):
    by=lambda q:next(o for o in objs if q in o.name)
    muzzle=by('velvet muzzle')
    nose=by('button nose')
    smile=by('smile')
    ear=by('Inner ear')
    eyes=by('glossy dark')
    catch=by('highlights')
    def shape(p):
        x,y,z=p
        d=abs(x-.015)
        s=1 if x>.015 else -1
        if d>.277 and y>-.126:
            # Cup the helix toward the viewer rather than pushing up the whole ear.
            h=curve(.29,.4,d)
            return Vector((x+s*.008*h,y-.022*h,z-.013*h*curve(1.68,1.57,z)))
        m=curve(-.268,-.365,y)
        cheek=lobe(z-1.603,.057)*lobe(d-.142,.059)
        arch=lobe(d-.10,.076)*lobe(z-1.763,.032)
        jaw=curve(1.599,1.433,z)
        cap=curve(1.757,1.827,z)
        return Vector((
            x+s*(.009*cheek-.004*jaw-.014*cap*curve(.03,.138,d)),
            y-m*(.037*lobe(z-1.568,.085)*lobe(d,.142)+.012*cheek
                  +.006*arch-.005*lobe(z-1.704,.044)*lobe(d-.099,.046))
                +cap*(.016+.015*lobe(d,.056)),
            z+.008*jaw-.005*cap+.005*arch-.020*cap*lobe(d,.046)))
    colors=tone(muzzle.data,'Pigment')
    for v in muzzle.data.vertices:
        x,y,z=v.co
        d=abs(x-.015)
        v.co=shape(v.co)
        c=Vector(colors[v.index].color[:3])
        if d>.277:
            concha=lobe(d-.359,.05)*lobe(z-1.687,.064)*curve(.03,-.061,y)
            c=c.lerp(Vector((.35,.144,.158)),.61*concha)
        else:
            m=curve(-.27,-.364,y)
            blush=lobe(d-.15,.05)*lobe(z-1.596,.034)*m
            lip=m*lobe(d,.111)*lobe(z-1.548,.061)
            brow=lobe(d-.1,.098)*lobe(z-1.754,.036)*m
            socket=m*lobe(d-.10,.062)*lobe(z-1.70,.052)
            c=c.lerp(Vector((.42,.552,.624)),.65*lip)
            c=c.lerp(Vector((.111,.234,.354)),.62*brow)
            c=c.lerp(Vector((.69,.258,.28)),.34*blush)
            c*=1.-.44*socket
            c=c.lerp(Vector((.05,.198,.389)),.66*curve(1.764,1.833,z))
        implant(colors,v.index,c)
    for v in ear.data.vertices:v.co=shape(v.co)
    # Pinna and helix move as one: a small reactive ear flick rides the blink
    # channel, falling smoothly to zero at the ear root. No extra joints.
    for obj in (ear,muzzle):
        for suffix,sign in (('_L',-1),('_R',1)):
            drive=obj.vertex_groups.get('Eye'+suffix) or obj.vertex_groups.new(name='Eye'+suffix)
            for v in obj.data.vertices:
                d=(v.co.x-.015)*sign
                if d<.277:continue
                weight=.087*curve(.29,.386,d)
                if weight<.002:continue
                drive.add([v.index],weight,'REPLACE')
                obj.vertex_groups['Head'].add([v.index],1.-weight,'REPLACE')
    for v in smile.data.vertices:
        x,y,z=shape(v.co)
        v.co=(x,y-.0015,z+.0024*lobe(x-.015,.048))
    muzzle.data.update();ear.data.update();smile.data.update()
    colors=tone(nose.data,'Pigment')
    painted(nose.data.materials[0],'Pigment').inputs['Roughness'].default_value=.49
    for v in nose.data.vertices:
        x,y,z=v.co
        dx=x-.015;d=abs(dx)
        wing=curve(1.588,1.621,z)
        pit=lobe(d-.018,.007)*lobe(z-1.606,.005)*curve(-.405,-.429,y)
        v.co=shape((x+dx*(.19*wing-.117),y+.007*pit,z+.003*wing-.004*lobe(d,.009)))
        c=Vector((.021,.042,.076))*(.8+.42*wing)
        implant(colors,v.index,c*(1-.98*pit))
    nose.data.update()
    # Rest-surface sampling gives a consistent edge without visible floating pieces.
    bvh=BVHTree.FromPolygons([v.co.copy() for v in muzzle.data.vertices],[tuple(p.vertices) for p in muzzle.data.polygons])
    def depth(x,z):
        hit,_,_,_=bvh.ray_cast(Vector((x,-1.,z)),Vector((0,1,0)),1.0)
        return hit.y if hit else -.37
    w=.047;h=.0525
    def centre(side):
        return .015+.099*side, 1.7042+(.0018 if side>0 else 0)
    def eye_coord(side,u,v,rim=0):
        cx,cz=centre(side)
        x=cx+w*u
        z=cz+h*v+side*.0045*u
        return Vector((x,depth(x,z)-.018*max(0.,1.-u*u-v*v)-rim,z))
    # Radial colour bands are mesh-space paint; no new eye map or extra draw.
    colors=tone(eyes.data,'Pigment')
    painted(eyes.data.materials[0],'Pigment').inputs['Roughness'].default_value=.36
    iris=[(.0001,(.003,.004,.008)),(.618,(.003,.004,.008)),(.676,(.008,.007,.012)),
          (.695,(.042,.016,.009)),(.762,(.11,.039,.017)),(.847,(.086,.034,.017)),
          (.911,(.048,.022,.015)),(.953,(.019,.011,.015)),(.988,(.016,.009,.012)),
          (1.019,(.04,.026,.026))]
    normals=[]
    for vert in eyes.data.vertices:
        i=vert.index
        side=1 if i>=880 else -1
        rad,base=iris[(i//88)%10]
        ang=2*pi*(i%88)/88
        u=cos(ang)*rad; v=sin(ang)*rad
        v-=.052*lobe(rad,.71)
        vert.co=eye_coord(side,u,v,.0008-.003*curve(.945,1.02,rad))
        # Analytic forward-facing normals prevent a pinwheel of specular
        # triangles where all the radial rings converge near the pupil.
        cx,cz=centre(side)
        slope_x=(depth(cx+.024,cz)-depth(cx-.024,cz))/.048
        slope_z=(depth(cx,cz+.024)-depth(cx,cz-.024))/.048
        normals.append(tuple(Vector((slope_x+.77*u,-1.,slope_z+.685*v)).normalized()))
        fiber=.84+.16*sin(47.*ang+rad*2.)+.135*cos(24.*ang+rad*5.)+.104*sin(69.*ang)
        light=(.73-.48*sin(ang)) if rad>.676 else 1.
        c=Vector(base)*(fiber*light if rad>.676 else 1.)
        implant(colors,i,c)
    eyes.data.update()
    eyes.data.normals_split_custom_set_from_vertices(normals)
    for v in catch.data.vertices:
        x,y,z=v.co;side=1 if x>.015 else -1
        cx,cz=centre(side)
        upper=z>cz
        # Reproject the existing separate corneal glints as a larger key and a point fill.
        dx,dz=(-.0120,.01665) if upper else (.0074,-.0185)
        u=(x-cx-dx)*.90;v0=(z-cz-dz)*.94
        u1=(dx+u)/w;v1=(dz+v0-side*.0045*u1)/h
        q=eye_coord(side,u1,v1,.0013)
        p=eye_coord(side,dx/w,(dz-side*.0045*dx/w)/h);p.y-=.005*(1.-(dx/w)**2-(dz/h)**2)
        v.co=q+Vector((0,(y-p.y+.003)*.55-.0018,0))
    catch.data.update()
    # Eyeballs remain round during a blink. The existing two Eye joints keep
    # their aperture tracks; only a small fraction reaches the corneal dome.
    for obj in (eyes,catch):
        head=obj.vertex_groups.get('Head') or obj.vertex_groups.new(name='Head')
        for side in ('_L','_R'):
            group=obj.vertex_groups.get('Eye'+side)
            indices=[v.index for v in obj.data.vertices if any(g.group==group.index for g in v.groups)]
            group.add(indices,.024,'REPLACE')
            head.add(indices,.976,'REPLACE')
    # Real upper & lower lid geometry, with one morph continuum covering
    # both eyes. Shaped to cover the corneal bulge, not a collapsing pupil.
    vs=[];fs=[];end=[];pigment=[]
    for side in (-1,1):
        for upper in (True,False):
            samples=41
            for row,t in enumerate((0,.062,.21,.44,.74,1)):
                for col in range(samples):
                    a=pi*(col/(samples-1)-.5)
                    u=sin(a)
                    span=cos(a)
                    v=(.854*span if upper else -.97*span)
                    boundary=span*(1.148 if upper else -1.133)
                    fold=-.143*(1-u*u)+(-.012 if upper else .01)*span
                    x=u*(1+.112*t)
                    z=v*(1-t)+boundary*t
                    closed=fold*(1-t)+boundary*t
                    thickness=.0015+.0004*sin(pi*t)-.0049*t**2
                    thickness*=.11+.89*span**.33
                    vs.append(eye_coord(side,x,z,thickness))
                    end.append(eye_coord(side,x,closed,thickness+(.0055 if upper else .0045)*span*(1-t*.45)+.0023*sin(pi*t)**.4))
                    base=Vector((.097,.181,.245)) if upper else Vector((.157,.285,.374))
                    shade=(.21,.47,.87,1.,1.,.86)[row] if upper else (.4,.69,.79,.87,.94,.93)[row]
                    pigment.append(base*shade)
                    if col and row:
                        n=len(vs)-1
                        quad=(n-samples-1,n-samples,n,n-1)
                        fs.append(quad if upper else quad[::-1])
    mesh=bpy.data.meshes.new('Silk eyelids')
    mesh.from_pydata(vs,[],fs);mesh.update()
    p=tone(mesh,'Pigment')
    for i,c in enumerate(pigment):implant(p,i,c)
    for poly in mesh.polygons:poly.use_smooth=True
    mesh.materials.append(muzzle.data.materials[0])
    lid=bpy.data.objects.new('MarinusLids',mesh);collection.objects.link(lid)
    lid.parent=arm
    lid.vertex_groups.new(name='Head').add(list(range(len(vs))),1.,'REPLACE')
    lid.modifiers.new('Marinus • skin','ARMATURE').object=arm
    lid.shape_key_add(name='Basis')
    key=lid.shape_key_add(name='Blink')
    for i,p in enumerate(end):key.data[i].co=p
    # The editable pose and the exported GLB both follow the original blink keys.
    driver=key.driver_add('value').driver
    var=driver.variables.new();var.name='aperture';var.type='SINGLE_PROP'
    var.targets[0].id=arm;var.targets[0].data_path='pose.bones["Eye_L"].scale[1]'
    driver.expression='min(1.0, (1.0-aperture)*1.12)'

def upgrade(arm,collection):
    if 'MarinusLids' in collection.objects:
        raise ValueError('This is the updated asset; use --export-only')
    objs=[o for o in collection.objects if o.type=='MESH']
    refine_body(objs)
    refine_face(objs,arm,collection)
    # Reinvest excess triangles from smooth, small parts into the lids. Keep
    # the complete original hand/toe silhouette, fingernails and colour seams.
    for obj in objs:
        ratio=next((amount for name,amount in [('highlights',.48),('nail keratin',.77),
            ('stone blue dermis',.743),('painted ultramarine',.927)] if name in obj.name),None)
        if ratio is None:continue
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True);bpy.context.view_layer.objects.active=obj
        mod=obj.modifiers.new('Curvature-weighted topology','DECIMATE');mod.ratio=ratio
        bpy.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    arm['art_edition']='Visual Renaissance • 2.0.0'
    bpy.context.view_layer.update()

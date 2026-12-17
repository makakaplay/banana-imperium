"""Reproducible rest-space sculpt of the game's *own* rig, in metres (Y up).

Run from repo root: python tools/avatar_universe.py [2.9-base.glb] [output.glb]
Python 3 + NumPy only. Default source is the immutable c1d9671 release. Neither
the node graph, inverse binds, animation samples nor topology are regenerated.
All shaping/paint is baked here so slower clients don't run it at boot.
"""
from pathlib import Path
import hashlib, json, struct, subprocess, sys
import numpy as np

def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def lobe(x,center,width):
    return np.exp(-((x-center)/width)**2)

def mix(a,b,t):
    return a+(b-a)*np.asarray(t)[...,None]

def linear(value):
    rgb=np.array(list(bytes.fromhex(value)))/255
    return np.where(rgb>.04045,((rgb+.055)/1.055)**2.4,rgb/12.92)

def unit(n):
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-10)

def face_mask(x,y,z):
    return lobe(x,.158,.061)*lobe(y,1.595,.044)*smooth(.277,.386,z)

def shape(key,p):
    x,y,z=p.T
    r=np.abs(x-.015)
    s=np.sign(x-.015)
    a,b,c=x.copy(),y.copy(),z.copy()
    if key in (0,6):
        # Push the helix into the silhouette and turn the open shell forward.
        ear=r>.25
        a[ear]+=s[ear]*(.013+.095*(r[ear]-.318))
        b[ear]+=(y[ear]-1.71)*.135-.008
        c[ear]+=.024-.22*(r[ear]-.32)
        if key==6:
            # Rounded, shorter chin. Full cheeks feather into the eye mask.
            cheek=face_mask(r,y,z)
            chin=smooth(1.554,1.424,y)
            a+=s*(.011*cheek+.006*chin)
            b+=.026*chin+.003*cheek
            c+=.015*cheek+.009*chin
    elif key in (1,4,10):
        # Apply the same transform to eye, catchlights and both blink poses.
        xm=.015+s*.099
        a=xm+(x-xm)*1.088
        b=1.703+(y-1.705)*1.076
        c+=.0016
        if key==1:
            c+=.0006
    elif key==3:
        a=.015+(x-.015)*.954
        b+=.002
    elif key==5:
        a=.015+(x-.015)*.93
        b+=.004-.003*lobe(r,0,.036)
        c+=.0014
    elif key in (7,11,12):
        # Exact warp shared by the undercoat and the tapered guide cards.
        tail=np.ones_like(y) if key==12 else smooth(-.29,-.39,z)
        cap=smooth(1.785,2.025,y)
        cheek=smooth(.15,.295,r)*lobe(y,1.571,.099)*smooth(.004,.209,z)
        earline=smooth(1.468,1.678,y)*smooth(.11,.29,r)*smooth(.19,.035,z)
        a+=s*(.008*cheek+.008*earline)+cap*(.016+.023*smooth(.0,-.139,z))
        b+=.023*cheek+.013*cap*lobe(x,-.025,.087)
        c+=.009*cheek+.011*cap*np.sin(x*11+z*2)
        belly=lobe(y,.889,.163)*smooth(.314,.233,r)*smooth(-.234,-.048,z)
        shoulder=lobe(r,.315,.135)*lobe(y,1.317,.136)
        a+=(x-.015)*.105*belly
        b-=.026*shoulder
        c+=.031*belly-.006*shoulder
        # A soft hooked end is readable from the default chase camera.
        hook=tail*smooth(.75,1.343,y)
        a-=.064*hook
        b+=.035*hook
        c+=.068*hook
    elif key in (8,9):
        # The thumb and four distal fingers turn in together with their nails.
        fingers=smooth(.59,.397,y)*smooth(.286,.39,y)
        toe=smooth(.083,.16,z)*smooth(.079,.029,y)
        thumb=smooth(.46,.395,r)*smooth(.61,.477,y)*smooth(.28,.39,y)
        a-=s*(.019*fingers-.011*thumb-.003*toe)
        b+=.008*fingers
        c-=.014*fingers-.004*thumb
    return np.stack((a,b,c),axis=1)

def warp(key,p,n):
    # Rotate the existing artist normals with the local deformation Jacobian.
    # This preserves combed cards, intentionally soft seams and split normals.
    axes=[(shape(key,p+.0001*u)-shape(key,p-.0001*u))/.0002 for u in np.eye(3)]
    dx,dy,dz=axes
    rot=unit(np.cross(dy,dz)*n[:,0:1]+np.cross(dz,dx)*n[:,1:2]+np.cross(dx,dy)*n[:,2:3])
    return shape(key,p),rot

def paint(key,p,old):
    x,y,z=p.T
    r=np.abs(x-.015)
    if key in (6,10):
        # Peach on cream rather than a second patch of blue fur. Keep the
        # narrow eye socket and the cheek blush visible even in flat light.
        tone=np.clip((old[:,0]+.8*old[:,1]+.55*old[:,2])*.81,0,1)
        color=mix(linear('ae7669'),linear('ffdfb4'),.23+.72*tone)
        color=mix(color,linear('ffdfbe'),.47*smooth(.297,.429,z))
        brow=lobe(r,.112,.083)*lobe(y,1.757,.04)
        socket=lobe(r,.099,.063)*lobe(y,1.703,.056)
        color=mix(color,linear('985441'),.28*brow+.47*socket)
        color=mix(color,linear('ef7967'),.73*face_mask(r,y,z))
        # Cut-out ears have an amber rim around a recessed, shaded pink bowl.
        if key==6:
            bowl=lobe(r,.351,.072)*lobe(y,1.684,.072)*smooth(.003,.052,z)
            ear=mix(linear('684457'),linear('ebb08b'),np.clip(.24+5.9*z+.38*(y-1.69),0,1))
            ear=mix(ear,linear('b95d66'),bowl)
            color=np.where((r>.25)[:,None],ear,color)
        else:
            color=mix(color,linear('8b5355'),.5*lobe(y,1.704,.012))
        return color
    if key==4:
        # Keep the naturally dark pupils; warm existing iris rays from within.
        light=smooth(.008,.113,old[:,0])
        return old*1.04+linear('b26322')*(light*(.32+.25*smooth(1.736,1.668,y)))[:,None]
    if key in (7,11,12):
        color=old*np.array([.78,.86,1.22])
        tail=np.ones_like(y) if key==12 else smooth(-.29,-.39,z)
        cheek=smooth(.166,.293,r)*lobe(y,1.576,.121)*smooth(-.013,.191,z)
        bib=smooth(.06,.166,z)*lobe(y,1.086,.223)*lobe(r,.0,.133)
        # Diffuse gradients with broad brush marks; no random per-frame noise.
        highlight=lobe(r,.076+.76*(1.834-y)+.012*np.sin(22*y),.071)
        nape=highlight*smooth(.018,-.141,z)*smooth(1.416,1.663,y)
        wash=smooth(1.61,1.99,y)*(.46+.22*np.cos(17*x+9*y+1.6*np.sin(13*z)))
        color=mix(color,linear('347ee6'),.53*nape+.45*wash)
        color=mix(color,linear('93cfe1'),.40*cheek+.54*bib)
        color=mix(color,linear('64b7ee'),tail*smooth(.932,1.298,y)*.73)
        tick=.025*np.sin(52*y+4*np.sin(x*13)+17*z)+.019*np.sin(81*x+17*z+9*y)
        color*=1+tick[:,None]
        return color
    if key==9:
        palm=smooth(.657,.505,y)*smooth(.297,.42,y)
        toe=smooth(.153,.07,y)*smooth(-.115,.123,z)
        front=smooth(.400,.52,r)
        # A warmer pad on the inside, blue fur shading into the cuffs.
        color=mix(old,linear('927577'),.61*palm*(1-.59*front)+toe*.37)
        fold=lobe(y,.519,.012)*front+lobe(y,.452,.009)+lobe(z,.149,.014)*toe
        knuckle=lobe(y,.54,.04)*front+lobe(y,.469,.015)+lobe(z,.17,.026)*toe
        return color*(1+.19*knuckle-.16*fold)[:,None]
    return old

def sculpt(raw):
    assert hashlib.sha256(raw).hexdigest()=='823e215c2d7c80650353b147a269a2da64d63487354f5c303a81ba6828bc7cad', 'expected original 2.9.0 GLB'
    n=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+n])
    data=bytearray(raw[28+n:])
    def view(i):
        item=doc['accessors'][i]
        buf=doc['bufferViews'][item['bufferView']]
        return np.frombuffer(data,dtype={5121:'u1',5126:'<f4'}[item['componentType']],
            count=item['count']*{'VEC3':3,'VEC4':4}[item['type']],
            offset=buf.get('byteOffset',0)+item.get('byteOffset',0)).reshape(item['count'],-1)
    def write(i,v):
        assert np.isfinite(v).all()
        dest=view(i)
        dest[:]=v
        info=doc['accessors'][i]
        if 'min' in info:
            info.update(min=dest.min(0).tolist(),max=dest.max(0).tolist())
    for key,mesh in enumerate(doc['meshes']):
        if key==2:
            continue
        prim=mesh['primitives'][0]; attrs=prim['attributes']
        p=view(attrs['POSITION']).astype(float); n=view(attrs['NORMAL']).astype(float)
        pos,norm=warp(key,p,n)
        if key==10:
            blink=prim['targets'][0]
            bp,bn=warp(key,p+view(blink['POSITION']),n+view(blink['NORMAL']))
            write(blink['POSITION'],bp-pos);write(blink['NORMAL'],bn-norm)
        write(attrs['POSITION'],pos);write(attrs['NORMAL'],norm)
        if key in (1,4):
            # Restore subtle gaze control to the existing Eye_L/R pair.
            w=view(attrs['WEIGHTS_0'])
            assert np.all(w[:,2:]==0) and np.all(w[:,1]>0)
            w[:,:2]=[204,51]
        if 'COLOR_0' in attrs:
            values=view(attrs['COLOR_0'])
            rgb=paint(key,p,values[:,:3].astype(float)/255)
            values[:,:3]=np.clip(np.rint(rgb*255),0,255)
    for i,roughness in enumerate([.76,.18,.62,.48,.30,.75,.80,.89,.53,.76,.88,.86]):
        m=doc['materials'][i]
        m['pbrMetallicRoughness']['roughnessFactor']=roughness
        color={0:'bd7362',5:'683b47',8:'705768'}.get(i)
        if color:
            m['pbrMetallicRoughness']['baseColorFactor']=[*linear(color),1]
        if i in (7,10,11):
            ext=m['extensions']
            ext['KHR_materials_sheen'].update(sheenColorFactor=[.17,.195,.22],sheenRoughnessFactor=.86)
            ext['KHR_materials_specular']['specularFactor']=.235
    doc['asset']['generator']+=' / Banana Universe rest sculpt 3.0'
    head=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode()
    head+=b' '*(-len(head)%4)
    return struct.pack('<4sIII4s',b'glTF',2,28+len(head)+len(data),len(head),b'JSON')+head+struct.pack('<I4s',len(data),b'BIN\0')+data

if __name__=='__main__':
    source=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else subprocess.check_output(['git','show','c1d9671:public/assets/macaque.glb'])
    target=Path(sys.argv[2] if len(sys.argv)>2 else 'public/assets/macaque-universe.glb')
    target.write_bytes(sculpt(source))
    print(target,target.stat().st_size)


# Запись простого .glb: меши с атрибутами, картинками, скелетом, гримасами и движениями
import numpy as np, json, struct, io
from PIL import Image
CT={'f4':5126,'u4':5125,'u2':5123,'u1':5121,'i2':5122,'i1':5120}; TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}
class GLB:
    def __init__(s): s.b=b''; s.j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9729,minFilter=9987)],skins=[],animations=[],buffers=[])
    def view(s,raw,**k): s.b+=b'\0'*(-len(s.b)%4); s.j['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(raw),**k)); s.b+=raw; return len(s.j['bufferViews'])-1
    def acc(s,a,t='f4',norm=False,mm=False,target=None):
        a=np.asarray(a); 
        if norm: a=np.round(a*np.iinfo(np.dtype(t)).max)
        a=a.astype('<'+t); n=1 if a.ndim==1 else a.shape[1]; pad=a
        if a.ndim==2 and (a.itemsize*n)%4: w=4//a.itemsize*((a.itemsize*n+3)//4); pad=np.zeros((len(a),w),a.dtype); pad[:,:n]=a
        k={'target':target} if target else {}
        if pad is not a: k['byteStride']=pad.shape[1]*a.itemsize
        d=dict(bufferView=s.view(pad.tobytes(),**k),componentType=CT[t],count=len(a),type=TY[n])
        if norm: d['normalized']=True
        if mm: d.update(min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist())
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def img(s,im,fmt='JPEG',q=86):
        o=io.BytesIO(); im.save(o,fmt,**(dict(quality=q,optimize=True) if fmt!='PNG' else dict(optimize=True))); s.j['images'].append(dict(bufferView=s.view(o.getvalue()),mimeType='image/'+fmt.lower())); s.j['textures'].append(dict(source=len(s.j['images'])-1,sampler=0)); return len(s.j['textures'])-1
    def mat(s,name,tex=None,color=(1,1,1,1),rough=.7,alpha=None,double=False):
        m=dict(name=name,pbrMetallicRoughness=dict(baseColorFactor=list(color),metallicFactor=0,roughnessFactor=rough))
        if tex is not None: m['pbrMetallicRoughness']['baseColorTexture']=dict(index=tex)
        if alpha: m['alphaMode']=alpha
        if double: m['doubleSided']=True
        s.j['materials'].append(m); return len(s.j['materials'])-1
    def mesh(s,name,P,I,NR=None,UV=None,C=None,J=None,WT=None,mat=0,morph=None,skin=None,parent=None,extra={}):
        at=dict(POSITION=s.acc(P,mm=True,target=34962))
        if NR is not None: at['NORMAL']=s.acc(np.clip(NR,-1,1),'i1',norm=True,target=34962)
        if UV is not None: at['TEXCOORD_0']=s.acc(UV,target=34962) if np.min(UV)<0 or np.max(UV)>1 else s.acc(UV,'u2',norm=True,target=34962)
        if C is not None: at['COLOR_0']=s.acc(np.c_[np.clip(C,0,1),np.ones(len(C))] if C.shape[1]==3 else np.clip(C,0,1),'u1',norm=True,target=34962)
        at.update(extra)
        if J is not None: at['JOINTS_0']=s.acc(J,'u1',target=34962); at['WEIGHTS_0']=s.acc(WT,'u2',norm=True,target=34962)
        pr=dict(attributes=at,indices=s.acc(np.asarray(I).ravel(),'u4' if len(P)>65535 else 'u2',target=34963),material=mat); m=dict(name=name,primitives=[pr])
        if morph: pr['targets']=[dict(POSITION=s.acc(d,mm=True)) for d in morph.values()]; m['extras']=dict(targetNames=list(morph)); m['weights']=[0]*len(morph)
        s.j['meshes'].append(m); nd=dict(name=name,mesh=len(s.j['meshes'])-1)
        if skin is not None: nd['skin']=skin
        s.j['nodes'].append(nd); i=len(s.j['nodes'])-1; (s.j['nodes'][parent].setdefault('children',[]) if parent is not None else s.j['scenes'][0]['nodes']).append(i); return i
    def save(s,f):
        s.b+=b'\0'*(-len(s.b)%4); s.j['buffers']=[dict(byteLength=len(s.b))]; j={k:v for k,v in s.j.items() if v or k in('scene',)}; t=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode(); t+=b' '*(-len(t)%4)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(s.b))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(s.b),b'BIN\0')+s.b)
def normals(P,T):
    n=np.zeros_like(P); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); [np.add.at(n,T[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tris(F): 
    T=[]; [T.extend([(q[0],q[1],q[2])]+([(q[0],q[2],q[3])] if len(q)>3 else [])) for q in F]; return np.array(T)

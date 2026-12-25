import json,base64,io,sys
from mh import *
from PIL import Image,ImageFilter
TX=A+'textures/'
OUT='../assets/'
import os;os.makedirs(OUT,exist_ok=True)
nm=lambda v:v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
# ---- reduced skeleton
BN=['hips','spine','chest','neck','head']+[a+s for a in ['clav','arm','fore','hand','fa2','fb2','fa3','fb3','fa4','fb4','fa5','fb5','thumb','thigh','shin','foot','toe'] for s in 'LR']
SRC={'hips':'root','spine':'spine05','chest':'spine02','neck':'neck01','head':'head','clav':'clavicle','arm':'upperarm01','fore':'lowerarm01','hand':'wrist','fa2':'finger2-1','fb2':'finger2-2','fa3':'finger3-1','fb3':'finger3-2','fa4':'finger4-1','fb4':'finger4-2','fa5':'finger5-1','fb5':'finger5-2','thumb':'finger1-2','thigh':'upperleg01','shin':'lowerleg01','foot':'foot','toe':'toe2-1'}
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck','clav':'chest','arm':'clav','fore':'arm','hand':'fore','fa2':'hand','fb2':'fa2','fa3':'hand','fb3':'fa3','fa4':'hand','fb4':'fa4','fa5':'hand','fb5':'fa5','thumb':'hand','thigh':'hips','shin':'thigh','foot':'shin','toe':'foot'}
base=lambda n:n[:-1] if n[-1] in 'LR' and n[:-1] in PAR else n
par=lambda n:(PAR[base(n)]+(n[-1] if base(n)!=n and PAR[base(n)]+'L' in BN else '')) if PAR[base(n)] else None
srcname=lambda n:SRC[base(n)]+('.'+n[-1] if base(n)!=n else '')
direct={srcname(n):i for i,n in enumerate(BN)}
bones={b['name']:b for b in bm['bones']}
def mapb(n):
    m=n
    if m.startswith('finger') and m[6]!='1': return BN.index(('fa' if m[8]=='1' else 'fb')+m[6]+n[-1])
    if m.startswith('toe'): return BN.index('toe'+n[-1])
    while m not in direct: m=bones[m]['parent']
    return direct[m]
bmap=np.array([mapb(b['name']) for b in bm['bones']])
NB=len(BN);W0=np.zeros((len(V0),NB),np.float32)
rows=np.repeat(np.arange(len(V0)),np.diff(ba['wOff']));np.add.at(W0,(rows,bmap[ba['wBone']]),ba['wVal'])
BF=ba['faceVerts'].reshape(-1,4);BU=ba['faceUVs'].reshape(-1,4);BUV=ba['uvs'].reshape(-1,2)
def vnorm(v,q):
    n=np.zeros_like(v);fn=np.cross(v[q[:,2]]-v[q[:,0]],v[q[:,3]]-v[q[:,1]])
    for k in range(4):np.add.at(n,q[:,k],fn)
    return nm(n)
def weld(pv,uvi,quads_v,quads_u):  # unique (vert,uv) pairs
    key=quads_v.astype(np.int64)*100000+quads_u;u,inv=np.unique(key.ravel(),return_inverse=True)
    return (u//100000).astype(int),(u%100000).astype(int),inv.reshape(-1,4)
def tris(q):
    t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]);return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
def proxy(name,v,W):
    m,a=rd('proxies/'+name+'.pack');r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3)
    s=np.array([abs(v[p][ax]-v[q][ax])/d for ax,(p,q,d) in enumerate(m['scale'])])
    P=(v[r]*w[...,None]).sum(1)+o*s
    fs=a['faceSizes'];off=np.r_[0,np.cumsum(fs)[:-1]]
    q=np.stack([off,off+1,off+2,np.where(fs==4,off+3,off+2)],1)
    return dict(P=P,W=(W[r]*w[...,None]).sum(1),q=a['faceVerts'][q].astype(int),u=a['faceUVs'][q].astype(int),uv=a['uvs'].reshape(-1,2),dele=a['deleteVerts'],r=r,w=w)
# ---- macro morphs
def macro(p):
    g='female' if p.get('f') else 'male';w={}
    race=p['race'];old=p.get('old',0);mu=p.get('mus',.5);wt=p.get('wt',.5);ht=p.get('ht',.5)
    def tri(x,lo,mid,hi):return {lo:max(0,1-2*x),mid:1-abs(2*x-1),hi:max(0,2*x-1)}
    M=tri(mu,'minmuscle','averagemuscle','maxmuscle');T=tri(wt,'minweight','averageweight','maxweight')
    for age,aw in(('young',1-old),('old',old)):
        if aw<=0:continue
        for r,rw in race.items():w[f'macrodetails/{r}-{g}-{age}']=rw*aw
        for a,x in M.items():
            for b,y in T.items():
                if x*y*aw>1e-4:
                    w[f'macrodetails/universal-{g}-{age}-{a}-{b}']=x*y*aw
                    if ht!=.5:w[f"macrodetails/height/{g}-{age}-{a}-{b}-{'max' if ht>.5 else 'min'}height"]=x*y*aw*abs(ht-.5)*2
                    pr=p.get('prop',.65)
                    w[f"macrodetails/proportions/{g}-{age}-{a}-{b}-{'ideal' if pr>.5 else 'uncommon'}proportions"]=x*y*aw*abs(pr-.5)*2
    for k,a in p.get('t',{}).items():w[k]=a
    return {k:a for k,a in w.items() if a and has(k)}
# ---- atlas for hair, brows, lashes, eyes, shoes
AT=2048;atlas=np.zeros((AT,AT,4),np.uint8);CELL={}
def put(key,f,x,y,s,a=None,gain=1.0):
    im=Image.open(TX+f).convert('RGBA').resize((s,s),Image.LANCZOS);c=np.asarray(im).astype(np.float32)
    if a!='opaque':
        al=c[...,3:]/255;rgb=c[...,:3];prev=rgb*al;W_=al.copy()
        for r in(2,6,20):  # bleed colour outward so mipmaps have no dark fringe
            bl=lambda z:np.asarray(Image.fromarray(np.uint8(np.clip(z,0,255))).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
            num=bl(prev);den=bl(np.repeat(W_*255,3,2))/255+1e-3;fill=np.clip(num/den,0,255);rgb=np.where(al>.6,rgb,np.where(den>.02,fill,rgb))
        c=np.concatenate([np.clip(rgb*gain,0,255),c[...,3:]],2)
    else:c[...,3]=255
    atlas[y:y+s,x:x+s]=np.uint8(c);CELL[key]=(x,y,s)
put('short02','hair_short02_dye.png',0,0,1024)
for i,(k,f) in enumerate([('short01','hair_short01_dye.png'),('short03','hair_short03_dye.png'),('short04','hair_short04_dye.png'),('afro01','hair_afro01_dye.png')]):put(k,f,1024+512*(i%2),512*(i//2),512)
put('rehmanpolanski_hair_bun_brown','hair_rehmanpolanski_hair_bun_brown_dye.png',0,1024,512);put('bob02','hair_bob02_dye.png',512,1024,512)
put('shoes01','outfit_shoes01.jpg',1024,1024,512,'opaque');put('shoes05','outfit_shoes05.jpg',1536,1024,512,'opaque')
g=atlas[1024:1536,1024:2048,:3].astype(np.float32).mean(2,keepdims=True);atlas[1024:1536,1024:2048,:3]=np.uint8(np.clip(g*1.5,0,255))
for i,b in enumerate(['001','005','009','012']):put('eyebrow'+b,'eyebrows_eyebrow'+b+'.png',256*i,1536,256)
put('eyelashes01','eyelashes_eyelashes01.png',1024,1536,256)
for i,e in enumerate(['brown','darkbrown','blue','green']):put('eye_'+e,'eyes_'+e+'.png',256*i,1792,256,'opaque')
# ---- clothing textures
def cloth(dye,holes,flat,size=1024):
    im=Image.open(TX+dye).convert('L').resize((size,size),Image.LANCZOS);a=np.asarray(im).astype(np.float32)
    for x0,y0,x1,y1 in holes:  # paint over printed logos and stripes with the surrounding cloth tone
        s=lambda v:int(v*size);X0,Y0,X1,Y1=s(x0),s(y0),s(x1),s(y1);h,w=Y1-Y0,X1-X0
        yy=np.linspace(0,1,h)[:,None];xx=np.linspace(0,1,w)[None]
        L,R,T_,B=a[Y0:Y1,X0-2:X0-1],a[Y0:Y1,X1+1:X1+2],a[Y0-2:Y0-1,X0:X1],a[Y1+1:Y1+2,X0:X1]
        med=lambda z,ax:np.repeat(np.median(z,1-ax,keepdims=True),1,1) if 0 else np.full(z.shape,np.median(z))
        fill=(med(L,0)*(1-xx)+med(R,0)*xx+med(T_,1)*(1-yy)+med(B,1)*yy)/2
        a[Y0:Y1,X0:X1]=fill+np.random.default_rng(3).normal(0,1.2,(h,w))
    a=a.mean()*0+flat[0]+(a-np.median(a[a>90]))*flat[1];return Image.fromarray(np.uint8(np.clip(a,0,255)))
CH=[]
def build(p):
    v=morph(macro(p));F=p.get('f')
    hi=p.get('hi',True);meshes=[]
    s=.1
    outs=[proxy('outfit_'+p['outfit'],v,W0),proxy('shoes_'+p.get('shoes','shoes01'),v,W0)]
    dele=np.zeros(len(v),bool)
    for o in outs:dele[o['dele']]=True
    hairn=p.get('hair');bnorm=vnorm(v,BF)
    # skin
    if hi:
        keep=~dele[BF].all(1)&(BF<13380).all(1);f=BF[keep];u=BU[keep];P,W,N,UV=v,W0,bnorm,BUV
    else:
        b=proxy('body_male1591',v,W0);dv=dele[b['r'][:,0]];keep=~dv[b['q']].all(1);f=b['q'][keep];u=b['u'][keep];P,W,UV=b['P'],b['W'],b['uv'];N=nm((bnorm[b['r']]*b['w'][...,None]).sum(1))
    vi,ui,q=weld(P,None,f,u);col=np.ones((len(vi),3))
    pos=P[vi]
    if p.get('beard'):
        hd=v[bm['joints']['head____head']].mean(0);mouth=v[bm['joints']['jaw____tail']].mean(0) if 'jaw____tail' in bm['joints'] else hd
        eye=v[bm['joints']['eye.L____head']].mean(0);r=(eye[1]-pos[:,1])/(eye[1]-mouth[1]) # 0 eyes .. 1 chin
        m=np.clip((r-.50)/.16,0,1)*np.clip((1.45-r)/.2,0,1)*np.clip((pos[:,2]-hd[2]+.35)/.35,0,1)*(W[vi][:,BN.index('head')]>.45)
        nose=np.exp(-(pos[:,0]/.17)**2-((r-.52)/.09)**2);lips=np.exp(-((pos[:,0])/.27)**4-((r-.72)/.055)**4)
        m=np.clip(m-nose-lips,0,1)*p['beard'];col=1-m[:,None]*(1-np.array(p.get('beardc',[.25,.2,.17]))*.8)
    meshes.append(('skin',pos,N[vi],np.c_[UV[ui][:,0],UV[ui][:,1]],col,W[vi],tris(q)))
    # outfit
    o=outs[0];vi,ui,q=weld(o['P'],None,o['q'],o['u']);n=vnorm(o['P'],o['q'])
    uv=o['uv'][ui];sh=np.array(p['shirt'])/255.;pa=np.array(p['pants'])/255.
    pant={'male_casualsuit04':uv[:,1]<.53,'male_casualsuit06':uv[:,1]<.53,'male_casualsuit03':(uv[:,1]>.44)&(uv[:,0]<.72)&(uv[:,0]>.05)}[p['outfit']]
    if p['outfit']=='male_casualsuit03':pant=o['P'][vi][:,1]<PANTY(v)
    if p['outfit']=='male_casualsuit03':
        # decide per connected uv island
        pant=island(q,uv,o['P'][vi],v)
    meshes.append(('cloth_'+p['outfit'],o['P'][vi]+n[vi]*.03,n[vi],uv,np.where(pant[:,None],pa,sh),o['W'][vi],tris(q)))
    # details
    D=[(outs[1],p.get('shoes','shoes01'),p.get('shoec',[1,1,1]),0)]
    hc=p.get('hairc',[.1,.08,.07])
    D.append((proxy('eyebrows_'+p.get('brow','eyebrow001'),v,W0),p.get('brow','eyebrow001'),[c*.8 for c in hc] if max(hc)<.6 else hc,0.004))
    if hi:D.append((proxy('eyelashes_eyelashes01',v,W0),'eyelashes01',[.08,.06,.05],0))
    D.append((proxy('eyes_high-poly' if False else 'eyes_low-poly',v,W0),'eye_'+p.get('eye','brown'),[.92,.92,.92],0))
    if hairn:D.append((proxy('hair_'+hairn,v,W0),hairn,hc,0))
    acc=[]
    for d,cell,c,push in D:
        vi,ui,q=weld(d['P'],None,d['q'],d['u']);n=vnorm(d['P'],d['q'])
        if cell==hairn: # soften hair shading: blend with a sphere around the head
            ce=v[bm['joints']['head____head']].mean(0);n=nm(n*.45+nm(d['P']-ce)*.55)
        if cell.startswith('eyebrow') or cell.startswith('eyelash'):n=nm(n*0+np.array([0,.25,1]))
        x,y,sz=CELL[cell];uv=np.clip(d['uv'][ui],0.002,.998);uv=np.c_[(x+uv[:,0]*sz)/AT,1-(y+(1-uv[:,1])*sz)/AT]
        acc.append((d['P'][vi]+n[vi]*push,n[vi],uv,np.tile(c,(len(vi),1)),d['W'][vi],tris(q)))
    off=0;I=[]
    for a in acc:I.append(a[5]+off);off+=len(a[0])
    meshes.append(('detail',)+tuple(np.concatenate([a[k] for a in acc]) for k in range(5))+(np.concatenate(I),))
    # joints
    J=np.array([v[bm['joints'][bones[srcname(n)]['head']]].mean(0) for n in BN])
    floor=min(m[1][:,1].min() for m in meshes)
    tail=lambda n:v[bm['joints'][bones[n]['tail']]].mean(0)
    H=v[:13380,1].max()-floor;sc=p['cm']/100/H if 'cm' in p else s
    J=(J-[0,floor,0])*sc
    jd={n:J[i] for i,n in enumerate(BN)}
    ctr={k:((v[i]-[0,floor,0])*sc).tolist() for k,i in {}.items()}
    eye=(v[bm['joints']['eye.L____head']].mean(0)-[0,floor,0])*sc
    hv=v[:13380][W0[:13380,BN.index('head')]>.6];top=(hv.max(0)-[0,floor,0])*sc;bot=(hv.min(0)-[0,floor,0])*sc
    R=[]
    for name,P,N,uv,col,W,t in meshes:
        P=(P-[0,floor,0])*sc
        W=np.asarray(W);ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w=w/np.maximum(w.sum(1,keepdims=True),1e-6);wi=np.round(w*255).astype(int);wi[:,0]+=255-wi.sum(1)
        R.append((name,P,N,uv,col,ix,wi,t))
    HD=lambda n,e='head':v[bm['joints'][n+'____'+e]].mean(0)
    p['fx']=[]
    for S in '.L','.R':
        k=HD('finger2-1'+S)-HD('finger5-1'+S);k/=np.linalg.norm(k);d1=HD('finger3-1'+S,'tail')-HD('finger3-1'+S);d3=HD('finger3-3'+S,'tail')-HD('finger3-3'+S);k*=np.sign(np.cross(d1,d3)@k)
        a=HD('finger1-2'+S,'tail')-HD('finger1-2'+S);t=np.cross(d1/np.linalg.norm(d1),k);t=-t;tk=np.cross(a/np.linalg.norm(a),(HD('finger5-1'+S)-HD('finger1-2'+S)));tk/=np.linalg.norm(tk)
        p['fx']+=[[round(float(x),4) for x in k],[round(float(x),4) for x in tk]]
    CH.append((p,J,eye,top,bot,R,H*sc))
def PANTY(v):return v[bm['joints']['upperleg01.L____head']].mean(0)[1]
def island(q,uv,P,v):
    n=len(uv);par_=np.arange(n)
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]])
    lab=np.arange(n)
    while True:
        m=np.minimum(lab[e[:,0]],lab[e[:,1]]);new=lab.copy();np.minimum.at(new,e[:,0],m);np.minimum.at(new,e[:,1],m)
        if (new==lab).all():break
        lab=new
    hip=v[bm['joints']['upperleg01.L____head']].mean(0)[1];r=np.zeros(n,bool)
    for l in np.unique(lab):
        s=lab==l;r[s]=P[s][:,1].min()<hip-3
    return r
exec(open('cast.py').read())
# ---- pack
blob=bytearray();idx=[]
SEEN={}
def add(a):
    k=(a.dtype.str,a.tobytes())
    if k in SEEN:return SEEN[k]
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(a.tobytes());SEEN[k]=o;return o
tot=0
for p,J,eye,top,bot,R,H in CH:
    ms=[]
    for name,P,N,uv,col,ix,wi,t in R:
        lo=P.min(0);sz=float((P.max(0)-lo).max());q=np.round((P-lo)/sz*65535).astype('<u2');n=np.round(N*127).astype('i1');tot+=len(t)
        ms.append(dict(m=name,n=len(P),t=len(t)*3,lo=[round(float(x),5) for x in lo],s=round(sz,6),p=add(q),no=add(n),uv=add(np.round(np.clip(uv,0,1)*65535).astype('<u2')),c=add(np.uint8(np.clip(col,0,1)*255)),si=add(ix.astype('u1')),sw=add(wi.astype('u1')),i=add(t.astype('<u2'))))
        assert len(P)<65536
    idx.append(dict(id=p['id'],skin=p['skin'],tint=p.get('tint',[1,1,1]),j=[[round(float(x),4) for x in j] for j in J],eye=[round(float(x),4) for x in eye],top=[round(float(x),4) for x in top],bot=[round(float(x),4) for x in bot],h=round(float(H),3),x=p.get('x',{}),fx=p['fx'],meshes=ms))
    print(p['id'],round(H,2),[ (m['m'],m['t']//3) for m in ms])
print('tris',tot,'blob',len(blob))
import zlib;print('gz',len(zlib.compress(bytes(blob),9)))
open(OUT+'people.js','w').write('window.LS_PEOPLE='+json.dumps(dict(bones=BN,parent=[BN.index(par(n)) if par(n) else -1 for n in BN],chars=idx),separators=(',',':'))+';window.LS_PEOPLE.bin="'+base64.b64encode(bytes(blob)).decode()+'";\n')
T={}
def skin(s):
    a=np.asarray(Image.open(TX+'skin_'+s+'.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype(np.float32);k=.36 if 'african' in s else .14
    g=a@np.array([.3,.59,.11],np.float32);a=a*(1-k)+g[...,None]*np.array([1.06,.99,.93],np.float32)*k
    return Image.fromarray(np.uint8(np.clip(a,0,255)))
def img(k,im,q=82,fmt='WEBP',**kw):
    b=io.BytesIO();im.save(b,fmt,quality=q,method=6,**kw);T[k]=base64.b64encode(b.getvalue()).decode();print(k,im.size,len(b.getvalue())//1024,'KB')
img('detail',Image.fromarray(atlas),80,exact=True)
np.random.seed(1)
img('male_casualsuit04',INM);img('male_casualsuit04_n',Image.open(TX+'outfit_male_casualsuit04_normal.jpg').resize((1024,1024)),80)
img('male_casualsuit03',OFF);img('male_casualsuit03_n',OFN,75)
for s in sorted(set(p['skin'] for p,*_ in CH)):img('skin_'+s,skin(s),84)
open(OUT+'people-tex.js','w').write('window.LS_PTEX='+json.dumps(T,separators=(',',':'))+';\n')
print({f:os.path.getsize(OUT+f)//1024 for f in os.listdir(OUT)})

import json,base64,io,os
import numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
R=os.environ.get('PH_DIR','source/polyhaven/');O='../assets/'
T={}
def w(k,im,q,**kw):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);T[k]=base64.b64encode(b.getvalue()).decode();print(k,im.size,len(b.getvalue())//1024,end=' | ')
L=lambda f,s:np.asarray(Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32)
# name: source, target colour, contrast, colour kept, normal size
MAT={'block':('concrete_block_wall',(196,190,174),.75,.15,512),'slab':('concrete_wall_008',(158,154,145),1.1,.35,512),'floor':('concrete_floor_worn_001',(124,126,124),1.7,.2,512),'floor2':('smooth_concrete_floor',(118,114,107),.8,.25,512),
'court':('asphalt_02',(92,96,99),.9,.3,512),'yard':('park_dirt',(170,144,108),.8,.55,1024),'gravel':('sandy_gravel',(168,150,120),1.2,.6,512),'wood':('wood_table_worn',(112,76,48),1.1,.8,512),'boards':('wood_floor_worn',(122,86,56),.8,.75,512),
'paint':('painted_concrete',(104,126,130),.2,.2,512),'iron':('corrugated_iron',(128,133,134),.8,.4,512),'lino':('linoleum_brown',(134,118,98),1.6,.5,256)}
for k,(s,c,ct,kp,ns) in MAT.items():
    d=L(R+f'tex/{s}_d.jpg',1024);a=L(R+f'tex/{s}_a.jpg',1024)/255;g=d.mean(2,keepdims=True);d=g*(1-kp)+d*kp;m=d.mean((0,1));d=(d/m-1)*ct+1;d*=(a/a.mean())**.8;d=np.clip(d*np.array(c),0,255)
    w(k,Image.fromarray(np.uint8(d)),72);n=L(R+f'tex/{s}_n.jpg',ns);sd=(n[...,:2]-n[...,:2].mean((0,1))).std();n[...,:2]=127.5+(n[...,:2]-n[...,:2].mean((0,1)))*np.clip(17/max(sd,.5),1,6);w(k+'_n',Image.fromarray(np.uint8(n.clip(0,255))),78)
    if k in('floor','court','wood','lino'):
        r=L(R+f'tex/{s}_r.jpg',512);w(k+'_r',Image.fromarray(np.uint8(np.clip((r/r.mean()-1)*1.5+1,0,1.9)*{'floor':105,'court':215,'wood':140,'lino':110}[k]).clip(0,255)),70)
SK={'day':'kloofendal_48d_partly_cloudy_puresky','hot':'kloofendal_43d_clear_puresky','overcast':'kloofendal_overcast_puresky','dawn':'belfast_sunset_puresky','dusk':'industrial_sunset_puresky','evening':'evening_road_01_puresky'}
meta={}
for k,s in SK.items():
    a=np.asarray(Image.open(R+'sky/'+s+'.jpg').convert('RGB').resize((2048,1024),Image.LANCZOS)).astype(np.float32)
    b=np.asarray(Image.fromarray(np.uint8(a)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32).sum(2);b[512:]=0;y,x=np.unravel_index(b.argmax(),b.shape)
    if k=='dusk':a=a*np.array([1.12,.86,.74])*.86
    if k=='evening':a=a*np.array([.62,.52,.72])*.62
    if k=='dawn':a=a*np.array([1.02,.97,.95])
    a=a[:560]; # keep only a sliver under the horizon; the ground hides the rest
    hz=a[490:508].mean((0,1));meta[k]=dict(u=round(x/2048,4),el=round(float(90-y/1024*180),1),hz=[int(v) for v in np.clip(hz,0,255)]);w('sky_'+k,Image.fromarray(np.uint8(np.clip(a,0,255))),92)
P=json.load(open('props.json'))
P.pop('plastic_crate_01',0)
for i,ps in P.items():
    for j,p in enumerate(ps):
        for f,sz,q in(('d',512,74),('nm',512,70),('arm',256,65)):
            if p.get(f):
                fp=R+f'mod/{i}/'+p[f];key=f'p_{p[f].split("/")[-1].rsplit(".",1)[0]}'
                if key not in T:w(key,Image.open(fp).convert('RGB').resize((sz,sz),Image.LANCZOS),q)
                p[f]=key
        p['lo']=[round(x,5) for x in p['lo']];p['s']=round(p['s'],6)
print();print(meta)
open(O+'world.js','w').write('window.LS_WORLD='+json.dumps(dict(sky=meta,props=P,tex=T),separators=(',',':'))+';\n');print(os.path.getsize(O+'world.js')//1024,'KB')

import json,os,urllib.request,concurrent.futures as cf
R=os.environ.get('PH_DIR','source/polyhaven/')
def get(u,f):
    p=R+f;os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p):
        q=urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'});open(p,'wb').write(urllib.request.urlopen(q,timeout=100).read())
    return p
api=lambda i:json.load(open(get('https://api.polyhaven.com/files/'+i,'api/'+i+'.json')))
TEX=['concrete_block_wall','painted_brick','concrete_wall_008','smooth_concrete_floor','concrete_floor_worn_001','asphalt_02','sandy_gravel','park_dirt','wood_table_worn','wood_floor_worn','rusty_painted_metal','corrugated_iron','painted_concrete','linoleum_brown']
SKY=['kloofendal_48d_partly_cloudy_puresky','kloofendal_43d_clear_puresky','kloofendal_overcast_puresky','belfast_sunset_puresky','industrial_sunset_puresky','evening_road_01_puresky']
MOD=['korean_public_payphone_01','metal_trash_can','WetFloorSign_01','security_camera_01','Television_01','book_encyclopedia_set_01','decorative_book_set_01','plastic_crate_01','cardboard_box_01','boombox','metal_stool_01','old_bed_frame','korean_fire_extinguisher_01','metal_office_desk','modular_airduct_circular_01','industrial_wall_lamp']
def tex(i):
    try:
        j=api(i)
        for m,k in(('Diffuse','d'),('nor_gl','n'),('Rough','r'),('AO','a')):
            if m in j:get(j[m]['1k']['jpg']['url'],f'tex/{i}_{k}.jpg')
        return i+' ok '+','.join(k for k in j if k in('Diffuse','nor_gl','Rough','AO'))
    except Exception as e:return i+' ERR '+repr(e)[:120]
def sky(i):
    try:j=api(i);get(j['tonemapped']['url'],f'sky/{i}.jpg');return i+' ok %d'%os.path.getsize(R+f'sky/{i}.jpg')
    except Exception as e:return i+' ERR '+repr(e)[:120]
def mod(i):
    try:
        g=api(i)['gltf']['1k']['gltf'];p=get(g['url'],f'mod/{i}/{i}.gltf')
        for k,v in g['include'].items():get(v['url'],f'mod/{i}/{k}')
        d=json.load(open(p));t=sum(d['accessors'][q['indices']]['count']//3 for m in d['meshes'] for q in m['primitives']);return f"{i} tris {t} mats {len(d['materials'])}"
    except Exception as e:return i+' ERR '+repr(e)[:120]
with cf.ThreadPoolExecutor(12) as x:
    for r in [x.submit(f,i) for f,l in((tex,TEX),(sky,SKY),(mod,MOD)) for i in l]:print(r.result())

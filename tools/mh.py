import gzip,struct,json,functools,os
import numpy as np
A=os.environ.get('MH_ASSETS','source/makehuman/')
def rd(f):
    b=gzip.open(A+f).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);b=b[8+n:]
    T={'Uint32Array':'<u4','Uint8Array':'u1','Float32Array':'<f4','Uint16Array':'<u2'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],a['offset']) for a in h['arrays']}
rd=functools.lru_cache(None)(rd)
bm,ba=rd('base.pack');V0=ba['positions'].reshape(-1,3).astype(np.float64)
tm,ta=rd('targets.pack')
def target(k):
    s,n,sc=tm['targets'][k];f=slice(s,s+n)
    d=[(ta[c+'lo'][f].astype(np.int32)|(ta[c+'hi'][f].astype(np.int32)<<8)) for c in 'xyz']
    d=[np.cumsum(q)&65535 for q in d];d=np.stack([np.where(q>32767,q-65536,q) for q in d],1)*sc
    return np.cumsum(ta['idx'][f].astype(np.int64)),d
def has(k): return k in tm['targets']
def morph(w):
    v=V0.copy()
    for k,a in w.items():
        if not has(k): print('missing',k);continue
        i,d=target(k);np.add.at(v,i,d*a)
    return v

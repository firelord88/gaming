INM=cloth('outfit_male_casualsuit04_dye.jpg',[(.47,.09,.67,.34),(.02,.395,.33,.425),(.40,.395,.68,.425),(.03,.02,.10,.09),(.24,.02,.31,.09),(.42,.02,.49,.07),(.61,.02,.68,.07)],(222,.55))
def plain(f,r):
    im=Image.open(f).convert('RGB').resize((1024,1024),Image.LANCZOS);b=im.filter(ImageFilter.GaussianBlur(r));m=Image.new('L',(1024,1024),255)
    m.paste(0,(int(1024*.05),0,int(1024*.76),int(1024*.56)));return Image.composite(b,im,m.filter(ImageFilter.GaussianBlur(2)))
OFF=plain(TX+'outfit_male_casualsuit03_solid.jpg',11).convert('L');OFN=plain(TX+'outfit_male_casualsuit03_normal.jpg',5)
WHT=[236,232,222];WHP=[226,221,209]
I=dict(outfit='male_casualsuit04',shirt=WHT,pants=WHP,shoes='shoes01',shoec=[.62,.63,.66])
O=dict(outfit='male_casualsuit03',shirt=[128,134,140],pants=[44,48,54],shoes='shoes05',shoec=[.35,.35,.37])
AF={'african':1.};CA={'caucasian':1.};LA={'caucasian':.6,'asian':.4};MX={'african':.55,'caucasian':.45}
def c(id,**k):build(dict(id=id,**k))
YC='young_caucasian_male';YC2='young_caucasian_male2';YA='young_african_male';MA='middleage_african_male';MC='middleage_caucasian_male';OC='old_caucasian_male';OA='old_african_male';AS='young_asian_male'
c('player',cm=181,race=CA,skin=YC2,mus=.62,wt=.45,ht=.62,old=.1,hair='short02',hairc=[.20,.13,.08],eye='green',beard=.55,beardc=[.42,.32,.25],t={'chin/chin-width-incr':.35,'head/head-square':.35,'nose/nose-hump-incr':.25},**I)
c('raymond',cm=183,race=AF,skin=OA,mus=.6,wt=.62,ht=.6,old=.62,eye='darkbrown',beard=.75,beardc=[.75,.73,.7],hairc=[.55,.54,.52],brow='eyebrow009',t={'head/head-fat-incr':.3},**I)
c('nathan',cm=187,race=CA,skin=YC,mus=.42,wt=.36,ht=.68,hair='short01',hairc=[.36,.23,.13],eye='blue',brow='eyebrow005',x={'glasses':1},t={'head/head-oval':.6,'chin/chin-width-decr':.2},**I)
c('alvarez',cm=170,f=1,race=LA,skin='young_caucasian_female',tint=[.86,.74,.64],mus=.6,wt=.5,ht=.5,old=.2,hair='rehmanpolanski_hair_bun_brown',hairc=[.09,.07,.06],eye='darkbrown',brow='eyebrow012',x={'cap':1,'badge':1},**O)
c('briggs',cm=184,race=CA,skin=MC,tint=[1,.93,.9],mus=.55,wt=.92,ht=.6,old=.35,eye='blue',hairc=[.4,.29,.19],brow='eyebrow009',beard=.5,beardc=[.55,.4,.3],x={'cap':1,'badge':1},t={'head/head-fat-incr':.8,'neck/neck-double-incr':.8},**O)
c('tiny',cm=169,race=LA,skin=AS,tint=[.86,.74,.62],mus=.45,wt=.4,ht=.36,eye='darkbrown',beard=.6,t={'head/head-triangular':.3,'nose/nose-width1-incr':.4},**I)
c('cutter',cm=199,race=CA,skin='middleage_caucasian_male_bare',mus=.95,wt=.68,ht=.74,old=.2,eye='blue',hairc=[.45,.33,.22],beard=.8,beardc=[.42,.28,.18],brow='eyebrow009',t={'head/head-square':.8,'neck/neck-scale-horiz-incr':.6,'chin/chin-width-incr':.7},**I)
c('rowA',cm=184,race=CA,skin=YC2,tint=[.93,.86,.8],mus=.85,wt=.55,ht=.66,eye='brown',beard=.4,beardc=[.35,.28,.22],t={'head/head-rectangular':.6,'nose/nose-hump-incr':.6},**I)
c('rowB',cm=179,race=CA,skin='young_caucasian_male_bare',mus=.8,wt=.6,ht=.58,eye='green',beard=.75,beardc=[.5,.32,.2],t={'head/head-round':.5},**I)
c('duke',cm=192,race=MX,skin=MA,tint=[1.55,1.45,1.35],mus=.5,wt=.4,ht=.68,old=.15,hair='short03',hairc=[.05,.045,.04],eye='brown',beard=.5,t={'head/head-oval':.7,'chin/chin-height-incr':.4},**I)
c('clerk',cm=168,f=1,race=AF,skin='middleage_african_female',mus=.45,wt=.6,ht=.45,old=.3,hair='bob02',hairc=[.06,.05,.05],eye='darkbrown',brow='eyebrow012',outfit='male_casualsuit03',shirt=[74,112,150],pants=[44,47,56],shoes='shoes05',shoec=[.3,.3,.3])
c('dee',cm=178,race=AF,skin=YA,tint=[1.15,1.1,1.05],mus=.5,wt=.4,ht=.5,hair='afro01',hairc=[.07,.06,.055],eye='darkbrown',beard=.35,beardc=[.3,.25,.2],t={'head/head-diamond':.4},**I)
c('dom2',cm=173,race=CA,skin=OC,mus=.35,wt=.45,ht=.5,old=.95,hair='short04',hairc=[.8,.79,.76],eye='blue',brow='eyebrow009',beard=.6,beardc=[.95,.93,.9],**I)
c('f1',cm=176,race=LA,skin=MC,tint=[.82,.7,.6],mus=.55,wt=.66,ht=.52,old=.3,hair='short03',hairc=[.09,.07,.06],eye='brown',beard=.6,**I)
c('f2',cm=186,race=AF,skin=MA,mus=.75,wt=.62,ht=.62,old=.2,eye='darkbrown',beard=.6,beardc=[.3,.25,.22],**I)
# yard and dayroom regulars: lighter bodies
W=[dict(race=AF,skin=YA,mus=.7,wt=.45,ht=.62),dict(race=CA,skin=YC,hair='short02',hairc=[.45,.33,.2],mus=.45,wt=.4,ht=.55,eye='blue',beard=.5,beardc=[.6,.45,.32]),
 dict(race=LA,skin=AS,tint=[.86,.74,.62],mus=.6,wt=.6,ht=.44,beard=.6),dict(race=AF,skin=OA,mus=.4,wt=.5,ht=.55,old=.8,beard=.8,beardc=[.8,.78,.75]),
 dict(race=CA,skin='middleage_caucasian_male_bare',tint=[1,.94,.9],mus=.6,wt=.85,ht=.6,old=.4,beard=.85,beardc=[.5,.42,.36]),dict(race=LA,skin=MC,tint=[.8,.68,.58],hair='short03',hairc=[.07,.06,.05],mus=.55,wt=.5,ht=.5,beard=.5),
 dict(race=MX,skin=MA,tint=[1.5,1.4,1.3],hair='afro01',hairc=[.09,.07,.06],mus=.5,wt=.4,ht=.66,beard=.4),dict(race=CA,skin=YC2,mus=.75,wt=.5,ht=.6,eye='green',hair='short01',hairc=[.14,.1,.08])]
for i,w in enumerate(W):c('w%d'%i,cm=[187,177,171,180,183,174,188,180][i],hi=False,**{**I,**w})
c('g0',cm=182,hi=False,race=CA,skin=MC,mus=.6,wt=.6,ht=.6,old=.2,hairc=[.3,.2,.14],x={'cap':1,'badge':1},**O)

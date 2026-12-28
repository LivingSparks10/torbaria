# Modelli cupi → demo/public/modelli.bin: geometria leggera con le pose già dentro (una posizione per vertice e per fotogramma).
# blender -b --factory-startup -P modelli/esporta.py
import sys,os,json,math,struct; D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D)
import numpy as np, lib
# --- dettaglio ridotto: a 40 pixel d'altezza un tubo di 12 lati è sprecato
_t,_b,_d=lib.tube,lib.ball,lib.drape
def tube(pts,rad,m,side=None,seg=12,n=4,dis=0,ds=6):
    r=max(max(x) if isinstance(x,tuple) else x for x in rad); sg=3 if r<.036 else 4 if r<.07 else 5 if r<.12 else 8 if r<.25 else 12
    return _t(pts,rad,m,side,sg,1 if r<.05 or len(pts)>4 else min(n,2) if r<.25 else 3,dis,ds)
def ball(c,r,m,dis=0,ds=6,rot=None,cut=None,seg=16):
    q=max(r) if isinstance(r,tuple) else r; return _b(c,r,m,dis,ds,rot,cut,4 if q<.05 else 6 if q<.12 else 8)
def drape(top,bot,a0,a1,m,folds=7,amp=.05,rag=.12,n=44,rows=12,curve=1.3,seed=0,side=None): return _d(top,bot,a0,a1,m,folds,amp,rag,max(7,round(n*.36)),max(3,round(rows*.42)),curve,seed,side)
lib.tube,lib.ball,lib.drape=tube,ball,drape
import chars; _tf=chars.tufts
chars.tufts=lambda c,rx,ry,m,n=40,L=.14,seed=2,z=.05,side=lib.V((1,0,0)):_tf(c,rx,ry,m,int(n*.45),L*1.15,seed,z,side)
MATS=['skin','leather','cloth','robe','gown','tabard','metal','edge','bone','fur','hair','wood','gold','root','bark','stone','sock','void','string','e_eye','e_lamp','e_magic']
COL={k:'#808080' for k in MATS+['eye','lamp','magic']}
SHAPE={'n':dict(thin=1.08,tall=1,sh=1.1,cl=1.12,skull=False,glow=1,col=COL),'g':dict(thin=.74,tall=1.14,sh=.95,cl=1.4,skull=True,glow=1,hair=1.4,ragk=1.3,col=COL)}
# hand: la mano dell'arma. L'arma ruota con la spalla: mano indietro, punta in avanti
def gait(b,u,amp=.4,lean=.17,arm=.2,two=False,hand='hR',sway=.38):
    a=2*math.pi*u; p=dict(b); p['lean']=max(b.get('lean',0),lean); p['hip']=.89+.03*math.cos(2*a); p['hy']=0; c=math.cos(a)
    for n,s,q in (('R',0,1),('L',math.pi,-1)): p['f'+n]=(q*.11,amp*math.cos(a+s),.2*max(0,-math.sin(a+s)))
    p['sway']=(sway if two or hand=='hR' else -sway)*c
    if two: g=b['g']; p['g']=(g[0]+.05*c,g[1]-.02-.07*c,g[2]-.03+.03*math.cos(2*a))
    else:
        for n,s in (('hR',-1),('hL',1)): h=b[n]; p[n]=(h[0],h[1]+s*arm*c,h[2]+.02*math.cos(2*a))
    return p
B=chars.BARB
def mix(a,b,t):
    o={}
    for k in {**a,**b}:
        x,y=a.get(k,b.get(k)),b.get(k,a.get(k)); o[k]=tuple(i*(1-t)+j*t for i,j in zip(x,y)) if isinstance(x,tuple) else x*(1-t)+y*t
    return o
PAL=dict(hip=.95,hy=0,lean=.02,tw=.2,fR=(.2,-.14,0),fL=(-.18,.2,0),hR=(.5,.16,1.0),hL=(-.24,.44,1.12),d=(.35,.35,.95))
PA=[PAL,dict(PAL,tw=-.35,hR=(.46,-.05,1.5),d=(.2,-.5,.85),hy=-.05),dict(PAL,tw=-.55,hR=(.4,-.1,1.72),d=(.1,-.75,.6),hy=-.06),dict(PAL,tw=.35,lean=.22,hip=.88,hy=.08,hR=(.2,.62,1.42),d=(-.1,.9,.35),fL=(-.18,.42,0)),
 dict(PAL,tw=.6,lean=.32,hip=.8,hy=.1,hR=(.02,.62,.92),d=(-.3,.9,-.3),fL=(-.18,.46,0)),dict(PAL,tw=.65,lean=.3,hip=.8,hy=.1,hR=(-.04,.55,.82),d=(-.5,.8,-.35),fL=(-.18,.46,0)),dict(PAL,tw=.45,lean=.16,hip=.87,hR=(.2,.42,.86),d=(-.1,.8,.4))]
PA.append(mix(PA[6],PAL,.6))
NEC=dict(hip=.97,hy=0,lean=.05,tw=.15,fR=(.13,-.08,0),fL=(-.13,.14,0),hR=(.4,.3,1.22),hL=(-.36,.44,1.12),d=(.05,.05,1),hdy=.04)
NA=[NEC]+[mix(NEC,dict(NEC,hR=(.34,.12,1.62),hL=(-.4,.3,1.4),d=(.1,-.3,.95),lean=-.06),t) for t in (.6,1)]
NA+=[mix(NA[2],dict(NEC,hR=(.2,.62,1.34),hL=(-.3,.62,1.3),d=(0,.6,.8),lean=.24,hip=.93,hy=.05),t) for t in (.8,1)]; NA+=[mix(NA[4],NEC,t) for t in (.15,.5,.8)]
SOR=dict(hip=.97,hy=0,lean=.02,tw=-.2,fR=(.1,-.1,0),fL=(-.1,.16,0),hR=(-.02,.56,1.72),hL=(-.42,.12,1.0))
SA=[SOR]+[mix(SOR,dict(SOR,hR=(.3,.05,1.72),hL=(-.4,.3,1.3),tw=-.5,lean=-.05),t) for t in (.6,1)]
SA+=[mix(SA[2],dict(SOR,hR=(.0,.74,1.4),hL=(-.46,-.1,1.15),tw=.3,lean=.2,hy=.05,hip=.94),t) for t in (.85,1)]; SA+=[mix(SA[4],SOR,t) for t in (.15,.5,.8)]
AMA=dict(hip=.9,hy=0,lean=.03,tw=1.15,fR=(.12,-.34,0),fL=(-.08,.36,0),hR=(.05,.22,1.42),hL=(-.08,.68,1.38),loose=0.)
AD=dict(AMA,hR=(.06,-.06,1.5),hL=(-.08,.7,1.46)); AR=dict(AMA,hR=(.16,-.2,1.5),hL=(-.08,.7,1.46),loose=1.)
AA=[AMA,mix(AMA,AD,.7),AD,AR,AR,mix(AR,dict(AMA,loose=1.),.4),dict(AMA,loose=1.),AMA]
BA=[B['idle'],B['w1'],mix(B['w2'],B['w3'],.6),B['h1'],B['h2'],B['h3'],B['r'],mix(B['r'],B['idle'],.6)]
def hero(fn,base,at,two=False,walk=None,**k):                          # walk: posa di partenza del passo, se diversa da quella ferma
    f=[lambda st:fn(st,pp=base)]+[(lambda u:lambda st:fn(st,pp=gait(walk or base,u,two=two,**k)))(i/8) for i in range(8)]+[(lambda q:lambda st:fn(st,pp=q))(q) for q in at]; return f,None
ATK=[0,.3,.65,.9,1,1,1,.45]; SL=[0,0,0,0,0,.0,1,.7]; LE=[0,-.05,-.1,-.14,-.16,-.12,.34,.18]
def foe(fn,**k):
    f=[lambda st:fn(st,atk=0,**k)]+[(lambda u:lambda st:fn(st,atk=0,u=u,**k))(i/8) for i in range(8)]+[(lambda a,s:lambda st:fn(st,atk=a,sl=s,both=1,**k))(ATK[i],SL[i]) for i in range(8)]; return f,[0]+[.04]*8+LE
JOBS={'falconiera':hero(chars.amazon,dict(AMA,tw=.7),AA,walk=dict(AMA,tw=.15,hL=(-.36,.2,1.0),hR=(.3,.08,.98),loose=1.),amp=.42,hand='hL'),'boscaiolo':hero(chars.barbarian,B['idle'],BA,True,amp=.42,sway=.26),'becchino':hero(chars.necromancer,NEC,NA,amp=.3,lean=.12),'campanaro':hero(chars.paladin,PAL,PA,amp=.36),'fattucchiera':hero(chars.sorceress,SOR,SA,amp=.28,lean=.1,hand='hL'),'sterpo':foe(chars.rootling,seed=2),'ceppo':foe(chars.brute),'bolla':foe(chars.spitter),'ratto':foe(chars.skitter),'custode':foe(chars.keeper)}
def grab(fn,st,fl):
    lib.CUR.clear(); chars.MK.clear(); fn(st); P=[];F=[];M=[]; n=0
    for o in lib.CUR:
        me=o.data; v=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); m=MATS.index(me.materials[0].name.split('.')[0]) if me.materials[0].name.split('.')[0] in MATS else 0; hard=not me.polygons[0].use_smooth
        for p in me.polygons:
            q=list(p.vertices)
            if hard: b=n+len(v)
            F.append([n+i for i in q])
        P.append(v); M+=[m|o.get('g',0)<<5]*len(v); n+=len(v)
    for o in list(lib.CUR): me=o.data; lib.bpy.data.objects.remove(o); lib.bpy.data.meshes.remove(me)
    return np.concatenate(P),F,np.array(M,np.uint8)
def normals(p,T):
    c=np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]); N=np.zeros_like(p)
    for i in range(3): np.add.at(N,T[:,i],c)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def octa(n):
    n=n/np.abs(n).sum(1,keepdims=True); x,y=n[:,0].copy(),n[:,1].copy(); s=n[:,2]<0; sg=lambda a:np.where(a>=0,1,-1); a,b=(1-np.abs(y))*sg(x),(1-np.abs(x))*sg(y); x=np.where(s,a,x); y=np.where(s,b,y)
    q=lambda a:np.clip(np.round((a*.5+.5)*15),0,15).astype(np.uint8); return q(x)|q(y)<<4
head=[];blob=b''
for S,st in SHAPE.items():
    for k,(fr,lean) in JOBS.items():
        ps=[];F=M=None; mk={}; tl=st['tall'] if k not in ('ceppo','custode','ratto') else 1.06
        for i,f in enumerate(fr):
            p,ff,m=grab(f,st,i); 
            if F is None: F,M=ff,m
            for q,ax in chars.MK.items(): mk.setdefault(q,[]).append([round(float(x),3) for v in ax for x in (-v[0],v[2]*tl,v[1])])
            assert len(p)==len(M),(k,i,len(p),len(M))
            p=p.copy(); p[:,2]*=st['tall'] if k not in ('ceppo','custode','ratto') else 1.06
            if lean is not None: h=np.maximum(0,p[:,2]-.45); p[:,1]+=h*lean[i]; p[:,2]-=h*abs(lean[i])*.35
            ps.append(np.c_[-p[:,0],p[:,2],p[:,1]])                    # Blender → gioco: avanti = +z, su = +y
        T=np.array([(f[0],f[j],f[j+1]) for f in F for j in range(1,len(f)-1)]); a=np.stack(ps)
        area=np.linalg.norm(np.cross(a[0][T[:,1]]-a[0][T[:,0]],a[0][T[:,2]]-a[0][T[:,0]]),axis=1); T=T[area>2e-6]
        used=np.unique(T); re=np.full(a.shape[1],-1); re[used]=np.arange(len(used)); T=re[T]; a=a[:,used]; M=M[used]
        lo,hi=a.min((0,1)),a.max((0,1)); d=hi-lo; vat=np.zeros((len(fr),len(used),4),np.uint8)
        for i in range(len(fr)): vat[i,:,:3]=np.round((a[i]-lo)/d*255); vat[i,:,3]=octa(normals(a[i],T))
        pad=lambda b:b+b'\0'*(-len(b)%4); ix=pad(T.astype('<u2').tobytes()); mb=pad(M.tobytes()); vb=vat.tobytes()
        head.append(dict(**({'mk':mk} if mk else {}),s=S,k=k,v=len(used),t=len(T),f=len(fr),lo=[round(float(x),4) for x in lo],d=[round(float(x),4) for x in d],o=len(blob))); blob+=ix+mb+vb; print('MODELLO',S,k,'vertici',len(used),'triangoli',len(T),'alto',round(float(a[0][:,1].max()),2),flush=True)
j=json.dumps(dict(mats=MATS,m=head)).encode(); j+=b' '*(-len(j)%4); out=os.environ.get('MODELLI') or os.path.join(D,'..','demo','public','modelli.bin'); open(out,'wb').write(struct.pack('<I',len(j))+j+blob)
import gzip; print('FILE',round(os.path.getsize(out)/1024),'KB, compresso',round(len(gzip.compress(open(out,'rb').read()))/1024),'KB')

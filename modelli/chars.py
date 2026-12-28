from lib import *
import lib
# Ogni personaggio guarda +Y, la sua destra è +X. st = parametri di forma dello stile.
def M(st,k):
    c=st['col'][k]; r={'metal':(.38,.75),'edge':(.28,.7),'skin':(.6,0),'leather':(.6,0),'gold':(.35,.8)}.get(k,(.9,0))
    return mat(k,c,r[0],r[1],0,.3 if k in('skin','bone') else .42,{'bark':5,'fur':22}.get(k,9))
def E(st,k='eye'): return mat('e_'+k,st['col'][k],1,0,st.get('glow',6))
# Agganci per gli oggetti indossati: arma (w), testa (h), petto (c). Il gioco ci monta sopra le forme di gear.js.
MK={}
HK=1.22                                                                 # teste un po' grandi: a quaranta pixel il volto si deve leggere
def mark(k,o,x,y,fit=True):
    x,y=V(x),V(y).normalized()
    if fit: x=x-y*x.dot(y); x.normalize()
    MK[k]=(V(o),x,y,V(x).cross(y))
def sway(p,*l):                                                          # l'arma pende col passo: p['sway'] > 0 porta la punta in avanti
    a=p.get('sway',0); c,s=math.cos(a),math.sin(a); o=[V((v[0],v[1]*c+v[2]*s,v[2]*c-v[1]*s)) for v in l]; return o if len(o)>1 else o[0]
def hat(n0):                                                            # copricapo di partenza: sparisce quando si indossa un elmo
    for o in lib.CUR[n0:]: o['g']=1
def big(J,n0,k=HK):
    h=J['hd']
    for o in lib.CUR[n0:]:
        for v in o.data.vertices: v.co=h+(v.co-h)*k
def body(st,p,sp):
    """scheletro: restituisce i giunti; sp = spalle, gambe, spessori"""
    t=st['thin']; hz=p.get('hip',.96); hx=V((0,p.get('hy',0),hz)); lean=p.get('lean',.08); sl=p.get('sl',0); tw=p.get('tw',0)
    ch=hx+V((sl,lean,.50)); nk=ch+V((sl*.3,lean*.55+.02,.115)); hd=nk+V((sl*.2,.05+lean*.35+p.get('hdy',0),.135+p.get('hdz',0)))
    c,s=math.cos(tw),math.sin(tw); sw=sp['sw']*st['sh']; J=dict(hip=hx,ch=ch,nk=nk,hd=hd,side=V((c,s,0)),fwd=V((-s,c,0)))
    for n,q in (('R',1),('L',-1)):
        J['s'+n]=ch+V((c*q*sw,s*q*sw,.01)); J['h'+n]=hx+V((q*.1,0,-.03)); f=V(p['f'+n]); k,f=ik(J['h'+n],f+V((0,0,.09)),.47,.45,(q*.25,1,0)); J['k'+n]=k; J['f'+n]=f
        e,h=ik(J['s'+n],V(p['h'+n]),.32,.31,p.get('e'+n,(q*.8,-.5,-.6))); J['e'+n]=e; J['H'+n]=h
    q=sw/.2; c2=-J['side']*q; u=(ch-hx).normalized(); MK['c']=(ch,c2,u,J['fwd']); MK['h']=(hd,V((-HK,0,0)),V((0,0,HK)),V((0,HK,0))); return J
def legs(st,J,a,b,boot,r=1):
    t=st['thin']*r
    for n in 'RL':
        tube([J['h'+n],J['h'+n].lerp(J['k'+n],.45),J['k'+n]],[.105*t,.098*t,.066*t],a); tube([J['k'+n],J['k'+n].lerp(J['f'+n],.35),J['f'+n]],[.066*t,.074*t,.046*t],b)
        f=J['f'+n]; tube([J['k'+n].lerp(f,.35),J['k'+n].lerp(f,.7),f],[.088*t,.075*t,.068*t],boot); tube([f+V((0,-.06,-.045)),f+V((0,.08,-.04)),f+V((0,.2,-.065))],[.05,.055,.03],boot,side=(1,0,0))
def torso(st,J,m,w=1,belly=1):
    t=st['thin']; h=J['hip']; c=J['ch']; sw=w*st['sh']
    tube([h+V((0,0,-.08)),h+V((0,0,.05)),h.lerp(c,.42),h.lerp(c,.8),c+V((0,0,.05)),J['nk']],[(.15*t,.115*t),(.165*t,.12*t),(.145*t*belly,.115*t*belly),(.2*sw*t**.5,.14*t),(.185*sw,.115*t),(.06,.06)],m,side=J['side'],seg=16)
    tube([J['nk']+V((0,0,-.05)),J['hd']],[.062,.055],m)
def arms(st,J,a,b,hand,r=1,g=None):
    t=st['thin']*r
    for n in 'RL':
        s,e,h=J['s'+n],J['e'+n],J['H'+n]; ball(s,.088*t,a); tube([s,s.lerp(e,.45),e],[.076*t,.076*t,.05*t],a); tube([e,e.lerp(h,.3),h],[.05*t,.06*t,.036*t],b); ball(h,(.046,.05,.05),hand)
        if g: tube([e.lerp(h,.25),e.lerp(h,.92)],[.066*t,.05*t],g)
def head(st,J,m,hair=None,beard=None,seed=1):
    n0=len(lib.CUR); h=J['hd']; ball(h,(.082,.1,.115),m); ball(h+V((0,.05,-.07)),(.05,.055,.05),m); rn=random.Random(seed)
    tube([h+V((0,.09,.03)),h+V((0,.118,-.02))],[.012,.018],m,n=1,seg=6)
    for q in (1,-1): ball(h+V((q*.040,.088,.018)),(.027,.018,.020),mat('sock','#050404',1)); ball(h+V((q*.040,.106,.014)),.0125,M(st,'bone'),seg=6); tube([h+V((q*.012,.112,.034)),h+V((q*.068,.088,.048))],[.012,.010],hair or m,n=1,seg=5)
    if hair:
        for i in range(26):
            a=math.radians(rn.uniform(-205,25)); d=V((math.cos(a),math.sin(a),0)); L=rn.uniform(.16,.4)*st.get('hair',1); p=h+V((d.x*.05,d.y*.07,.1)); tube([p,h+V((d.x*.1,d.y*.115,.02)),h+V((d.x*.13,d.y*.15-.02,-.14)),h+V((d.x*(.12+rn.uniform(0,.07)),d.y*.17-.05,-.14-L))],[.022,.032,.026,.004],hair,seg=6,n=2)
    if beard:
        for i in range(12):
            x=rn.uniform(-.055,.055); tube([h+V((x,.085,-.055)),h+V((x*1.1,.125,-.12)),h+V((x*.7,.12,-.21-rn.uniform(0,.08)))],[.026,.024,.004],beard,seg=6,n=2)
    big(J,n0)
def tufts(c,rx,ry,m,n=40,L=.14,seed=2,z=.05,side=V((1,0,0))):
    rn=random.Random(seed); f=V((0,0,1)).cross(side)
    for i in range(n):
        a=rn.uniform(0,6.28); d=side*math.cos(a)*rx+f*math.sin(a)*ry; p=V(c)+d*rn.uniform(.55,.95)+V((0,0,z*rn.random())); o=d.normalized()
        tube([p,p+o*L*.6+V((0,0,.01)),p+o*L*.8+V((0,0,-L*rn.uniform(.5,1.1)))],[.045,.035,.004],m,seg=5,n=1)
def axe(st,g,d,e,L=1.25,k=1):
    d=V(d).normalized(); e=V(e); e=(e-d*e.dot(d)).normalized(); g=V(g); a=g-d*.42; b=g+d*(L-.42)
    tube([a,b],[.022,.02],M(st,'wood'),n=1,seg=8); tube([a-d*.02,a+d*.05],[.03,.028],M(st,'metal'),n=1); o=b-d*.16
    slab([(.02,-.05),(.14,-.09),(.3,-.27),(.36,-.05),(.355,.13),(.27,.27),(.13,.1),(.02,.06)],o,e*k,d,.05,M(st,'edge')); slab([(.0,-.04),(-.17,-.015),(-.17,.012),(0,.05)],o,e,d,.045,M(st,'metal')); tube([o-d*.08,o+d*.1],[.036,.036],M(st,'metal'),n=1); tube([o+d*.08,o+d*.25],[.02,.002],M(st,'metal'),n=1)
BARB={
 'sc':dict(hip=.86,hy=-.04,lean=.1,tw=-.35,fR=(.27,-.34,0),fL=(-.2,.32,0),g=(.26,.14,1.62),d=(.12,-.42,.9),e=(.15,.9,.42)), # g = impugnatura, d = manico, e = verso del filo
 'idle':dict(hip=.91,hy=-.02,lean=.05,tw=.25,fR=(.24,-.22,0),fL=(-.22,.26,0),g=(.05,.34,1.02),d=(-.62,.28,.72),e=(-.5,.8,-.2)),
 'w1':dict(hip=.87,hy=-.08,lean=.05,tw=-.45,fR=(.25,-.28,0),fL=(-.2,.24,0),g=(.2,.2,1.42),d=(-.1,-.28,.95),e=(.1,.9,.2)),
 'w2':dict(hip=.92,hy=-.1,lean=-.04,tw=-.75,fR=(.26,-.32,0),fL=(-.18,.26,.0),g=(.3,-.02,1.78),d=(.35,-.8,.35),e=(0,.3,.9)),
 'w3':dict(hip=.94,hy=0,lean=.08,tw=-.3,fR=(.24,-.34,0),fL=(-.18,.36,.05),g=(.16,.28,1.86),d=(.1,-.1,1),e=(0,1,.1)),
 'h1':dict(hip=.86,hy=.1,lean=.2,tw=.25,fR=(.22,-.36,0),fL=(-.18,.5,0),g=(.02,.62,1.42),d=(-.1,.85,.5),e=(0,.5,-.85)),
 'h2':dict(hip=.76,hy=.12,lean=.3,tw=.5,fR=(.22,-.4,0),fL=(-.18,.56,0),g=(-.06,.66,.88),d=(-.2,.9,-.32),e=(0,-.3,-.95)),
 'h3':dict(hip=.76,hy=.1,lean=.3,tw=.6,fR=(.22,-.38,0),fL=(-.18,.54,0),g=(-.16,.56,.74),d=(-.5,.75,-.35),e=(-.2,-.3,-.9)),
 'r':dict(hip=.83,hy=.03,lean=.2,tw=.45,fR=(.23,-.3,0),fL=(-.2,.4,0),g=(-.04,.42,.88),d=(-.7,.55,.3),e=(-.4,.5,-.7)),
}
def barbarian(st,pose='idle',pp=None):
    p=dict(BARB[pose]); p.update(pp or {}); g=V(p['g']); d,p['e']=sway(p,V(p['d']).normalized(),p['e']); p['hR']=g+d*.2; p['hL']=g-d*.2; p['hdz']=p.get('hdz',0)+.055; J=body(st,p,dict(sw=.255)); sk,le,fu=M(st,'skin'),M(st,'leather'),M(st,'fur'); t=st['thin']
    legs(st,J,M(st,'cloth'),le,fu,1.12); torso(st,J,sk,1.32,1.12); arms(st,J,sk,sk,sk,1.32,le); head(st,J,sk,M(st,'hair'),M(st,'hair'),3)
    s=J['side']; f=J['fwd']; ch=J['ch']
    for q in (1,-1): ball(ch+s*q*.085*st['sh']+f*.1*t+V((0,0,-.05)),(.1,.055,.075),sk)      # petto
    tufts(ch+V((0,-.04,.0)),.30*st['sh'],.19,fu,int(48*st.get('ragk',1)),.13,5,.03,s); ball(J['sL']+V((0,0,.04)),(.13,.13,.1),M(st,'metal'),cut=lambda c:c.z<-.02)
    for a in (0,1): tube([J['sL']+V((0,0,.1)),J['sL']-s*.1+V((0,.03*a,.21-a*.05))],[.03,.003],M(st,'bone'),n=1)
    h=J['hip']; tube([h+V((0,0,.01)),h+V((0,0,.1))],[(.178*t,.135*t),(.172*t,.13*t)],le,seg=16,n=1); drape((h+V((0,0,.05)),.17*t,.13*t),(h+V((0,-.02,-.46)),.27*t,.25*t),-180,180,le,6,.05,.35,curve=1,seed=2); tube([ch+s*.2+V((0,0,.05)),ch+f*.15*t+V((0,0,-.14)),h-s*.15+f*.06+V((0,0,.1))],[.026,.026,.026],le,n=5,seg=6)
    drape((ch+V((0,-.04,.07)),.24*st['sh'],.13),(h+V((0,-.3*st['cl'],-.42*st['cl'])),.3,.2),-165,-15,fu,5,.06,.4,seed=4)
    mark('w',g,p['e'],d)
def hood(st,J,m,face,tip=.1,eyes=None,op=.055):
    n0=len(lib.CUR); h=J['hd']; ball(h+V((0,-.02,.015)),(.125,.155,.165),m,.12,9,cut=lambda c:c.y>op and c.z<.10 and abs(c.x)<.115); tube([h+V((0,-.08,.1)),h+V((0,-.17,.12)),h+V((0,-.17-tip,.05))],[.08,.055,.005],m); drape((h+V((0,-.02,-.08)),.115,.13),(J['ch']+V((0,-.02,.0)),.25*st['sh'],.17),-180,180,m,4,.05,.15,curve=.8,seed=6); hat(n0); ball(h+V((0,.0,-.01)),(.085,.09,.11),face)
    if eyes:
        for q in (1,-1): ball(h+V((q*.036,.092,.012)),(.020,.012,.014),eyes,seg=8)
    big(J,n0)
def necromancer(st,pp=None):
    p=dict(hip=.97,lean=.05,tw=.15,fR=(.13,-.08,0),fL=(-.13,.14,0),hR=(.4,.3,1.22),hL=(-.36,.44,1.12),eR=(1,-.4,-.4),hdy=.04); p.update(pp or {}); J=body(st,p,dict(sw=.19)); r,d,b=M(st,'robe'),M(st,'cloth'),M(st,'bone'); h=J['hip']; ch=J['ch']
    torso(st,J,r,.95,.9); drape((h+V((0,0,.12)),.15*st['thin'],.12),(V((0,-.08,.0)),.36,.34),-180,180,r,8,.055,.16,n=64,seed=1); arms(st,J,r,r,b,.85)
    for n in 'RL': drape((J['e'+n].lerp(J['H'+n],.05),.05,.05),(J['e'+n].lerp(J['H'+n],.85)+V((0,-.03,-.3*st['cl'])),.1,.08),-180,180,r,3,.08,.3,n=18,rows=6,seed=3)
    drape((ch+V((0,-.03,.08)),.2*st['sh'],.13),(V((0,-.12*st['cl'],.03)),.42*st['cl'],.38),-190,10,d,6,.06,.22,seed=8,n=56); hood(st,J,d,M(st,'bone') if st['skull'] else mat('void','#060507',1),.12,E(st))
    for q in (1,-1):
        for i in range(3): tube([J['s'+('R' if q>0 else 'L')]+V((-q*.03,-.03+i*.03,.06)),ch+V((q*(.27+i*.02),-.02+i*.05,.16-.03*i)),ch+V((q*(.35-i*.02),.04+i*.06,.02))],[.022,.02,.004],b,n=3,seg=6)
    for i in range(5):
        z=.06+i*.055
        for q in (1,-1): tube([ch+V((0,.135,-z)),ch+V((q*.09,.125,-z+.015)),ch+V((q*.15,.06,-z+.0))],[.011,.012,.006],b,n=3,seg=5)
    a=J['HR']; sd=sway(p,V(p.get('d',(.05,.05,1))).normalized()); mark('w',a,(1,-.4,0),sd)
    l=J['HL']; tube([l,l+V((0,.02,-.12))],[.006,.006],M(st,'metal'),n=1,seg=5); ball(l+V((0,.02,-.2)),(.036,.036,.05),E(st,'lamp'),seg=8)
    for q in range(4): an=q*1.57+.6; tube([l+V((math.cos(an)*.05,.02+math.sin(an)*.05,-.13)),l+V((math.cos(an)*.055,.02+math.sin(an)*.055,-.28))],[.008,.008],M(st,'metal'),n=1,seg=5)
    ball(l+V((0,.02,-.13)),(.065,.065,.03),M(st,'metal'),seg=8); ball(l+V((0,.02,-.28)),(.06,.06,.02),M(st,'metal'),seg=8)
def paladin(st,pp=None):
    p=dict(hip=.95,hy=0,lean=.0,tw=.2,fR=(.2,-.14,0),fL=(-.18,.2,0),hR=(.5,.16,1.0),hL=(-.24,.44,1.12),eR=(1,-.5,-.2),eL=(-1,.1,-.5)); p.update(pp or {}); J=body(st,p,dict(sw=.24)); m,e,c=M(st,'metal'),M(st,'edge'),M(st,'tabard'); h=J['hip']; ch=J['ch']; s,f=J['side'],J['fwd']; t=st['thin']
    legs(st,J,m,m,m,1.12); torso(st,J,m,1.25,1.15); arms(st,J,m,m,m,1.12,e)
    for n in 'RL': ball(J['k'+n]+V((0,.02,0)),(.072,.085,.09),m)
    for q,n in ((1,'R'),(-1,'L')):
        for i in range(3): ball(J['s'+n]+s*q*(.03+i*.03)+V((0,0,.05-i*.06)),(.145-i*.012,.15-i*.01,.095),e if i==0 else m,cut=lambda c:c.z<-.03)
    ball(ch+f*.03+V((0,0,-.05)),(.215*st['sh'],.17*t,.2),m); drape((ch+f*.1+V((0,.05,.0)),.1,.1),(h+V((0,.13,-.6)),.13,.12),35,145,c,4,.06,.25,n=18,seed=3,curve=1); drape((h+V((0,0,.1)),.17,.14),(h+V((0,0,-.26)),.25,.22),-180,180,m,9,.03,.1,seed=5,curve=1)
    hd=J['hd']; n0=len(lib.CUR); tube([hd+V((0,.01,-.15)),hd+V((0,.01,-.02)),hd+V((0,0,.08)),hd+V((0,0,.145))],[(.1,.12),(.108,.13),(.1,.12),(.04,.05)],m,side=(1,0,0),seg=10,n=2)
    slab([(-.075,-.008),(.075,-.008),(.075,.012),(-.075,.012)],hd+V((0,.132,.015)),(1,0,0),(0,0,1),.02,mat('void','#060507',1)); slab([(-.011,-.15),(.011,-.15),(.011,.12),(-.011,.12)],hd+V((0,.132,.0)),(1,0,0),(0,0,1),.03,e); tube([hd+V((0,-.09,.09)),hd+V((0,.0,.16)),hd+V((0,.1,.1))],[.014,.018,.012],e,n=3,seg=6); hat(n0); sk=M(st,'skin'); ball(hd,(.074,.09,.105),sk)   # sotto l'elmo c'è un volto
    for q in (1,-1): ball(hd+V((q*.034,.078,.014)),(.02,.014,.014),mat('sock','#050404',1))
    big(J,n0,1.14)
    drape((ch+V((0,-.06,.07)),.2*st['sh'],.12),(V((.0,-.12*st['cl'],.06)),.40*st['cl'],.34),-190,10,c,6,.055,.2,seed=9,n=52)
    o=J['HL']+V((-.05,.08,-.02)); n=V((-.42,1,.05)).normalized(); x=V((0,0,1)).cross(n).normalized(); slab([(-.21,.32),(0,.37),(.21,.32),(.225,.05),(.14,-.3),(0,-.52),(-.14,-.3),(-.225,.05)],o,x,(0,0,1),.07,m); slab([(-.15,.25),(0,.29),(.15,.25),(.16,.03),(.1,-.24),(0,-.41),(-.1,-.24),(-.16,.03)],o+n*.035,x,(0,0,1),.03,c); slab([(-.02,.36),(.02,.36),(.02,-.48),(-.02,-.48)],o+n*.05,x,(0,0,1),.03,e); ball(o+n*.05,(.06,.05,.06),e)
    mark('w',J['HR'],*sway(p,(.3,1,0),p.get('d',(.35,.35,.95))))
def sorceress(st,pp=None):
    p=dict(hip=.97,lean=.02,tw=-.2,fR=(.1,-.1,0),fL=(-.1,.16,0),hR=(-.02,.56,1.72),hL=(-.42,.12,1.0),eR=(.6,.2,-.9)); p.update(pp or {}); J=body(st,p,dict(sw=.17)); r,c,sk=M(st,'gown'),M(st,'cloth'),M(st,'skin'); h=J['hip']; ch=J['ch']; t=st['thin']
    torso(st,J,r,.86,.78); drape((h+V((0,0,.1)),.135*t,.105*t),(V((.0,-.14,.0)),.4,.42),-180,180,r,9,.05,.07,n=72,seed=2,curve=1.7); arms(st,J,r,r,sk,.74)
    for n in 'RL': drape((J['e'+n],.045,.045),(J['e'+n].lerp(J['H'+n],.7)+V((0,-.05,-.42*st['cl'])),.13,.06),-180,180,r,3,.09,.35,n=20,rows=7,seed=4)
    head(st,J,sk,M(st,'hair'),None,8)
    for q in range(-3,4): a=math.radians(-90+q*27); tube([ch+V((math.cos(a)*.13,math.sin(a)*.1,.07)),ch+V((math.cos(a)*.2,math.sin(a)*.17,.21)),ch+V((math.cos(a)*.23,math.sin(a)*.22,.36-abs(q)*.035))],[.035,.028,.003],M(st,'metal'),n=3,seg=5)
    drape((ch+V((0,-.05,.06)),.17*st['sh'],.1),(V((0,-.2*st['cl'],.02)),.44*st['cl'],.42),-185,5,c,6,.05,.15,seed=11,n=48); tube([h+V((0,0,.1)),h+V((0,0,.15))],[(.148*t,.118*t)]*2,M(st,'gold'),n=1,seg=16)
    mark('w',J['HL'],*sway(p,(0,1,0),(-.06,.05,1))); o=J['HR']+V((0,.06,.12)); rn=random.Random(4)
    for i in range(9): a=rn.uniform(0,6.28); tube([o+V((math.cos(a)*.03,math.sin(a)*.03,-.05)),o+V((math.cos(a)*.055,math.sin(a)*.055,.03)),o+V((math.cos(a)*.02,math.sin(a)*.02,.1+rn.random()*.17))],[.028,.034,.002],E(st,'magic'),n=2,seg=6)
def amazon(st,pp=None):
    p=dict(hip=.9,hy=0,lean=.03,tw=1.15,fR=(.12,-.34,0),fL=(-.08,.36,0),hR=(.05,.0,1.5),hL=(-.08,.68,1.44),eR=(.9,-.9,.1),eL=(-.2,0,-1)); p.update(pp or {}); J=body(st,p,dict(sw=.19)); le,sk,c,m=M(st,'leather'),M(st,'skin'),M(st,'cloth'),M(st,'metal'); h=J['hip']; ch=J['ch']; s=J['side']; t=st['thin']
    legs(st,J,c,le,le,.95); torso(st,J,le,.98,.85); arms(st,J,sk,le,sk,.86,le); head(st,J,sk,None,None,12); drape((h+V((0,0,.06)),.16*t,.13*t),(h+V((0,-.01,-.32)),.25,.23),-180,180,le,8,.05,.3,seed=7,curve=1)
    ball(J['sL']+V((0,0,.03)),(.11,.11,.085),m,cut=lambda q:q.z<-.02); hood(st,J,c,sk,.08,op=.01)
    drape((ch+V((0,-.05,.06)),.18*st['sh'],.11),(V((.04,-.14*st['cl'],.3)),.34*st['cl'],.32),-205,-5,c,6,.06,.35,seed=13,n=44)
    tube([ch+V((.1,-.2,-.28)),ch+V((.2,-.2,.18))],[.05,.06],le,n=1); 
    for i in range(4): a=ch+V((.18+i*.018,-.22+i*.02,.17)); tube([a,a+V((.03,0,.13))],[.012,.018],M(st,'bone'),n=1,seg=5)
    g=J['HL']; f,up=sway(p,(0,1,0),V((.12,-.05,1)).normalized()); w=M(st,'wood'); loose=p.get('loose',0); mark('w',g,f,up,False); sr=J['HR']+f*.03
    st1=mat('string',st['col']['bone'],.8); tube([g+up*.78-f*.3,sr],[.006,.006],st1,n=1,seg=5); tube([g-up*.74-f*.3,sr],[.006,.006],st1,n=1,seg=5); sr=sr+(g+f*.1-sr)*loose; q=.22*(1-loose); tube([sr,g+f*q],[.0085,.0085],w,n=1,seg=5); slab([(-.03,0),(0,.1),(.03,0)],g+f*(q-.02),(1,0,0),f,.02,M(st,'edge'))
def step(u,s,amp,lift):
    if u is None: return 0,0
    a=2*math.pi*u+(0 if s>0 else math.pi); return amp*math.cos(a),lift*max(0,-math.sin(a))
def rootling(st,seed=1,atk=.5,u=None,sl=0,both=0):
    """creatura di radici e ossa: gobba, braccia fino a terra, teschio lungo con rami"""
    rn=random.Random(seed); w,b,t=M(st,'root'),M(st,'bone'),st['thin']; h=V((0,-.12,.72)); ch=V((0,.16,1.14)); hd=V((rn.uniform(-.04,.04),.46,1.24))
    tube([h+V((0,-.02,-.04)),V((0,-.14,.95)),ch,V((0,.32,1.2)),hd-V((0,.06,0))],[.06*t,.06*t,.07*t,.05*t,.045],b,n=4,dis=.05,ds=18)
    for i in range(6):
        u=i/5; c=h.lerp(ch,.3+.75*u)+V((0,-.05*math.sin(u*3),.02)); r=.12+.09*math.sin(.6+u*2)
        for q in (1,-1): tube([c,c+V((q*r*.9,.0,.03)),c+V((q*r*1.05,.12,-.03)),c+V((q*r*.35,.22,-.1))],[.018,.021,.018,.006],b,n=3,seg=6)
    ball(ch+V((0,-.02,-.12)),(.1*t,.1*t,.17),w,.5,9)
    ball(hd,(.078,.105,.085),b,.1,10); tube([hd+V((0,.04,-.01)),hd+V((0,.15,-.05)),hd+V((0,.25,-.085))],[(.062,.055),(.045,.04),(.026,.022)],b,side=(1,0,0),n=3); tube([hd+V((0,.02,-.08)),hd+V((0,.12,-.14)),hd+V((0,.2,-.17))],[(.045,.018),(.035,.015),(.012,.01)],b,side=(1,0,0),n=3)
    for q in (1,-1):
        ball(hd+V((q*.052,.06,.015)),(.028,.03,.026),mat('sock','#050404',1)); ball(hd+V((q*.062,.082,.017)),.014,E(st),seg=8)
        a=hd+V((q*.05,-.03,.06)); L=st['cl']; k=a+V((q*.13,-.06,.17)); e=a+V((q*.22*L,.0,.36*L)); tube([a,k,e],[.026,.02,.004],w,n=4,seg=6); tube([k,k+V((q*.13,.05,.05)),k+V((q*.18,.09,.15))],[.016,.011,.003],w,n=3,seg=5); tube([k.lerp(e,.4),k.lerp(e,.4)+V((-q*.05,-.03,.14))],[.012,.002],w,n=1,seg=5)
        s=ch+V((q*.2,.0,.04)); up=atk if q>0 or both else atk*.25; ay,az=step(u,-q,.2,.05); hand=V((q*.33,.38+ay,.12+az)).lerp(V((q*.3,.42,1.75)),up).lerp(V((q*.2,.98,.16)),sl); el,hand=ik(s,hand,.52,.56,(q*.9,-.5,.3))
        ball(s,(.09,.09,.08),w,.6,10); tube([ch+V((q*.05,-.05,.03)),s,s.lerp(el,.5),el],[.05,.062*t,.042*t,.05*t],w,n=4,dis=.03,ds=14); tube([el,el.lerp(hand,.5),hand],[.05*t,.036*t,.04*t],w,n=4,dis=.03,ds=14); tube([s,s.lerp(el,.6)+V((q*.04,0,.03)),el.lerp(hand,.4)],[.018,.022,.01],b,n=3,seg=6)
        dn=(hand-el).normalized(); fr=V((0,1,0))
        for i in range(4): a=V((q*(-.05+i*.035),0,0)); tube([hand,hand+dn*.1+a+fr*.05,hand+dn*.24+a*1.7+fr*.02],[.021,.017,.002],b,n=3,seg=5)
        hp=h+V((q*.09,0,-.02)); fy,fz=step(u,q,.26,.17); ft=V((q*.18,.12*q if u is None else fy,.07+fz)); kn,ft=ik(hp,ft,.4,.42,(q*.3,1,0)); tube([hp,kn],[.06*t,.045*t],w,n=2,dis=.03,ds=14); tube([kn,kn.lerp(ft,.5)-V((0,.04,0)),ft],[.045*t,.034*t,.034],w,n=3,dis=.03,ds=14)
        for i in range(3): tube([ft,ft+V(((i-1)*.07,.09,-.03)),ft+V(((i-1)*.12,.19,-.065))],[.028,.02,.004],w,n=3,seg=5)
    for i in range(int(16*st.get('ragk',1))): p=ch.lerp(h,rn.random())+V((rn.uniform(-.16,.16),-.06,0)); tube([p,p+V((rn.uniform(-.05,.05),-.08,-.12)),p+V((rn.uniform(-.1,.1),-.06,-.3-rn.random()*.25))],[.016,.013,.002],w,n=3,seg=5)
    for i in range(5): p=ch.lerp(h,i/6)+V((0,-.08,.04)); tube([p,p+V((rn.uniform(-.04,.04),-.13,.12))],[.026,.002],b,n=1,seg=6)
def brute(st,atk=.8,u=None,sl=0,both=0):
    """tronco spaccato che cammina: spalle enormi, fauci verticali nel legno, pugni di pietra"""
    rn=random.Random(3); k,w,b,sn=M(st,'bark'),M(st,'root'),M(st,'bone'),M(st,'stone'); 
    tube([V((0,-.08,.62)),V((0,-.1,.9)),V((0,.0,1.35)),V((0,.12,1.85)),V((0,.17,2.1))],[(.3,.28),(.4,.36),(.52*st['sh'],.44),(.46*st['sh'],.38),(.36,.3)],k,side=(1,0,0),seg=36,n=8,dis=.17,ds=7); 
    for i in range(15): a=rn.uniform(0,6.28); r=rn.uniform(.2,.34); p=V((math.cos(a)*r,.17+math.sin(a)*r*.85,2.0)); tube([p,p+V((math.cos(a)*.05,math.sin(a)*.05,rn.uniform(.16,.45)*st['cl']))],[.07,.004],k,n=2,seg=5)
    mw=mat('void','#060507',1); slab([(0,-.36),(.075,-.2),(.11,.05),(.07,.25),(0,.36),(-.05,.2),(-.09,.0),(-.065,-.2)],V((0,.44,1.42)),(1,0,0),(0,-.12,1),.18,mw)
    for i in range(7):
        z=1.14+i*.09
        for q in (1,-1): tube([V((q*(.115-.02*abs(i-3)),.47+.012*i,z)),V((q*.01,.58+.01*i,z-.015))],[.024,.002],b,n=1,seg=5)
    for q in (1,-1):
        ball(V((q*.2,.46,1.8)),(.055,.05,.03),mw); ball(V((q*.2,.5,1.8)),(.026,.02,.015),E(st),seg=8); tube([V((q*.06,.5,1.82)),V((q*.2,.53,1.88)),V((q*.34,.4,1.9))],[.04,.055,.02],k,n=3,dis=.03,ds=12)
        s=V((q*.5*st['sh'],.02,1.72)); up=atk if q>0 or both else 0; ay,az=step(u,-q,.24,.04); hand=V((q*.72,.42+ay,.6+az)).lerp(V((q*.5,.35,2.7)),up).lerp(V((q*.42,1.12,.34)),sl); el,hand=ik(s,hand,.72,.72,(q*1,-.35,.2)); ball(s,(.26,.25,.23),k,.35,7,seg=20)
        tube([s,s.lerp(el,.5),el],[.17,.15,.13],k,n=5,dis=.07,ds=9,seg=14); tube([el,el.lerp(hand,.6),hand],[.13,.16,.14],k,n=5,dis=.07,ds=9,seg=14); ball(hand,(.23,.23,.22),sn,.55,6,seg=14); tube([s+V((0,0,.1)),s+V((q*.16,-.05,.36*st['cl']))],[.06,.004],k,n=2,seg=6)
        for i in range(4): a=el.lerp(hand,.2+.15*i); tube([a+V((q*.12,0,0)),a+V((q*.05,.14,.02)),a+V((-q*.12,.08,0))],[.022,.026,.01],w,n=3,seg=5)
        hp=V((q*.2,-.08,.66)); fy,fz=step(u,q,.28,.16); ft=V((q*.32,.12*q+.02 if u is None else fy,.1+fz)); tube([hp,hp.lerp(ft,.5)+V((q*.04,.06,0)),ft],[.2,.17,.19],k,n=4,dis=.08,ds=8,seg=14)
        for i in range(4): a=-.5+i*.75; tube([ft,ft+V((q*math.cos(a)*.16,math.sin(a)*.2,-.05)),ft+V((q*math.cos(a)*.3,math.sin(a)*.34,-.09))],[.08,.05,.005],w,n=3,seg=6)
def spitter(st,atk=.5,u=None,sl=0,both=0):
    """trampoliere di palude: gambe da uccello, funghi sulla schiena, gozzo acceso che si gonfia e sputa"""
    k,w,b,sn=M(st,'bark'),M(st,'root'),M(st,'bone'),M(st,'stone'); g=1+.42*atk*(1-sl); up=.10*atk*(1-sl); fw=.16*sl
    tube([V((0,-.46,.84)),V((0,-.26,.96)),V((0,.02,1.04)),V((0,.22+fw*.5,1.16+up)),V((0,.34+fw,1.32+up))],[.04,(.21,.17),(.23,.19),(.13,.12),.07],k,side=(1,0,0),n=4,dis=.07,ds=9)
    ball(V((0,.27+fw*.6,.98+up*.4)),(.15*g,.15*g,.19*g),E(st,'magic'),seg=16)
    for q in (1,-1):
        for i in range(3): z=.86+i*.11; tube([V((q*.03,.02,z+.06)),V((q*(.16*g+.03),.24+fw*.6,z)),V((q*.02,.30+fw*.6+.15*g,z-.02))],[.02,.022,.008],b,n=3,seg=5)
    hd=V((0,.42+fw,1.40+up)); ball(hd,(.09,.12,.085),b,.08,10); tube([hd+V((0,.05,-.01)),hd+V((0,.20,-.02+.06*atk)),hd+V((0,.34,-.03+.10*atk))],[.062,.042,.066],k,side=(1,0,0),n=3)
    for q in (1,-1):
        ball(hd+V((q*.06,.05,.045)),.02,E(st),seg=8); tube([hd+V((q*.05,-.05,.05)),hd+V((q*.13,-.16,.15*st['cl'])),hd+V((q*.16,-.30,.20*st['cl']))],[.022,.016,.003],w,n=2,seg=5)
        fy,fz=step(u,q,.27,.2); ft=V((q*.2,.10*q if u is None else fy,.05+fz)); hp=V((q*.12,-.08,.92)); kn,ft=ik(hp,ft,.52,.54,(q*.25,-1,0)); tube([hp,kn],[.062,.036],k,n=2); tube([kn,ft],[.036,.026],b,n=2)
        for i in range(3): tube([ft,ft+V(((i-1)*.08,.11,-.01)),ft+V(((i-1)*.15,.22,-.035))],[.026,.018,.004],b,n=2,seg=5)
    for x,y,z,r in ((-.10,-.20,1.12,.17),(.12,-.06,1.20,.14),(.02,-.36,1.02,.12)): tube([V((x,y,z-.06)),V((x,y,z+.07))],[.035,.03],b,n=1,seg=5); tube([V((x,y,z+.05)),V((x,y,z+.10)),V((x,y,z+.15))],[r,r*.8,.02],sn,n=2)
def skitter(st,atk=.5,u=None,sl=0,both=0):
    """segugio di radici: basso, teschio lungo, quattro zampe che corrono"""
    w,b,t=M(st,'root'),M(st,'bone'),st['thin']; r=.20*atk*(1-sl); f=.26*sl; a=0 if u is None else 2*math.pi*u; bob=.03*math.sin(2*a)
    P=[V((0,-.40,.40+bob)),V((0,-.16,.50-bob)),V((0,.12+f*.6,.50+r*.7+bob)),V((0,.34+f,.56+r))]; tube(P,[.07*t,.10*t,.13*t,.07],w,n=4,dis=.05,ds=14)
    for i in range(4):
        c=P[1].lerp(P[2],.1+i*.3); 
        for q in (1,-1): tube([c+V((0,0,.08)),c+V((q*.15,.02,.02)),c+V((q*.07,.06,-.15))],[.018,.02,.006],b,n=2,seg=5)
        tube([c+V((0,0,.08)),c+V((0,-.08,.24*st['cl']))],[.028,.002],b,n=1,seg=5)
    h=P[3]+V((0,.08,.03)); ball(h,(.075,.10,.075),b,.08,10); tube([h+V((0,.04,.0)),h+V((0,.16,-.03)),h+V((0,.28,-.06))],[.058,.042,.02],b,side=(1,0,0),n=2); tube([h+V((0,.02,-.06)),h+V((0,.12,-.12-.08*atk)),h+V((0,.22,-.13-.12*atk))],[.036,.03,.008],b,side=(1,0,0),n=2)
    for q in (1,-1):
        ball(h+V((q*.05,.06,.03)),.017,E(st),seg=8); tube([h+V((q*.04,-.04,.05)),h+V((q*.10,-.16,.16)),h+V((q*.12,-.26,.17))],[.02,.014,.002],w,n=2,seg=5)
        for y0,ph in ((.14,0),(-.30,.5)):
            v=None if u is None else (u+ph)%1; fy,fz=step(v,q,.24,.16); fr=y0>0; hp=P[2] if fr else P[0]; ft=V((q*.20,y0+(f if fr else 0)+(0 if u is None else fy),.03+fz+(r*1.1 if fr else 0))); kn,ft=ik(hp+V((q*.08,0,0)),ft,.30,.32,(q*.5,-1 if fr else 1,.2)); tube([hp+V((q*.08,0,0)),kn],[.045,.032],w,n=2); tube([kn,ft],[.032,.02],b,n=2)
            for i in range(2): tube([ft,ft+V((q*.02+(i-.5)*.07,.10,-.02))],[.018,.003],b,n=1,seg=5)
    s=.12*math.sin(a); tube([P[0],P[0]+V((s,-.20,.08)),P[0]+V((-s,-.42,.20))],[.04,.022,.003],w,n=3,seg=5)
def keeper(st,atk=.5,u=None,sl=0,both=0):
    """custode della cripta: altissimo, corona di radici, brace nel petto, braccia fino a terra e mani di pietra"""
    rn=random.Random(8); k,w,b,sn,rb,mt=M(st,'bark'),M(st,'root'),M(st,'bone'),M(st,'stone'),M(st,'robe'),M(st,'metal'); a=0 if u is None else 2*math.pi*u; sw=.05*math.sin(a); y0=.10*sl; dz=-.16*sl+.05*atk*(1-sl)
    drape((V((0,-.02,1.42)),.30,.25),(V((sw,-.10,.05)),.66,.62),0,360,rb,folds=9,amp=.06,rag=.22,n=40,rows=14,seed=4)
    drape((V((0,-.10,1.66+dz)),.36,.30),(V((-sw,-.55,.30)),.52,.40),-160,-20,M(st,'cloth'),folds=6,amp=.08,rag=.30,n=30,rows=12,seed=7)
    hx=V((0,-.02,1.36)); ch=V((0,.10+y0,2.02+dz)); nk=ch+V((0,.14,.22)); hd=nk+V((0,.20,.20))
    tube([hx,hx.lerp(ch,.5)+V((0,-.08,0)),ch+V((0,-.06,0)),nk,hd-V((0,.06,0))],[.10,.09,.10,.08,.07],b,n=4,dis=.04,ds=12)
    ball(ch+V((0,.06,-.18)),(.16,.15,.19),E(st,'lamp'),seg=16)
    for i in range(6):
        c=hx.lerp(ch,.38+.13*i)+V((0,-.06,0)); r=.24+.10*math.sin(.6+i*.42)
        for q in (1,-1): tube([c,c+V((q*r*.95,.02,.04)),c+V((q*r*1.05,.20,-.03)),c+V((q*r*.30,.36,-.12))],[.034,.040,.034,.012],b,n=3,seg=6)
    ball(hd,(.13,.17,.15),b,.08,8); tube([hd+V((0,.06,-.03)),hd+V((0,.22,-.10)),hd+V((0,.36,-.18))],[(.10,.09),(.075,.06),(.04,.03)],b,side=(1,0,0),n=3); tube([hd+V((0,.02,-.14)),hd+V((0,.16,-.24-.05*atk)),hd+V((0,.28,-.30-.08*atk))],[(.07,.03),(.055,.025),(.02,.015)],b,side=(1,0,0),n=3)
    drape((hd+V((0,-.03,.16)),.10,.10),(hd+V((0,-.22,-.42)),.36,.30),-215,35,rb,folds=5,amp=.05,rag=.2,n=26,rows=9,seed=3)
    for q in (1,-1):
        ball(hd+V((q*.075,.11,.02)),(.045,.05,.042),mat('sock','#050404',1)); ball(hd+V((q*.085,.145,.022)),.026,E(st),seg=8)
        r0=hd+V((q*.08,-.03,.12)); k1=r0+V((q*.26,-.10,.22)); e1=r0+V((q*.52,.02,.62*st['cl'])); tube([r0,k1,e1],[.055,.045,.008],w,n=4,seg=6)
        for t0,dx,dy,dz2 in ((.25,.16,.14,.20),(.55,.20,.08,.26),(.8,-.08,-.08,.24)): p=k1.lerp(e1,t0); tube([p,p+V((q*dx*.6,dy*.6,dz2*.5)),p+V((q*dx,dy,dz2))],[.030,.020,.004],w,n=2,seg=5)
        s=ch+V((q*.42,-.04,.10)); ay,az=step(u,-q,.22,.05); hand=V((q*.66,.44+ay,.50+az)).lerp(V((q*.62,.30,3.05)),atk).lerp(V((q*.42,1.42,.20)),sl); el,hand=ik(s,hand,.98,.98,(q*1,-.55,.1))
        ball(s,(.25,.24,.22),sn,.4,6); tube([s+V((q*.08,-.06,.10)),s+V((q*.24,-.14,.42*st['cl']))],[.06,.004],w,n=2,seg=5); tube([s+V((q*-.05,-.12,.08)),s+V((q*.02,-.26,.36))],[.05,.004],w,n=2,seg=5)
        tube([s,s.lerp(el,.5),el],[.13,.10,.085],k,n=4,dis=.05,ds=9); tube([el,el.lerp(hand,.55),hand],[.085,.10,.08],k,n=4,dis=.05,ds=9); tube([el.lerp(hand,.45),el.lerp(hand,.62)],[.125,.125],mt,n=1); tube([el.lerp(hand,.70),el.lerp(hand,.82)],[.12,.12],mt,n=1); ball(hand,(.17,.18,.16),sn,.45,6)
        dn=(hand-el).normalized()
        for i in range(4): x=V((q*(-.12+i*.08),0,0)); tube([hand+x*.6,hand+dn*.18+x+V((0,.08,0)),hand+dn*.36+x*1.4+V((0,.05,0))],[.05,.04,.006],sn,n=2,seg=5)
        for i in range(2): p=ch.lerp(hx,.2+.3*i)+V((q*.30,.16,0)); tube([p,p+V((q*.03,.03,-.20)),p+V((q*.01,.02,-.44))],[.022,.020,.016],mt,n=2,seg=5)
HEROES=[barbarian,necromancer,paladin,sorceress,amazon]

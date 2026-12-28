import bpy, math, random, sys
from mathutils import Vector as V, Matrix, noise, Quaternion
R=random.Random(5)
CUR=[]           # oggetti del personaggio in costruzione
MAT={}
def mat(name,col,rough=.85,metal=0,emit=0,vary=.35,scale=9):
    k=name
    if k in MAT: return MAT[k]
    m=bpy.data.materials.new(k); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=='BSDF_PRINCIPLED'); c=[int(col[i:i+2],16)/255 for i in (1,3,5)]; c=[x**2.2 for x in c]
    if emit:
        b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    else:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3
        g=n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'],t.inputs['Vector'])
        r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66
        r.color_ramp.elements[0].color=(*[x*(1-vary*1.5) if vary<.6 else x*.1 for x in c],1); r.color_ramp.elements[1].color=(*[min(1,x*(1+vary)) for x in c],1)
        l.new(t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs[0],r.inputs['Fac'] if 'Fac' in r.inputs else r.inputs[0]); l.new(r.outputs['Color'],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    MAT[k]=m; return m
def obj(vs,fs,m,smooth=True):
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in vs],[],fs); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); CUR.append(o); return o
def spl(pts,rad,n=4):
    P=[V(p) for p in pts]; Q=[];S=[]; rr=[r if isinstance(r,tuple) else (r,r) for r in rad]
    for i in range(len(P)-1):
        a=P[max(0,i-1)];b=P[i];c=P[i+1];d=P[min(len(P)-1,i+2)]
        for k in range(n):
            t=k/n; Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)); s=t*t*(3-2*t); S.append(tuple(rr[i][j]*(1-s)+rr[i+1][j]*s for j in (0,1)))
    Q.append(P[-1]); S.append(rr[-1]); return Q,S
def tube(pts,rad,m,side=None,seg=12,n=4,dis=0,ds=6):
    Q,S=spl(pts,rad,n); vs=[];fs=[]; ref=V(side) if side else None; prev=None
    for i,p in enumerate(Q):
        t=(Q[min(i+1,len(Q)-1)]-Q[max(i-1,0)]).normalized()
        a=ref if ref else (prev if prev else (V((1,0,0)) if abs(t.x)<.8 else V((0,1,0))))
        a=(a-t*a.dot(t)); a=a.normalized() if a.length>1e-4 else t.orthogonal().normalized(); prev=a; b=t.cross(a)
        for k in range(seg):
            w=2*math.pi*k/seg; q=p+a*math.cos(w)*S[i][0]+b*math.sin(w)*S[i][1]
            if dis: q=q+(q-p).normalized()*noise.noise(q*ds)*dis
            vs.append(q)
    N=len(Q)
    for i in range(N-1):
        for k in range(seg): fs.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    fs.append(tuple(range(seg))[::-1]); fs.append(tuple((N-1)*seg+k for k in range(seg))); return obj(vs,fs,m)
def ball(c,r,m,dis=0,ds=6,rot=None,cut=None,seg=16):
    r=r if isinstance(r,tuple) else (r,)*3; vs=[];fs=[]; c=V(c); q=rot or Quaternion(); rn=seg//2+2
    for i in range(rn+1):
        for k in range(seg):
            th=math.pi*i/rn; ph=2*math.pi*k/seg; d=V((math.sin(th)*math.cos(ph)*r[0],math.sin(th)*math.sin(ph)*r[1],math.cos(th)*r[2]))
            if dis: d*=1+noise.noise((d+c)*ds)*dis
            vs.append(c+q@d)
    for i in range(rn):
        for k in range(seg):
            f=(i*seg+k,(i+1)*seg+k,(i+1)*seg+(k+1)%seg,i*seg+(k+1)%seg)
            if cut and cut(sum((V(vs[j]) for j in f),V())/4-c): continue
            fs.append(f)
    return obj(vs,fs,m)
def drape(top,bot,a0,a1,m,folds=7,amp=.05,rag=.12,n=44,rows=12,curve=1.3,seed=0,side=None):
    """stoffa: top/bot=(centro,rx,ry); angoli in gradi, 90 = davanti (+Y), -90 = dietro"""
    rn=random.Random(seed); vs=[];fs=[]; tc,tx,ty=V(top[0]),top[1],top[2]; bc,bx,by=V(bot[0]),bot[1],bot[2]; sx=V(side) if side else V((1,0,0)); fy=V((0,0,1)).cross(sx)
    full=abs(a1-a0)>=359; end=[1-rag*rn.random()**.7*(1.6 if rn.random()<.25 else 1) for _ in range(n+1)]
    for k in range(n+1): pass
    if full: end[n]=end[0]
    for j in range(rows+1):
        for k in range(n+1):
            u=k/n; a=math.radians(a0+(a1-a0)*u); v=j/rows*end[k]; e=v**curve
            f=1+(math.sin(a*folds+seed)+.6*math.sin(a*folds*1.7+seed*2+v*2))*amp*v*2.2
            vs.append(tc.lerp(bc,v)+sx*math.cos(a)*(tx+(bx-tx)*e)*f+fy*math.sin(a)*(ty+(by-ty)*e)*f)
    for j in range(rows):
        for k in range(n): fs.append((j*(n+1)+k,j*(n+1)+k+1,(j+1)*(n+1)+k+1,(j+1)*(n+1)+k))
    return obj(vs,fs,m)
def slab(pts2,o,x,y,th,m,edge=None):
    """piastra: poligono 2D su assi x,y, più sottile al bordo se edge"""
    o=V(o);x=V(x).normalized();y=V(y).normalized();z=x.cross(y); n=len(pts2); c=[sum(p[i] for p in pts2)/n for i in (0,1)]; vs=[];fs=[]
    for s in (1,-1):
        vs+= [o+x*p[0]+y*p[1]+z*s*th*(.15) for p in pts2]; vs+=[o+x*(c[0]+(p[0]-c[0])*.6)+y*(c[1]+(p[1]-c[1])*.6)+z*s*th*.5 for p in pts2]
    for b in (0,2*n):
        fl=b>0
        for k in range(n):
            f=(b+k,b+(k+1)%n,b+n+(k+1)%n,b+n+k); fs.append(f[::-1] if fl else f)
        f=tuple(b+n+k for k in range(n)); fs.append(f[::-1] if fl else f)
    for k in range(n): fs.append((k,2*n+k,2*n+(k+1)%n,(k+1)%n))
    return obj(vs,fs,m,False)
def bx(c,s,m,rot=(0,0,0),dis=0,sub=2):
    import bmesh; b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
    if dis: bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=sub,use_grid_fill=True)
    from mathutils import Euler
    q=Euler(rot).to_matrix(); vs=[]
    for v in b.verts:
        p=V((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))
        if dis: p+=p.normalized()*noise.noise(p*3+V(c)*7)*dis
        v.co=q@p+V(c)
    me=bpy.data.meshes.new('b'); b.to_mesh(me); b.free(); o=bpy.data.objects.new('b',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); CUR.append(o); return o
def ik(a,c,l1,l2,pole):
    a=V(a);c=V(c);d=c-a;L=d.length
    if L>(l1+l2)*.995: c=a+d.normalized()*(l1+l2)*.995; d=c-a; L=d.length
    x=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(0,l1*l1-x*x)); t=d.normalized(); p=V(pole); p=(p-t*p.dot(t)); p=p.normalized() if p.length>1e-4 else t.orthogonal().normalized()
    return a+t*x+p*h,c
def place(objs,loc,face,s=1,tall=1):
    a=math.atan2(-face[0],face[1]); M=Matrix.Translation(V((loc[0],loc[1],loc[2] if len(loc)>2 else 0)))@Matrix.Rotation(a,4,'Z')@Matrix.Diagonal((s,s,s*tall,1))
    for o in objs: o.matrix_world=M@o.matrix_world

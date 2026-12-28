// GLSL condiviso. Tutto è opaco e a gradini: niente ombre dinamiche, niente trasparenze costose.
export const COMMON = /* glsl */`
uniform float uTime; uniform sampler2D uNoise; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform vec2 uPix,uEnd; uniform float uBake;
const vec3 SUN = vec3(-.553,.753,.352);
// Aspetti cupi: sole duro, ambiente, buio oltre la luce dell'eroe. uBm = fascio, inizio e fine del buio, quanto buio
uniform float uDark,uT,uZn,uHat; uniform vec3 uFoc,uSunD,uSunC,uAmb,uFogC,uDay; uniform vec4 uBm;
// uDay = tinta dell'ora: tocca sole e ambiente, mai i fuochi. uHat = forza del retino scelta nei Settings
// Retino 4x4 agganciato al mondo: uPix sono i texel percorsi dalla camera, così non sfarfalla.
float bayer(){
  ivec2 q = ivec2(mod(floor(gl_FragCoord.xy) + uPix, 4.));
  const float b[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  return (b[q.x + q.y*4] + .5)/16. - .5;
}
vec3 litD(vec3 alb, vec3 n, vec3 wp){
  vec3 bk=alb*(.50+.85*max(dot(n,vec3(-.50,.70,.50)),0.))*(uBake<.9?.42:1.);
  float nz=texture2D(uNoise,wp.xz*.05).r, op=1.; vec2 q=wp.xz-uFoc.xz;
  if(uBm.x>.5){ float s=dot(q,vec2(.7071,-.7071)), t=dot(q,vec2(.7071,.7071)), e=length(vec2((s-.8)/8.6,(t+s*.12)/4.7))+(nz-.5)*.55;
    op=max(1.-smoothstep(.94,1.02,e), .8*smoothstep(.605,.635,texture2D(uNoise,wp.xz*.021+.37).r)); }
  vec3 c=alb*(uAmb+uSunC*max(dot(n,uSunD),0.)*op)*uDay;
  for(int i=0;i<4;i++){ vec3 L=uLP[i].xyz-wp; float D=length(L), a=max(0.,1.-D/uLP[i].w); c+=(alb*1.55+.015)*uLC[i]*min(a*a,.62)*(.30+.70*max(0.,dot(n,L/max(D,.01)))); }
  c*=1.-uBm.w*smoothstep(uBm.y,uBm.z,length(q)+(nz-.5)*4.);
  c=mix(c,uFogC*uDay*.6,smoothstep(uEnd.x,uEnd.y,length(wp.xz)));
  return uBake>.5?bk:c;
}
vec3 litA(vec3 alb, vec3 n, vec3 wp){
  float b = bayer()*uHat;
  float cloud = texture2D(uNoise, wp.xz*.011 + uTime*vec2(.007,.004)).r;
  float open = max(uBake, smoothstep(.44,.5, cloud + b*.05));
  float l = max(dot(n,SUN),0.) * mix(.3,1.,open);
  l = floor(l*4. + .5 + b*.55)/4.;
  vec3 c = alb*mix(vec3(.36,.38,.56), vec3(1.16,1.02,.86), l)*(uBake>.5?vec3(1.):uDay);
  for(int i=0;i<4;i++){
    float a = max(0., 1. - distance(wp,uLP[i].xyz)/uLP[i].w);
    a = floor(a*5. + .5 + b)/5.;
    c += (alb*.9+.05)*uLC[i]*a;
  }
  float r = length(wp.xz);
  return uBake>.5 ? c : mix(c, vec3(.035,.05,.085), smoothstep(uEnd.x+1.,uEnd.y+1., r + b*2.));
}
vec3 lit(vec3 alb, vec3 n, vec3 wp){ vec3 o=vec3(0.); if(uDark>.5||uZn>.5) o=litD(alb,n,wp); else o=litA(alb,n,wp); return o; }`

// Mappa della terra (lands.js): r orlo (dentro > 0), g distanza dal sentiero, b liquido, a lastricato. Tutte le terre usano lo stesso dipinto, cambiano colori e segni.
// uSet: 0 bosco e villaggio, 1 palude, 2 cava, 3 piana d'ossa, 4 conca di neve · uGr quanta erba
export const PLAN = /* glsl */`
// uBio: di che luogo è il suolo della superficie. r foglie di rame, g terra di tomba, b cenere, a prato in fiore
uniform sampler2D uPlan,uBio; uniform float uSet,uGr,uSpan;
vec4 land(vec2 w){ vec4 t=texture2D(uPlan,w/uSpan+.5); return vec4(t.r*16.-8.,t.g*8.,t.b*8.-4.,t.a); }
float h(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
// Crepe a poligoni: distanza dal lato più vicino
float crack(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)), o=vec2(h(i+g+3.),h(i+g+57.)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return b-a; }`

// ---- Terreno dipinto UNA volta sola in una texture; a ogni fotogramma costa una lettura.
export const bakeVS = /* glsl */`varying vec2 vW; uniform vec3 uTile; void main(){ vW = uTile.xy+vec2(position.x,-position.y)*uTile.z; gl_Position = vec4(position.xy,0.,1.); }`
export const bakeFS = PLAN + /* glsl */`
varying vec2 vW; uniform vec3 uGc[9];
// uGc: 0-3 terreno dal basso all'alto, 4 5 granelli, 6 7 sentiero, 8 pietra della piazzola
void main(){
  vec2 w = floor(vW*16.)/16.; vec4 L=land(w);
  float n = fbm(w*.22+3.), m = fbm(w*1.3+40.);
  float g = n*.75 + m*.35;
  vec3 c = g<.42 ? uGc[0] : g<.53 ? uGc[1] : g<.64 ? uGc[2] : uGc[3];
  float a = g<.36+.3*(1.-uGr) || uGr<.01 ? .04 : 0.;
  vec2 cell = floor(w*5.); float lh = h(cell+.5);
  if(lh > .955 - .10*smoothstep(.45,.7,n)) c = lh>.985 ? uGc[4] : uGc[5];
  if(uSet<.5){ vec4 B=texture2D(uBio,w/uSpan+.5); float g2=h(floor(w*7.)+3.), jt=(m-.5)*.9;       // ogni luogo ha il suo suolo
    if(B.r+jt>.5){ c=mix(c,g<.5?vec3(.42,.20,.13):vec3(.55,.29,.15),.72); if(g2>.80) c=g2>.93?vec3(.90,.52,.20):vec3(.70,.30,.14); if(g2<.2) a=.04; }
    if(B.g+jt>.5){ c=mix(c,vec3(.22,.21,.25),.62); if(g2>.95) c=vec3(.60,.57,.50); if(g2<.55) a=.04; }
    if(B.b+jt>.5){ c=mix(c,g<.52?vec3(.13,.12,.13):vec3(.23,.21,.21),.86); if(g2>.93) c=vec3(.42,.39,.37); if(g2>.988) c=vec3(.85,.36,.12); a=.04; }
    if(B.a+jt>.5&&lh>.90) c=lh>.97?vec3(.86,.80,.62):lh>.94?vec3(.62,.42,.56):vec3(.52,.58,.28); }
  if(uSet>1.5&&uSet<2.5){ float k=crack(w*.42+m*.5); if(k<.05) c = n>.52&&k<.03 ? uGc[4] : uGc[0]*.55; else if(k<.09) c*=1.25; }
  if(uSet>2.5&&uSet<3.5){ float k=crack(w*.62); if(k<.07) c = k<.035 ? uGc[3]*1.08 : uGc[1]*.82; }
  if(uSet>3.5){ float k=sin(w.x*1.3+w.y*2.1+n*14.+m*3.); if(k>.86) c=uGc[1]; if(crack(w*.2+9.)<.02) c=uGc[0]; }
  float pd = L.g + (m-.5)*1.5;
  if(pd<1.25){ c = m>.52 ? uGc[6] : uGc[7]; a = .04; if(pd>1.02) c*=.8; }
  if(L.a+(m-.5)*.8>.5){ vec2 t = w*1.1; t.x += .5*floor(mod(t.y,2.)); vec2 f = fract(t); float hh = h(floor(t)+9.);
    c = mix(uGc[8]*.86,uGc[8]*1.16,floor(hh*3.)/2.); if(min(f.x,f.y)<.09) c = uGc[8]*.52; if(hh>.86) c = mix(uGc[8],uGc[1],.6)*.8; a=.04; }
  c*=mix(1.,.5,smoothstep(.3,-2.6,L.r+(m-.5)*2.)); if(L.r<-.6) a=.04;
  // liquido: alpha = distanza dalla riva
  float sd = L.b + (m-.5)*1.1;
  if(sd>-.55){ c = (m>.5 ? uGc[7]*.84 : uGc[7]*.68); if(uSet>1.5&&uSet<2.5) c=uGc[0]*.5; if(uSet>3.5) c=uGc[3]*1.04; a=.04; }
  if(sd>0.) a = clamp(.12 + sd*.45, .12, 1.);
  gl_FragColor = vec4(c,a);
}`
export const shadowVS = /* glsl */`attribute vec4 iP; uniform vec3 uTile; varying vec2 vU; varying float vS;
void main(){ vU = position.xy; vS = iP.x; vec2 w = iP.xy + vec2(.62,-.40)*iP.z + vec2(position.x*.84-position.y*.54, -position.x*.54-position.y*.84)*vec2(iP.z*1.25,iP.z*1.05);
  w=(w-uTile.xy)/uTile.z; gl_Position = vec4(w.x,-w.y,0.,1.); }`
export const shadowFS = /* glsl */`varying vec2 vU; varying float vS;
void main(){ float a = atan(vU.y,vU.x); float r = length(vU) + .10*sin(a*7.+vS) + .06*sin(a*13.+vS*3.); if(r>.86) discard; gl_FragColor = vec4(.50,.54,.70,1.); }`

export const groundVS = /* glsl */`uniform vec3 uCam; varying vec3 vW; void main(){ vW = position+vec3(uCam.x,0.,uCam.z); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`
export const groundFS = COMMON + /* glsl */`
uniform sampler2D uGround; uniform vec3 uHero; uniform vec3 uWa[3],uMist; uniform float uShade,uFogA,uLq,uTor; varying vec3 vW;
void main(){
  vec4 t = texture2D(uGround, vec2(vW.x,-vW.z)/uTor); bool dk=uDark>.5;
  vec3 c = t.rgb;
  if(t.a>.1){                                                          // uLq: 0 acqua e salamoia, 1 lava, 2 ghiaccio
    float T = uLq>1.5 ? 0. : uLq>.5 ? uTime*.3 : uTime;
    float n = texture2D(uNoise, vec2(vW.x*.09, vW.z*.05 - T*.045)).g;
    float k = texture2D(uNoise, vec2(vW.x*.16+.3, vW.z*.07 - T*.09)).g;
    float d = t.a + (n-.5)*.35, hd = distance(vW.xz,uHero.xz);
    if(uLq>1.5){ c = d<.30 ? uWa[2]*.82 : d<.62 ? uWa[0] : uWa[1]; if(abs(k-.5)<.012||abs(n-.52)<.008) c = uWa[2]; if(fract(vW.x*.31+vW.z*.42+n*1.4)<.05) c = mix(c,uWa[2],.7); }
    else {
      c = d<.33 ? mix(uWa[0],uWa[2],dk?0.:.12) : d<.62 ? uWa[0] : uWa[1];
      if(k>.635) c = uWa[2];
      if(t.a < .19 + .07*sin(T*1.6 + vW.z*2. + n*9.)) c = uLq>.5 ? uWa[1]*.35 : uWa[2]*(dk?.7:1.18);
      if(uLq<.5 && hd<1.5 && fract(hd*1.6 - uTime*1.5)<.16 && n>.42) c = uWa[2]*(dk?1.:1.1);
    }
    if(uLq>.5&&uLq<1.5&&uShade>.9){ gl_FragColor=vec4(c*(.86+.2*sin(uTime*.9+n*12.)),0.); return; }   // la lava fa luce da sola
  }
  c = lit(c,vec3(0.,1.,0.),vW)*uShade;
  if(uFogA>0.){ float f=texture2D(uNoise,vW.xz*.021+uTime*vec2(.006,.003)).r*.65+texture2D(uNoise,vW.xz*.06-uTime*vec2(.009,.004)).g*.35; c=mix(c,uMist*uDay*1.5,uFogA*smoothstep(.40,.66,f)); }
  gl_FragColor = vec4(c, 0.);
}`

// Terreno delle cripte: lastre spezzate, fango, sangue secco. uTl: lastra, lastra scura, fango, sangue
export const darkBakeFS = PLAN + /* glsl */`
varying vec2 vW; uniform vec3 uTl[4]; uniform float uZn; uniform sampler2D uMap;
void main(){
  vec2 w=floor(vW*26.)/26.+100.; vec2 o=w-100.; float n=fbm(w*.22+3.), m=fbm(w*1.3+40.), g=vn(w*9.);
  vec3 mud=uTl[2]*(.62+.75*m+.35*(g-.5)); vec2 pb=floor(w*6.); if(h(pb+.5)>.955) mud=mix(mud,uTl[1],.55)*(.8+.5*h(pb+3.));
  if(uZn>.5){                                                          // dungeon: tutto lastricato, buio oltre i muri, ombra ai loro piedi
    vec2 mp=(o+28.)/56.; float in0=texture2D(uMap,mp).r, sh=1.; for(int i=0;i<8;i++){ float an=float(i)*.7854; vec2 dd=vec2(cos(an),sin(an))/56.; sh=min(sh,.62+.38*texture2D(uMap,mp+dd*.32).r); sh=min(sh,.82+.18*texture2D(uMap,mp+dd*.75).r); }
    vec2 T=vec2(w.x/1.25,w.y/1.25); T.x+=.5*mod(floor(T.y),2.); vec2 D=floor(T), F=fract(T); float H=h(D+9.); if(H>.72){ F=fract(F*2.); D=D*2.+floor(fract(T)*2.)+.5; }
    float E=min(min(F.x,1.-F.x),min(F.y,1.-F.y))*(H>.72?.62:1.25)+(g-.5)*.05; vec3 c=mix(uTl[0],uTl[1],step(.5,h(D+3.)))*(.78+.30*h(D+5.))*(.74+.52*fbm(w*3.+D*7.));
    if(E<.03) c=mud*.40; else if(E<.08) c*=(F.x<.13||F.y<.13)?1.25:.68;
    if(h(D+17.)>.90) c=mix(c,mud*.7,.75); if(abs(vn(w*2.1+D*3.)-.5)<.018&&h(D+7.)>.5) c*=.42;
    vec2 L=floor(o/4.6), P=(L+.3+.4*vec2(h(L+61.),h(L+91.)))*4.6; float B=length(o-P)-.7*h(L+51.)-(vn(w*3.4)-.5)*.8; if(h(L+71.)>.62&&B<0.) c=uTl[3]*(.7+.5*m)*(B>-.07?.7:1.);
    gl_FragColor=vec4(in0<.5?vec3(0.):c*sh,.04); return;
  }
  // foresta: terra, muschio, radici e foglie marce; lastre solo nella piazzola e, rade, lungo il sentiero
  vec4 L=land(o); bool S2=uSet>1.5&&uSet<2.5,S3=uSet>2.5&&uSet<3.5,S4=uSet>3.5;
  vec3 moss=S2?mud*.72:S3?mix(mud,uTl[0],.38):S4?mix(mud,uTl[0],.62)*1.1:mud*vec3(.92,1.30,.80)*1.25; float gm=n*.75+m*.35; vec3 c=gm<.46?mud*.82:gm<.56?mix(mud,moss,.55):moss; float a=gm>.50+.2*(1.-uGr)&&g>.25&&uGr>.01?0.:.04; if(S4) c=mix(c,uTl[0],.30+.25*n);
  vec2 lc=floor(w*5.); float lh=h(lc+.5); if(lh>.93-.10*smoothstep(.45,.7,n)) c=lh>.985?mix(uTl[3],uTl[0],.55)*1.05:mix(mud,uTl[1],.45);
  if(abs(vn(w*vec2(1.1,1.7))-.5)<.022&&n>.44) c=mix(c,uTl[1],.35)*.62;
  if(uSet<.5){ vec4 B=texture2D(uBio,o/uSpan+.5); float g2=h(floor(w*8.)+3.), jt=(m-.5)*.9; float yy=dot(mud,vec3(.3,.55,.15));
    if(B.r+jt>.5){ c=mix(c,mix(uTl[3],vec3(1.,.52,.24)*yy*1.9,.6),.55)*(.8+.45*m); if(g2>.82) c=vec3(1.25,.60,.24)*yy*(g2>.93?3.:2.1); if(g2<.35) a=.04; }
    if(B.g+jt>.5){ c=mix(c,mix(mud,uTl[1],.35)*.85,.7); if(g2>.965) c=uTl[0]*1.05; if(g2<.6) a=.04; }
    if(B.b+jt>.5){ c=mix(c,vec3(yy)*(.42+.5*m),.9); if(g2>.94) c=vec3(yy)*2.; if(g2>.99) c=vec3(1.5,.55,.16)*yy*4.; a=.04; }
    if(B.a+jt>.5){ if(lh>.90) c=lh>.965?uTl[0]*1.1:mix(moss,uTl[1],.4)*1.3; } }
  if(S2){ float k=crack(o*.42+m*.5); if(k<.05) c=n>.50&&k<.03?uTl[3]*1.9:mud*.35; else if(k<.09) c*=1.35; }
  if(S3){ float k=crack(o*.62); if(k<.07) c=k<.035?uTl[0]*.95:mud*.55; }
  if(S4){ float k=sin(o.x*1.3+o.y*2.1+n*14.+m*3.); if(k>.84) c*=.82; if(crack(o*.2+9.)<.02) c=mix(mud,uTl[1],.5)*.7; }
  float pd=L.g+(m-.5)*1.5;
  if(pd<1.35){ c=mix(mud*1.5,uTl[1],.28+.3*m)*(pd>1.1?.72:1.); a=.04; } bool must=L.a+(m-.5)*.8>.5; vec2 t=vec2(w.x/1.02,w.y/.86); t.x+=.5*mod(floor(t.y),2.); vec2 id=floor(t), f=fract(t); float hh=h(id+9.);
  if(must ? hh<.90 : pd<1.2 ? hh<.16 : hh<.02&&uSet<1.5){
    float e=min(min(f.x,1.-f.x)*1.02,min(f.y,1.-f.y)*.86)+(g-.5)*.07-(h(id+1.)>.7?.03:0.);
    if(e<.03) c=mud*.42; else {
      c=mix(uTl[0],uTl[1],step(.55,h(id+3.)))*(.74+.36*h(id+5.))*(.74+.52*fbm(w*3.+id*7.));
      if(e<.085) c*=(f.x<.13||f.y<.13)?1.28:.66;
      if(abs(vn(w*2.1+id*3.)-.5)<.020&&h(id+7.)>.45) c*=.42;
      c=mix(c,mud,.55*smoothstep(.52,.68,m)); }
    a=.04; }
  vec2 cl=floor(o/3.4), ct=(cl+.3+.4*vec2(h(cl+101.),h(cl+131.)))*3.4; float bd=length(o-ct)-.62*h(cl+151.)-(vn(w*3.4)-.5)*.75; if(h(cl+171.)>(uSet<.5?.84:.93)&&bd<0.) c=uTl[3]*(.75+.5*m)*(bd>-.07?.7:1.);
  c*=mix(1.,.45,smoothstep(.3,-2.6,L.r+(m-.5)*2.)); if(L.r<-.6) a=.04;
  float sd=L.b+(m-.5)*1.1; if(sd>-.55){ c=S4?uTl[0]*.9:mud*.7; a=.04; } if(sd>0.) a=clamp(.12+sd*.45,.12,1.);
  gl_FragColor=vec4(c,a);
}`
// Ombra dei rami proiettata sul terreno, dipinta una volta sola
// Muri a conci: il disegno nasce dalla posizione, quindi non serve nessuna texture
export const wallVS = /* glsl */`varying vec3 vW,vN; void main(){ vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
export const wallFS = COMMON + /* glsl */`uniform vec3 uTl[4]; varying vec3 vW,vN;
float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
void main(){
  bool top=vN.y>.5; vec2 p=top?vW.xz:vec2(vN.x>.5?-vW.z:vW.x,vW.y); vec2 s=top?vec2(1.):vec2(.92,.50), t=(p+100.)/s; t.x+=.5*mod(floor(t.y),2.); vec2 d=floor(t), f=fract(t), e2=min(f,1.-f)*s; float n1=texture2D(uNoise,p*.33).g, e=min(e2.x,e2.y)+(n1-.5)*.05;
  vec3 c=mix(uTl[0],uTl[1],step(.5,hh(d+3.)))*(.70+.34*hh(d+5.))*(.70+.6*n1); vec3 n=vN;
  if(e<.030) c*=.30; else if(e<.075){ bool up=top?f.x<.12||f.y<.12:f.y>.84||f.x<.10; c*=up?1.32:.66; }
  c*=1.35; if(top) c*=.55; else { c*=.72+.28*smoothstep(0.,.9,vW.y); if(hh(d+11.)>.93) c*=.55; if(texture2D(uNoise,p*vec2(.9,.12)).r>.66) c=mix(c,uTl[2]*1.1,.6); }
  gl_FragColor=vec4(lit(c,n,vW),1.);
}`
export const branchVS = /* glsl */`attribute vec4 iP; uniform vec3 uShD,uTile; void main(){ float c=cos(iP.w),s=sin(iP.w); vec3 p=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*position*iP.z; vec2 w=p.xz+iP.xy+uShD.xy*p.y*uShD.z*1.3; w=(w-uTile.xy)/uTile.z; gl_Position=vec4(w.x,-w.y,0.,1.); }`
export const branchFS = /* glsl */`void main(){ gl_FragColor=vec4(.52,.52,.56,1.); }`

export const treeVS = /* glsl */`
attribute vec4 iP; attribute vec4 aC; attribute vec4 aQ; uniform vec3 uR,uU; varying vec3 vW,vN,vV; varying vec4 vC;
uniform float uTime;
void main(){
  float c=cos(iP.w), s=sin(iP.w); mat3 R = mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 p = R*position*iP.z;
  float sw = sin(uTime*1.3 + iP.x + position.x*1.7)*.035*p.y; p.x += sw; p.z += sw*.6;
  p += (uR*aQ.x + uU*aQ.y)*iP.z;
  vW = p + vec3(iP.x,0.,iP.y); vN = R*normal; vC = vec4(aC.rgb, aC.a);
  float t = fract(sin(iP.x*12.9+iP.y*78.2)*43758.5);
  if(aC.a>.5) vC.rgb *= t<.45 ? vec3(1.) : t<.8 ? vec3(.86,1.18,.86) : vec3(1.12,.72,.95);
  vec4 v = viewMatrix*vec4(vW,1.); vV = v.xyz; gl_Position = projectionMatrix*v;
}`
export const treeFS = COMMON + /* glsl */`
uniform vec3 uHV; varying vec3 vW,vN,vV; varying vec4 vC;
void main(){
  // le chiome davanti al personaggio si aprono a retino
  float q = length((vV.xy-uHV.xy-vec2(0.,.4))*vec2(1.,.85));
  if(vV.z>uHV.z+.7 && q<2.5 && bayer()+.5 > (q-1.1)/1.4) discard;
  gl_FragColor = vec4(lit(vC.rgb,normalize(vN),vW), .7);
}`

export const grassVS = /* glsl */`
attribute vec4 iP; uniform vec3 uHero, uCam; uniform sampler2D uGround; uniform float uTime,uTor; varying vec3 vW; varying vec3 vC;
void main(){
  vec2 b = iP.xy + 36.*floor((uCam.xz-iP.xy)/36.+.5);         // i ciuffi seguono la camera: il numero non cresce mai
  vec4 g = texture2D(uGround, vec2(b.x,-b.y)/uTor);
  float k = g.a<.02 ? iP.z : 0.;
  vec3 p = position*k; float hh = position.y;
  p.x += sin(uTime*2. + b.x*.6 + b.y*.4)*.10*hh;
  vec2 away = b-uHero.xz; float d = length(away); p.xz += away/max(d,.1)*max(0.,.9-d)*.55*hh;
  vW = vec3(b.x,0.,b.y); vC = g.rgb*(1.+.42*hh*iP.w);
  gl_Position = projectionMatrix*viewMatrix*vec4(vW+p,1.);
}`
export const grassFS = COMMON + /* glsl */`varying vec3 vW,vC; void main(){ gl_FragColor = vec4(lit(vC,vec3(0.,1.,0.),vW),0.); }`

export const solidVS = /* glsl */`attribute vec3 aC; varying vec3 vW,vN,vC,vV; void main(){ vW=position; vN=normal; vC=aC; vec4 v=viewMatrix*vec4(position,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }`
export const solidFS = COMMON + /* glsl */`uniform vec3 uHV; varying vec3 vW,vN,vC,vV; void main(){ if(vW.y>.9&&vV.z>uHV.z+.7){ float q=length((vV.xy-uHV.xy-vec2(0.,.3))*vec2(1.,.85)); if(q<2.3&&bayer()+.5>(q-1.)/1.3) discard; }
  vec3 c = vC*(.86+.28*step(.5,texture2D(uNoise,(vW.xz+vW.y*vec2(.7,.4))*.35).g)); gl_FragColor = vec4(lit(c,normalize(vN),vW),1.); }`

// Cascata: fili d'acqua che scendono a gradini, schiuma in cima e in fondo
export const fallVS = /* glsl */`varying vec3 vW; varying vec2 vU; void main(){ vW=position; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
export const fallFS = COMMON + /* glsl */`uniform vec3 uWa[3]; varying vec3 vW; varying vec2 vU;
void main(){ float x=vU.x, y=vU.y; float e=abs(x-.5)*2.+(texture2D(uNoise,vec2(y*.9-uTime*.1,.3)).g-.5)*.34; if(e>.93) discard; float s=texture2D(uNoise,vec2(x*1.15,y*.16+uTime*.42)).g, t=texture2D(uNoise,vec2(x*2.6+.4,y*.3+uTime*.66)).r;
  vec3 c=s>.56?uWa[2]:s>.47?uWa[0]*1.25:uWa[1]*1.1; if(t>.62) c=uWa[2]*1.15; if(e>.80) c=mix(c,uWa[2],.6); if(y<.13+.10*t||y>.955) c=uWa[2]*1.2; gl_FragColor=vec4(lit(c,normalize(vec3(.5,.7,.5)),vW)*1.12,0.); }`

// ---- Personaggi: l'animazione è tutta nel vertex shader. Ogni specie = 1 draw call, qualunque sia il numero.
export const charVS = /* glsl */`
attribute vec4 iP, iA; attribute vec2 iB; attribute vec4 aC; attribute vec4 aPart; uniform float uSlam,uT;
varying vec3 vW,vN,vL; varying vec4 vC; varying vec2 vF;
mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
vec3 grip(vec3 pv,float a){ vec3 o=vec3(pv.x,1.14,0.); return rx(a)*(pv-o)+o; }   // dove va la mano quando il braccio gira dalla spalla
void main(){
  vec3 p = position, n = normal; float id = aPart.x; vec3 pv = aPart.yzw;
  float s = sin(iA.x), mv = iA.y, at = iA.z; mat3 M = mat3(1.);
  float w = smoothstep(0.,.18,at)*(1.-smoothstep(.72,1.,at)), sm = s*.62*mv*(1.-w);   // sm: passo del braccio che porta l'arma
  if(id==1.) M = rx( s*.85*mv); else if(id==2.) M = rx(-s*.85*mv);
  if(uSlam<.5){
    if(id==3.) M = rx(-s*.6*mv - .5*w);
    if(id==4.) M = rx( sm - 1.3*w);
    if(id==6.) M = rx(sm + .12 + .16*mv*(1.-w) + 1.38*w);
    p = M*(p-pv)+(id==6. ? grip(pv,sm) : pv); n = M*n; if(id==6.) p += vec3(0.,.28,.34)*w;
    float sw = mix(1.7,-1.7,smoothstep(.14,.55,at))*w;
    mat3 Y = ry(id==4.||id==6. ? sw : (id==0.||id==3.||id==5.) ? sw*.3 : 0.); p = Y*p; n = Y*n;
  } else if(uSlam>1.5){
    if(id==3.) M = rx(-s*.6*mv - 1.1*w);
    if(id==4.) M = rx( sm - 1.45*w);
    if(id==6.) M = rx(sm);
    p = M*(p-pv)+(id==6. ? grip(pv,sm) : pv); n = M*n; if(id==6.) p += vec3(.12,.34,.5)*w;
  } else {
    float up = smoothstep(0.,.6,at)*(1.-smoothstep(.62,.74,at)), dn = smoothstep(.62,.74,at)*(1.-smoothstep(.85,1.,at));
    if(id==3.) M = rx(-s*.7*mv - 2.5*up - 1.0*dn);
    if(id==4.) M = rx( s*.7*mv - 2.5*up - 1.0*dn);
    p = M*(p-pv)+pv; n = M*n;
    if(id!=1.&&id!=2.){ mat3 T = rx(-.25*up+.45*dn); p.y-=.45; p=T*p; p.y+=.45; n=T*n; }
  }
  if(id!=1.&&id!=2.) p.y += abs(s)*.07*mv;
  vL = p; mat3 Y = ry(iP.w); p = Y*p*iB.x; vN = Y*n;
  vW = p + iP.xyz; vC = aC; vF = vec2(iA.w, iB.y);
  vec4 v = viewMatrix*vec4(vW,1.); if(iA.w>7.5){ float d=iA.w-8.; v.xy+=(d<.5?vec2(1.,0.):d<1.5?vec2(-1.,0.):d<2.5?vec2(0.,1.):vec2(0.,-1.))/uT; v.z-=.3; }   // copie per il contorno dell'esemplare raro
  gl_Position = projectionMatrix*v;
}`
export const charFS = COMMON + /* glsl */`
uniform vec3 uElite; vec3 champ(vec3 c, float f){ if(f>4.5) return f>5.5 ? c*2.3+vec3(.20,.07,.02) : c*2.1+vec3(.10,.07,.05); return mix(c,uElite*(.14+1.6*dot(c,vec3(.33))),.7); }
vec3 hit(vec3 c, float f){ return f>1.5 ? champ(c,f) : f>=0. ? mix(c,vec3(1.,.95,.82),f) : f<-1. ? mix(c,vec3(.42,1.,.30)*(.16+1.35*dot(c,vec3(.3,.55,.15))),-f-1.) : mix(c,vec3(.45,.95,1.)*(.28+dot(c,vec3(.3))),-f); }
uniform float uAl; varying vec3 vW,vN,vL; varying vec4 vC; varying vec2 vF;
void main(){
  if(vF.y>0. && fract(sin(dot(floor(vL*9.),vec3(12.9,78.2,37.7)))*43758.5) < vF.y*1.05) discard;
  if(vF.x>7.5){ gl_FragColor=vec4(uElite,uAl); return; }
  vec3 c = mix(lit(vC.rgb,normalize(vN),vW), vC.rgb, vC.a);
  if(vF.y>0.) c = mix(c,vec3(1.,.55,.2),.6);
  gl_FragColor = vec4(hit(c,vF.x),uAl);
}`

// ---- Modelli cupi: ogni vertice legge la sua posizione dal fotogramma giusto (0 fermo, 1-8 passo, 9-16 colpo)
const VAT = /* glsl */`
precision highp sampler2D;
attribute vec4 iP,iA; attribute vec2 iB; attribute float aM; uniform sampler2D uVat; uniform vec3 uLo,uDi; uniform int uVn; uniform float uScale,uT;
vec4 V(int f){ int i=f*uVn+gl_VertexID; return texelFetch(uVat,ivec2(i%1024,i/1024),0); }
vec3 X(vec4 t){ return uLo+t.xyz*uDi; }
vec3 pose(out float nw){
  vec4 a=V(0); vec3 p=X(a); nw=a.w; float mv=min(1.,iA.y*1.25);
  if(mv>.02){ float k=fract(iA.x/6.28318)*8.; int i=int(k)%8; vec4 b=V(1+i), c=V(1+(i+1)%8); p=mix(p,mix(X(b),X(c),fract(k)),mv); if(mv>.5) nw=b.w; }
  if(iA.z>0.){ float k=min(iA.z,.999)*8.; int i=int(k); vec4 b=V(9+i), c=V(i<7?10+i:0); p=mix(p,mix(X(b),X(c),fract(k)),min(1.,iA.z*9.)); nw=b.w; }
  return p*uScale;
}
mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }`
export const vatVS = VAT + /* glsl */`
uniform vec3 uMat[22]; varying vec3 vW,vN,vL; varying vec4 vC; varying vec2 vF;
void main(){
  float nw; vec3 p=pose(nw); float q=floor(nw*255.+.5); vec2 o=vec2(mod(q,16.),floor(q/16.))/15.*2.-1.; vec3 n=vec3(o,1.-abs(o.x)-abs(o.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);
  n=normalize(n);
  mat3 Y=ry(iP.w); vL=X(V(0)); vN=Y*n; vW=Y*p*iB.x+iP.xyz; int m=int(aM+.5); vC=vec4(uMat[m], m>18?1.:m==6||m==7||m==12?.5:0.); vF=vec2(iA.w,iB.y);
  vec4 v=viewMatrix*vec4(vW,1.); if(iA.w>7.5){ float d=iA.w-8.; v.xy+=(d<.5?vec2(1.,0.):d<1.5?vec2(-1.,0.):d<2.5?vec2(0.,1.):vec2(0.,-1.))/uT; v.z-=.3; } gl_Position=projectionMatrix*v;
}`
export const vatFS = COMMON + /* glsl */`
uniform vec3 uElite; vec3 champ(vec3 c, float f){ if(f>4.5) return f>5.5 ? c*2.3+vec3(.20,.07,.02) : c*2.1+vec3(.10,.07,.05); return mix(c,uElite*(.14+1.6*dot(c,vec3(.33))),.7); }
uniform float uAl; varying vec3 vW,vN,vL; varying vec4 vC; varying vec2 vF;
void main(){
  if(vF.y>0. && fract(sin(dot(floor(vL*11.),vec3(12.9,78.2,37.7)))*43758.5) < vF.y*1.05) discard;
  if(vF.x>7.5){ gl_FragColor=vec4(uElite,uAl); return; }
  bool dk=uDark>.5; vec3 n=dk?normalize(vN):normalize(cross(dFdx(vW),dFdy(vW))); float g=dk?texture2D(uNoise,vL.xy*.42+vL.z*vec2(.31,.17)).g:.5; vec3 c;   // in Autumn facce piatte, come i modelli semplici
  if(vC.a>.9) c=vC.rgb*1.25; else {
    c=lit(vC.rgb*(.62+.76*g),n,vW);
    if(vC.a>.4&&uBake<.5&&dk){ vec3 V=vec3(.5174,.6816,.5174); float s=pow(max(dot(n,normalize(uSunD+V)),0.),14.); vec3 L=normalize(uLP[0].xyz-vW+vec3(0.,.6,0.)); c+=vC.rgb*(uSunC*uDay*s*.7+uLC[0]*pow(max(dot(n,normalize(L+V)),0.),10.)*.5); }
  }
  if(vF.y>0.) c=mix(c,vec3(.9,.42,.16),.55);
  c = vF.x>1.5 ? champ(c,vF.x) : vF.x>=0. ? mix(c,vec3(1.,.93,.78),vF.x*.85) : vF.x<-1. ? mix(c,vec3(.40,1.,.32)*(.20+2.6*dot(c,vec3(.33))),-vF.x-1.) : mix(c,vec3(.45,.82,.72)*(.10+1.5*dot(c,vec3(.33))),-vF.x);
  gl_FragColor=vec4(c,uAl);
}`
// L'ombra è il modello stesso schiacciato a terra: ridisegna il terreno più scuro, quindi non si somma mai a se stessa
export const vatShVS = VAT + /* glsl */`
uniform vec3 uFoc,uShD; varying vec3 vW;
void main(){ float nw; vec3 p=ry(iP.w)*pose(nw)*iB.x; vec2 d=iP.xz-uFoc.xz; float l=length(d);
  vec3 s = uShD.z>0.&&dot(uShD.xy,uShD.xy)>.01 ? vec3(uShD.xy,uShD.z) : l>.2 ? vec3(d/l,min(1.15,.30+l*.16)) : length(iP.xz)>.3 ? vec3(normalize(iP.xz),.5) : vec3(0.,1.,.3);
  p.y+=iP.y; vW=vec3(p.xz+iP.xz+s.xy*p.y*s.z,0.).xzy; gl_Position=projectionMatrix*viewMatrix*vec4(vW+vec3(0.,.035,0.),1.); }`

export const blobVS = /* glsl */`attribute vec3 iP; uniform float uDark; uniform vec3 uFoc,uShD; varying vec2 vU;
void main(){ vU=position.xy; vec2 o=vec2((position.x+.25)*iP.z,(position.y-.12)*iP.z*.9);
  if(uDark>.5){ vec2 d=iP.xy-uFoc.xz; float l=length(d); vec2 s=dot(uShD.xy,uShD.xy)>.01?normalize(uShD.xy):l>.2?d/l:vec2(.7,.7); o=s*(position.x*1.5+1.1)*iP.z+vec2(-s.y,s.x)*position.y*iP.z*.75; }
  gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+o.x,.03,iP.y+o.y,1.); }`
export const blobFS = /* glsl */`varying vec2 vU; void main(){ if(dot(vU,vU)>1.) discard; gl_FragColor=vec4(.46,.48,.62,1.); }`

export const slashVS = /* glsl */`varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
export const slashFS = COMMON + /* glsl */`uniform float uP; varying vec2 vU;
void main(){ float t=vU.x, k=(uP-t)*2.4; if(k<0.||k>1.) discard; if(bayer()+.5 < k + (1.-vU.y)*.75) discard; gl_FragColor=vec4(vU.y>.8?vec3(1.,.96,.82):vec3(1.,.68,.32),.3); }`
export const ringFS = COMMON + /* glsl */`uniform float uP; uniform vec3 uCol; varying vec2 vU;
void main(){ float r=length(vU-.5)*2.; float n=texture2D(uNoise,vU*1.7+uTime*.2).g; float e=(uP-r)*3.2+(n-.5)*.9; if(r>1.||e<0.||bayer()+.5<e*.8+uP*.35) discard;
gl_FragColor=vec4(e<.3?mix(uCol,vec3(1.,.98,.85),.75):e<.7?uCol:uCol*vec3(.7,.42,.6),.3); }`

// Segni a terra. iP: x, z, misura, avanzamento (oltre 2 = effetto che resta). iQ: verso, forma (0 cerchio, 1 anello, 2 striscia, 3 cono), a, tinta
export const warnVS = /* glsl */`attribute vec4 iP,iQ; varying vec2 vU; varying vec4 vQ; varying float vP;
void main(){ vec2 l=position.xz*(iP.z+.02); if(iQ.y>1.5&&iQ.y<2.5) l=vec2(position.x*(iQ.z+.02),(position.z*.5+.5)*iP.z); vU=l; vP=iP.w; vQ=vec4(iP.z,iQ.yzw); float c=cos(iQ.x),s=sin(iQ.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+l.x*c+l.y*s,.07,iP.y-l.x*s+l.y*c,1.); }`
export const warnFS = COMMON + /* glsl */`varying vec2 vU; varying vec4 vQ; varying float vP;
void main(){ float r=vQ.x,a=vQ.z,l=length(vU),b=bayer()+.5,d,k,q=l;
  if(vQ.y<.5){ d=r-l; k=l/r; } else if(vQ.y<1.5){ d=min(r-l,l-a); k=(l-a)/(r-a); } else if(vQ.y<2.5){ d=min(a-abs(vU.x),min(vU.y,r-vU.y)+.02); k=vU.y/r; q=vU.y; } else { d=min(r-l,(a-abs(atan(vU.x,vU.y)))*l); k=l/r; }
  if(d<0.) discard; bool e=d<max(.10,min(r,2.5)*.05); int h=int(vQ.w+.5);
  if(vP>1.5){                                                          // effetto che resta: bordo tratteggiato e trama che si muove
    vec3 c=h==0?vec3(1.,.44,.12):h==1?vec3(.56,.86,.24):h==2?vec3(.60,.88,1.):h==3?vec3(.60,.50,.80):vec3(.96,.80,.42); float w=fract(h==0?l*2.2+atan(vU.x,vU.y)*.6-uTime*1.6:h==2?l*1.5+uTime*1.3:l*1.8-uTime*.5);
    if(vP<2.9999&&b>(vP-2.)*1.4+.1) discard; if(e?b>.8:b>(w<.35?.62:.20)) discard; gl_FragColor=vec4(e?c:w<.35?c*.85:c*.45,.3); return; }
  if(h==1){ if(!e&&b>(k>vP?.05:.22)) discard; gl_FragColor=vec4(e?vec3(.95,.86,.62):vec3(.62,.55,.42),.3); return; }   // non fa male: solo un avviso, chiaro e quasi vuoto
  if(!e&&(k>vP?b>.16:b>.62)) discard; gl_FragColor=vec4(e?mix(vec3(1.,.42,.12),vec3(1.,.93,.6),step(.75,vP)):k>vP?vec3(.62,.12,.06):vec3(1.,.36,.10),.3); }`
export const partVS = /* glsl */`attribute vec4 aC; uniform float uPs; varying vec3 vC; void main(){ vC=aC.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); if(aC.a<.5) gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=max(1.,aC.a*uPs); }`
export const partFS = /* glsl */`varying vec3 vC; void main(){ gl_FragColor=vec4(vC,.3); }`
export const moteVS = /* glsl */`uniform float uTime,uPart,uPs; uniform vec3 uCam; varying float vA;
void main(){ vec3 p=position; float o=fract(position.x*7.31+position.z*3.17); p.x+=sin(uTime*.4+p.z)*1.2+uTime*.35; p.y=mod(p.y+uTime*.22,5.); p.xz+=36.*floor((uCam.xz-p.xz)/36.+.5); vA=step(.1,sin(uTime*1.7+position.x*9.))*step(o,uPart*.5+.001*uPart); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=max(1.,uPs); }`
export const moteFS = /* glsl */`uniform vec3 uMote; varying float vA; void main(){ if(vA<.5) discard; gl_FragColor=vec4(uMote,0.); }`

// ---- Bottino a terra: l'oggetto vero col contorno della sua rarità, più una colonna di luce alta quanto è raro
export const lootVS = /* glsl */`attribute vec4 iP; attribute vec3 iC; attribute float aB,iI; uniform float uTime,uT,uN; varying vec3 vC,vU;
void main(){ vC=iC; vec4 v;
  if(aB<.5){ v=viewMatrix*vec4(iP.x,0.,iP.y,1.); v.y+=uN*.5/uT+.10+.07*sin(uTime*3.+iP.x*5.); v.xy=floor(v.xy*uT+.5)/uT+position.xy*uN/uT; v.z+=3.5; vU=vec3((position.xy+.5)*uN,iI); }
  else { vec3 p=position; p.y*=iP.w; vC=mix(iC,vec3(1.),.25+.2*sin(uTime*5.-p.y*5.)); v=viewMatrix*vec4(p+vec3(iP.x,0.,iP.y),1.); vU=vec3(-1.); }
  gl_Position=projectionMatrix*v; }`
export const lootFS = /* glsl */`uniform sampler2D uIcons; uniform float uN; varying vec3 vC,vU;
void main(){ if(vU.z<-.5){ gl_FragColor=vec4(vC,.8); return; } int n=int(uN),i=int(vU.z+.5); vec4 t=texelFetch(uIcons,ivec2(int(vU.x)+(i%8)*n,n-1-int(vU.y)+(i/8)*n),0); if(t.a<.2) discard; gl_FragColor=vec4(t.a<.8?vC:t.rgb,.8); }`

// ---- Passata finale. uMode 0: pixel a retino. 1: incisione, inchiostro su carta. 2: arazzo, ogni texel è un punto a maglia.
// uS = pixel veri per texel: la scena resta piccola, solo il tratteggio e il filo sono più fini.
// Alpha dice cos'è il texel: 0 terreno, .3 effetti, .7 alberi, .8 bottino, 1 .95 l'eroe, 1 nemici e pietre.
export const postVS = /* glsl */`void main(){ gl_Position=vec4(position.xy,0.,1.); }`
export const postFS = /* glsl */`
uniform sampler2D tC,tD; uniform vec2 uPan; uniform float uHurt,uRange,uS,uHat,uEdge,uFlat,uBri,uCon; uniform int uMode; uniform vec2 uRes; precision highp sampler3D; uniform sampler3D uLut; uniform float uDark,uDth,uGrain,uInv; uniform vec3 uPaper,uInk,uRed,uBlu,uRim;
vec3 pal(vec3 c){ return texelFetch(uLut,ivec3(clamp(c,0.,1.)*31.+.5),0).rgb; }
float D(ivec2 p){ return texelFetch(tD,clamp(p,ivec2(0),ivec2(uRes)-1),0).r*uRange; }
void main(){
  vec2 f=gl_FragCoord.xy/uS, s=fract(f); ivec2 p=ivec2(f); float th1=1.;
  if(uMode==2){ float y=f.y-abs(s.x-.5)*1.1; p.y=int(floor(y)); float a=fract(y), b=fract(s.x*2.); th1=.58+.5*sin(3.14159*a)*(.55+.45*sin(3.14159*b)); }
  p=clamp(p,ivec2(0),ivec2(uRes)-1);
  vec4 c=texelFetch(tC,p,0); vec3 col=c.rgb; bool ink=false;
  bool me=c.a>.92&&c.a<.98; if(uDark>.5){ if(me) col=col*1.4+.025; else if(c.a>.98) col*=.86; }   // l'eroe stacca sempre dal mucchio
  if(c.a>.5){
    float d=D(p), th=c.a>.9?.38:1.1;
    float up=D(p+ivec2(0,1))-d, dn=D(p-ivec2(0,1))-d, rg=D(p+ivec2(1,0))-d, lf=D(p-ivec2(1,0))-d, o=max(dn,max(rg,lf));
    float k1=min(uEdge,1.), t=.6*uEdge;                          // uEdge: 0 niente contorni, 1 di partenza, 2 marcati
    if(uMode==1) ink = (up>th&&s.y>1.-t)||(dn>th&&s.y<t)||(rg>th&&s.x>1.-t)||(lf>th&&s.x<t);
    else if(uFlat>.5&&max(o,up)>th) col=mix(col,uDark>.5&&me?uRim:vec3(.03,.02,.035),k1);
    else if(o>th) col=uDark>.5&&me?mix(col,uRim,k1):col*pow(uDark>.5?.10:.42,uEdge); else if(up>th) col=mix(col,uDark>.5?col*1.45+.02:col*1.28+.03,k1);
  }
  vec2 wp=vec2(p)+uPan; ivec2 q=ivec2(mod(wp,4.));
  const float b[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  float by=(b[q.x+q.y*4]+.5)/16., bh=(by-.5)*uHat+.5;
  vec2 v=f/uRes-.5; float vg=dot(v,v), hurt=uHurt*smoothstep(.12,.5,vg+by*.12);
  if(uMode==0&&uDark>.5){
    float r=fract(sin(dot(mod(wp,240.),vec2(12.9,78.2)))*43758.5); col*=1.-vg*1.05; col=mix(col,vec3(.42,.03,.03),hurt); if(uFlat>.5){ float y=dot(col,vec3(.3,.55,.15)), z=floor(sqrt(max(y,0.))*7.+.35)/7.; col=mix(vec3(y),col,.86)*min(3.,z*z*1.3/max(y,.004)); }   // sprite: pochi toni netti
    col=pal(col+(mix(by,r,uGrain)-.5)*uDth*uHat*2.);
  } else if(uMode==0){
    col*=1.-vg*.75; col=mix(col,vec3(.55,.06,.08),hurt); if(uFlat>.5) col=floor(mix(vec3(dot(col,vec3(.33))),col,1.2)*9.+bh)/9.; else col=floor(col*15.+bh)/15.;
  } else if(uMode==1){
    vec3 PAPER=uPaper, INK=uInk, RED=uRed, BLU=uBlu;
    float l=dot(col,vec3(.32,.53,.15)); if(uDark>.5) l=pow(l,uInv>.5?.85:.52)*(uInv>.5?1.05:1.18); bool hero=c.a>.92&&c.a<.98, gr=c.a<.2, tree=c.a>.6&&c.a<.75, wet=gr&&col.b>col.r*1.3&&uDark<.5;
    if(uDark<.5) l = gr ? l*1.55+.30 : tree ? l*1.75+.02 : hero ? l*.8+.12 : min(l*.95,.62)-.02; l-=vg*.35;
    vec2 P=f+uPan; float dk=uInv>.5?clamp(l*1.75-.06,0.,1.):1.-l;
    float h=wet?P.y/3.+.3*sin(P.x*.157):(P.x+P.y)/3.;
    if(abs(fract(h)-.5)*2. < (dk-.30)*1.25*uHat) ink=true;
    if(!wet && abs(fract((P.x-P.y)/3.)-.5)*2. < (dk-.62)*2.*uHat) ink=true;
    vec3 base=PAPER;
    if(c.a>.2&&c.a<.5){ base = col.r>=col.b*.95 ? RED : BLU; ink=false; if(min(col.r,min(col.g,col.b))>.6) base=vec3(1.,.97,.88); }
    else if(c.a>.75&&c.a<.85){ base=col; ink=ink&&dk>.9; }
    else if(hero) base = l>.86&&uInv<.5 ? PAPER : RED;
    if(hurt>by*.8) base=mix(base,RED,.6);
    col=ink?INK:base;
  } else {                                                      // lana: niente neri pieni, tinte più cariche
    if(uDark>.5){ col*=1.-vg*.9; col=mix(col,vec3(.42,.03,.03),hurt); float y=dot(col,vec3(.3,.55,.15)); col=pal(max(vec3(0.),mix(vec3(y),col,1.18))*pow(max(y,.01),-.34)*.95+.03)*1.12; } else { float g=dot(col,vec3(.33)); col=max(vec3(0.),mix(vec3(g),col,1.3)); col=pow(col,vec3(.78))*1.12*(1.-vg*.5);
    col=mix(col,vec3(.66,.08,.10),hurt); col=floor(col*7.+.5)/7.; }
    float n=fract(sin(dot(mod(wp,240.),vec2(12.9,78.2)))*43758.5); col=(col+.035)*mix(vec3(1.),vec3((.86+.28*n)*th1),uHat);
  }
  if(c.a>.75&&c.a<.85&&!ink) col=mix(c.rgb*(1.-vg*.7),vec3(.5,.05,.06),hurt);    // bottino: colori propri in ogni aspetto e stile
  gl_FragColor=vec4(clamp((col*uBri-.32)*uCon+.32,0.,1.),1.);
}`

// ---- Sprite ricavati dal 3D: un rettangolo per personaggio, agganciato ai texel, con la profondità di una sagoma in piedi
export const spriteVS = /* glsl */`
attribute vec4 iS; attribute vec3 iT; uniform float uT,uTs; uniform vec2 uCell; uniform float uFoot; varying vec2 vL; varying vec3 vW,vV; varying vec3 vT; varying vec2 vC;
void main(){
  vec2 l = (position.xy+.5)*uCell; vL = l; vC = iS.zw; vT = iT; vW = vec3(iS.x,.8,iS.y);
  vec4 v = viewMatrix*vec4(iS.x,iT.z,iS.y,1.); v.xy = floor(v.xy*uT+.5)/uT;
  vec2 o = (l - vec2(uCell.x*.5,uFoot))/uTs; v.xy += o; v.z += o.y*.9316 + .8; vV = v.xyz;
  gl_Position = projectionMatrix*v;
}`
export const spriteFS = COMMON + /* glsl */`
vec3 champ(vec3 c, float f){ if(f>4.5) return f>5.5 ? c*2.3+vec3(.20,.07,.02) : c*2.1+vec3(.10,.07,.05); vec3 h=f<2.5?vec3(1.,.84,.22):f<3.5?vec3(.42,.66,1.):vec3(1.,.30,.12); return mix(c,h*(.14+1.5*dot(c,vec3(.33))),.62); }
vec3 hit(vec3 c, float f){ return f>1.5 ? champ(c,f) : f>=0. ? mix(c,vec3(1.,.95,.82),f) : f<-1. ? mix(c,vec3(.42,1.,.30)*(.16+1.35*dot(c,vec3(.3,.55,.15))),-f-1.) : mix(c,vec3(.45,.95,1.)*(.28+dot(c,vec3(.3))),-f); }
uniform sampler2D uAtlas; uniform vec2 uCell; uniform vec3 uHV; uniform float uTree; varying vec2 vL; varying vec3 vW,vV; varying vec3 vT; varying vec2 vC;
void main(){
  vec4 t = texelFetch(uAtlas, ivec2(vC*uCell + floor(vL)), 0); if(t.a<.1) discard;
  if(uTree>.5){ float q = length((vV.xy-uHV.xy-vec2(0.,.4))*vec2(1.,.85)); if(vV.z>uHV.z+.7 && q<2.5 && bayer()+.5 > (q-1.1)/1.4) discard; }
  if(vT.y>0. && fract(sin(dot(floor(vL/2.),vec2(12.9,78.2)))*43758.5) < vT.y*1.05) discard;
  vec3 c = lit(t.rgb, normalize(uDark>.5?uSunD*.7+vec3(.1,.6,.1):vec3(-.45,.8,.45)), vW); if(vT.y>0.) c = mix(c,vec3(1.,.55,.2),.6);
  gl_FragColor = vec4(hit(c,vT.x), 1.-.3*uTree);
}`

// ============================================================
// Shaders
// ============================================================
const SUN = V.norm([0.55, 0.5, -0.62]);           // direction toward the low sunset sun
const SUN_COL = [15.0, 7.6, 3.3];
const COMMON = `
uniform vec3 uSun,uSunCol;
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(vec3(2.1,.82,.32),vec3(.62,.36,.42),smoothstep(0.,.28,h));c=mix(c,vec3(.16,.2,.42),smoothstep(.2,.8,h));
 float s=max(dot(d,uSun),0.);return c+vec3(3.,1.3,.45)*pow(s,14.)*.7+vec3(40.,24.,12.)*smoothstep(.9992,.9996,s);}
`;
const SHADOW = `
uniform sampler2DShadow uShadow;uniform mat4 uSunM;
float sunTap(vec3 w){vec3 p=(uSunM*vec4(w,1.)).xyz*.5+.5;return texture(uShadow,vec3(p.xy,p.z-.0006));}
`;
const VS_FULL = `out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const VS_MESH = `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aE;layout(location=3) in vec4 aC;layout(location=4) in mat4 aM;layout(location=8) in vec4 aT;
uniform mat4 uVP;out vec3 vW,vN,vL,vLN;out vec4 vE;flat out vec4 vC;flat out vec4 vT;
void main(){vec4 w=aM*vec4(aP,1.);vW=w.xyz;vN=mat3(aM)*aN;vL=aP;vLN=aN;vE=aE;bool tn=aC.a<.5||aC.a>14.5||aC.r+aC.g+aC.b>760.;vC=vec4(aC.rgb/255.*(tn?aT.rgb:vec3(1.)),aC.a);vT=aT;gl_Position=uVP*w;}`;
const FS_MAIN = COMMON + SHADOW + `
in vec3 vW,vN,vL,vLN;in vec4 vE;flat in vec4 vC;flat in vec4 vT;out vec4 o;
uniform vec3 uEye;uniform sampler2D uNoise;uniform samplerCube uCube;uniform float uWear,uTex,uRifle,uCap,uTime;uniform sampler2DShadow uShadow2;uniform mat4 uRifleM;uniform vec4 uLightP;uniform vec3 uLightC;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 bump(vec3 N,float h){vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}
float sunVis(vec3 N){vec3 w=vW+N*(vE.z+vE.w<.00001?.012:.045);float a=h21(gl_FragCoord.xy*.37)*6.283;vec2 r=vec2(cos(a),sin(a))*.045;vec3 X=normalize(cross(uSun,vec3(0,1,0))),Y=cross(X,uSun);
 float s=sunTap(w)*.28;s+=(sunTap(w+X*r.x+Y*r.y)+sunTap(w-X*r.x-Y*r.y)+sunTap(w-X*r.y+Y*r.x)+sunTap(w+X*r.y-Y*r.x))*.18;
 if(uRifle>.5){vec3 p=(uRifleM*vec4(vW+N*.003,1.)).xyz*.5+.5;float q=0.;vec2 t=vec2(1.1/1024.);q+=texture(uShadow2,vec3(p.xy+t*vec2(-1,-1),p.z-.0008));q+=texture(uShadow2,vec3(p.xy+t*vec2(1,-1),p.z-.0008));q+=texture(uShadow2,vec3(p.xy+t*vec2(-1,1),p.z-.0008));q+=texture(uShadow2,vec3(p.xy+t*vec2(1,1),p.z-.0008));s*=q*.25;}
 return s;}
vec3 ggx(vec3 N,vec3 Vv,vec3 L,vec3 F0,vec3 diff,float r){vec3 H=normalize(Vv+L);float nl=max(dot(N,L),0.),nv=max(dot(N,Vv),.02),nh=max(dot(N,H),0.),vh=max(dot(Vv,H),0.);float a=max(r*r,.0025),a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(3.1416*d*d),k=a*.5+.0001;float G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=F0+(1.-F0)*pow(1.-vh,5.);return (diff/3.1416*(1.-F)+min(D*G,60.)*F)*nl;}
float brickH(vec2 u,out float id,out float mort){vec2 s=vec2(.235,.082);float row=floor(u.y/s.y);u.x+=mod(row,2.)*s.x*.5;vec2 c=floor(u/s),f=(u/s-c)*s;id=h21(c+3.7);vec2 e=min(f,s-f);float d=min(e.x,e.y);mort=1.-smoothstep(.004,.010,d);return -.006*mort+(id-.5)*.004*(1.-mort);}
void main(){
 vec3 aN=abs(vLN);vec2 u=aN.x>aN.y&&aN.x>aN.z?vL.zy:aN.y>aN.z?vL.xz:vL.xy;u*=uTex;
 vec3 N=normalize(vN),Vv=normalize(uEye-vW);float dist=length(uEye-vW);if(!gl_FrontFacing)N=-N;
 float ed=max(min(vE.z-abs(vE.x),vE.w-abs(vE.y)),0.)*uTex;vec2 sd=vT.ww*7.31;
 vec4 n1=texture(uNoise,u*.31+sd),n2=texture(uNoise,u*1.9+sd.yx);
 int m=int(vC.a+.5);float fade0=clamp(1.5-length(fwidth(u))*340.,0.,1.);vec3 base=pow(vC.rgb,vec3(2.2)),alb=base,em=vec3(0.);float ro=.7,me=0.,h=0.,ao=1.;
 vec3 steel=vec3(.60,.58,.55),rust=mix(vec3(.30,.10,.035),vec3(.13,.05,.03),n2.r);
 if(m==0||m==13){ // chipped paint over steel and rust
  float wear=n1.r*.62+n2.g*.38+exp(-ed*(30.+uWear*900.))*(.27+uWear*.6)-uWear;float chip=smoothstep(.60,.625,wear),deep=smoothstep(.655,.70,wear+n1.g*.06-.03);if(m==13){chip=smoothstep(.55,.58,wear);deep=smoothstep(.57,.63,wear);}
  float scr=n2.b*smoothstep(.35,.7,n1.g);chip=max(chip,scr*.75);float rs=deep*smoothstep(.36,.6,n2.r+n1.g*.25);
  vec3 bare=mix(steel,rust,rs);alb=mix(base*(.72+.45*n1.g),bare,chip);me=chip*(1.-rs);ro=mix(.46+.2*n2.r,mix(.24+.16*n2.g,.92,rs),chip);h=(-.0012*chip+rs*n2.g*.0014)*(1.-uWear*5.);float drip=smoothstep(.62,.8,texture(uNoise,u*vec2(1.1,.12)+sd).r)*.5;alb=mix(alb,rust,drip*(1.-chip)*.55);h/=uTex;
 }else if(m==1){float rs=smoothstep(.62,.75,n1.r+.06*n2.r-exp(-ed*30.)*.12);alb=mix(steel*base,rust,rs*.85);me=1.-rs;ro=mix(.2+.22*n2.g+.25*n2.b,.9,rs);h=-n2.b*.0004/uTex;}
 else if(m==2){alb=base*(.8+.4*n2.r)+.02*smoothstep(.6,.9,n1.r);ro=.62+.2*n2.g;h=n2.g*.0005/uTex;}
 else if(m==3){float id,mo;h=brickH(u,id,mo);vec3 b=mix(vec3(.31,.105,.065),vec3(.42,.19,.11),id);b=mix(b,vec3(.13,.07,.06),step(.86,id));alb=mix(b*(.6+.7*n2.r),vec3(.36,.33,.30)*(.6+.6*n2.g),mo);alb*=.62+.6*n1.r;h+=n2.g*.003;ro=.88;alb=mix(alb,vec3(.05,.045,.04),smoothstep(.55,.8,n1.g)*.55);alb=mix(alb,vec3(.42,.37,.33),exp(-ed*60.)*n2.r*.6);}
 else if(m==4){alb=base*(.55+.7*n1.r)*(.8+.4*n2.g);float cr=smoothstep(.035,.0,abs(n1.g-.5))*smoothstep(.5,.6,n1.r);alb*=1.-cr*.6;h=n2.r*.004-cr*.006;ro=.85;alb=mix(alb,base*1.25,exp(-ed*30.)*.5*n2.r);}
 else if(m==5||m==14){ // floor and wall tiles
  vec2 s=m==5?vec2(.4):vec2(.2,.1);vec2 q=u/s;if(m==14)q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),f=fract(q);float id=h21(c+1.3),e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y),gr=1.-smoothstep(.003,.007,e);
  vec3 a=m==5?mix(vec3(.40,.36,.30),vec3(.13,.12,.13),mod(c.x+c.y,2.)):mix(vec3(.45,.43,.36),vec3(.06,.17,.14),step(1.32,vL.y)*step(vL.y,1.52)+step(vL.y,.25));
  a*=.75+.5*id;float dirt=smoothstep(.38,.72,n1.r*.7+n2.r*.3);float miss=step(.945,id+(n1.g-.5)*.12);a=mix(a,vec3(.30,.28,.26)*(.6+.6*n2.r),miss);alb=mix(a,vec3(.10,.08,.06),dirt*.72);alb=mix(alb,vec3(.07,.06,.05),gr*.85);
  float crk=smoothstep(.02,.0,abs(n2.g-.5))*step(.7,id);alb*=1.-crk*.5;ro=mix(.2+.25*n2.g,.8,max(dirt,max(gr,miss)));h=-.003*gr-.004*miss*(1.-gr)+(id-.5)*.002*(1.-gr);
  if(m==5){float pd=texture(uNoise,vW.xz*.043+.17).r*.75+texture(uNoise,vW.xz*.16).r*.25;float w=smoothstep(.555,.60,pd),damp=smoothstep(.49,.57,pd);alb*=mix(1.,.55,damp);ro=mix(ro,.3,damp*.6);ro=mix(ro,.035,w);h*=1.-w;alb=mix(alb,alb*.55,w);}
 }else if(m==6){ // broken plaster over brick
  float id,mo,pk=n1.r*.75+n2.r*.25;float pl=smoothstep(.50,.515,pk+.05*sin(vW.y*1.3));float bh=brickH(u,id,mo);vec3 b=mix(vec3(.30,.11,.07),vec3(.40,.19,.12),id)*(.6+.7*n2.r);b=mix(b,vec3(.32,.30,.27),mo);
  vec3 p=base*(.7+.45*n1.g);p=mix(p,p*vec3(.55,.5,.42),smoothstep(.55,.8,texture(uNoise,u*vec2(.5,.07)).g));float rim=smoothstep(.49,.505,pk)*(1.-smoothstep(.515,.54,pk));alb=mix(b,p,1.-pl);alb=mix(alb,vec3(.55,.5,.44),rim*.5);h=mix(bh-.012,n2.g*.002,1.-pl);ro=.9;}
 else if(m==7){ // dirty roof glass lit from behind
  float d=.22+.75*smoothstep(.25,.7,n1.r*.6+n2.r*.4);vec3 sk=skyCol(-Vv);em=min(sk,vec3(4.))*mix(vec3(.30,.26,.18),vec3(.035,.03,.022),d)*(vW.y>5.?1.:.15);alb=vec3(.05,.05,.04);ro=.12+.6*d;}
 else if(m==8){em=vC.rgb*vC.rgb*(vT.w>1.5?1.:5.);alb=vec3(.02);ro=.3;}
 else if(m==9){float g=texture(uNoise,u*vec2(.35,5.)+sd).r;alb=base*(.45+.9*g);float wr=exp(-ed*45.)*.6+smoothstep(.6,.7,n1.r)*.5;alb=mix(alb,vec3(.33,.27,.20)*(.6+.6*g),clamp(wr,0.,1.));ro=.6+.25*wr;h=g*.0025;}
 else if(m==10){vec2 w=sin(u*340.)*fade0;alb=base*(.72+.18*w.x*w.y+.35*n2.r);ro=.93;h=(w.x*w.y)*.00025/uTex+n1.r*.002/uTex;}
 else if(m==11){vec2 q=vE.xy;float r=length(q)/vE.z,a=atan(q.x,q.y);alb=vec3(.72,.66,.52)*(.7+.4*n1.r);float hr=abs(fract(a/6.2832*12.+.5)-.5)/12.*6.2832*r,mi=abs(fract(a/6.2832*60.+.5)-.5)/60.*6.2832*r;float k=step(hr,.035)*step(.68,r)*step(r,.9)+step(mi,.012)*step(.84,r)*step(r,.9);
  vec2 p1=vec2(sin(5.3),cos(5.3)),p2=vec2(sin(2.1),cos(2.1)),z=q/vE.z;float a1=dot(z,p1),a2=dot(z,p2);k+=step(abs(dot(z,vec2(p1.y,-p1.x))),.035)*step(-.1,a1)*step(a1,.5)+step(abs(dot(z,vec2(p2.y,-p2.x))),.022)*step(-.12,a2)*step(a2,.75)+step(r,.06);alb=mix(alb,vec3(.02),min(k,1.));em=alb*vec3(.5,.4,.25)*.5;ro=.15;}
 else if(m==12){float c=n2.r*.6+n2.g*.4;alb=vec3(.17,.15,.13)*(.3+1.3*c);h=c*.05;ro=.95;}
 else if(m==15){alb=mix(vec3(.95,.52,.30),vec3(.8,.62,.35),base.r)*(.7+.3*n2.r);me=1.;ro=.16+.2*n2.b+.1*n2.r;}
 float fade=exp(-dist*(uRifle>.5?0.:.07));N=bump(N,h*fade);ro=clamp(ro+(1.-fade)*.08,.03,1.);
 vec3 F0=mix(vec3(.04),alb,me),df=alb*(1.-me);float vis=sunVis(normalize(vN)*(gl_FrontFacing?1.:-1.));
 vec3 c=ggx(N,Vv,uSun,F0,df,ro)*uSunCol*vis;
 float up=N.y*.5+.5;vec3 amb=mix(vec3(.17,.135,.14),vec3(.20,.29,.52),up);amb*=mix(.55,1.,smoothstep(-1.2,3.,vW.y));
 vec3 R=reflect(-Vv,N);vec3 bmn=(vec3(-12.2,-1.1,-36.)-vW)/R,bmx=(vec3(12.2,11.,36.)-vW)/R,bm=max(bmn,bmx);float bt=min(min(bm.x,bm.y),bm.z);vec3 RR=vW+R*bt-vec3(-2.,2.4,2.);
 vec3 env=uCap>.5?amb*1.5:textureLod(uCube,RR,ro*6.5).rgb;float nv=max(dot(N,Vv),0.);vec4 rr=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(rr.x*rr.x,exp2(-9.28*nv))*rr.x+rr.y;vec2 ab=vec2(-1.04,1.04)*a4+rr.zw;
 c+=df*amb+env*(F0*ab.x+ab.y)*mix(1.,.6,ro);
 vec3 lv=uLightP.xyz-vW;float ld=dot(lv,lv);if(uLightP.w>0.)c+=ggx(N,Vv,lv/sqrt(ld),F0,df,ro)*uLightC*uLightP.w/(ld+.15);
 if(vT.w<0.)c+=vec3(1.4,.9,.6)*-vT.w;
 o=vec4(min(c+em,vec3(60.)),1.);}`;
const VS_DEPTH = `layout(location=0) in vec3 aP;layout(location=4) in mat4 aM;uniform mat4 uVP;void main(){gl_Position=uVP*(aM*vec4(aP,1.));}`;
const FS_DEPTH = `void main(){}`;
const FS_SKY = COMMON + `in vec2 uv;out vec4 o;uniform mat4 uIVP;uniform vec3 uEye;void main(){vec4 p=uIVP*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-uEye);vec3 c=skyCol(d);float cl=sin(d.x*9.+d.y*26.)*sin(d.z*7.-d.y*41.);c+=vec3(.5,.16,.08)*smoothstep(.3,1.,cl)*smoothstep(.6,.05,d.y);o=vec4(c,1.);}`;
// half resolution: 18-step dust march through the shadow map, plus contact shading in alpha
const FS_VOL = COMMON + SHADOW + `in vec2 uv;out vec4 o;uniform sampler2D uDepth;uniform sampler3D uN3;uniform mat4 uIVP;uniform vec3 uEye;uniform float uTime,uSteps,uAO,uDust;uniform vec2 uRes;
vec3 wp(vec2 t,float d){vec4 p=uIVP*vec4(vec3(t,d)*2.-1.,1.);return p.xyz/p.w;}
void main(){float d=texture(uDepth,uv).r;if(d<.1){o=vec4(0,0,0,1);return;}vec3 P=wp(uv,d),D=P-uEye;float L=length(D);D/=L;
 ivec2 ip=ivec2(gl_FragCoord.xy)&3;float b=float(((ip.x^ip.y)&1)*8+(ip.y&1)*4+((ip.x^ip.y)>>1&1)*2+((ip.y>>1)&1))/16.+.03;
 float ml=min(L,46.),ds=ml/uSteps,mu=dot(D,uSun);float ph=.35+.55*(1.-.36)/pow(1.36-1.2*mu,1.5);float s=0.,den=0.;
 for(float i=0.;i<uSteps;i++){vec3 q=uEye+D*ds*(i+b);float n=texture(uN3,q*vec3(.11,.16,.11)+vec3(uTime*.012,-uTime*.006,uTime*.009)).r;float dn=(.35+1.5*n*n)*smoothstep(12.,2.,q.y)*uDust;s+=dn*sunTap(q);den+=dn;}
 vec3 c=uSunCol*s*ds*.0034*ph+vec3(.16,.23,.42)*den*ds*.0034;
 float ao=1.;if(uAO>.5&&L<30.){vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(dot(n,D)>0.)n=-n;float a=0.,r=.55/L;for(float i=0.;i<7.;i++){float an=(i+b)*2.4,rr=sqrt((i+.5)/7.)*r;vec2 t=uv+vec2(cos(an)*uRes.y/uRes.x,sin(an))*rr;vec3 v=wp(t,texture(uDepth,t).r)-P;float vv=dot(v,v);a+=max(dot(v,n)-.012*L,0.)/(vv+.04)*step(vv,1.2);}ao=clamp(1.-a*.16,.25,1.);}
 o=vec4(c,ao);}`;
const FS_VBLUR = `in vec2 uv;out vec4 o;uniform sampler2D uT,uDepth;uniform vec2 uPx;uniform vec2 uNF;float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){float z=lz(texture(uDepth,uv).r);vec4 s=vec4(0.);float w=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 t=uv+(vec2(x,y)-1.5)*uPx;float k=1./(.02+abs(lz(texture(uDepth,t).r)-z)/z);s+=texture(uT,t)*k;w+=k;}o=s/w;}`;
const FS_COMBINE = `in vec2 uv;out vec4 o;uniform sampler2D uT,uV,uDepth;uniform float uCine,uFocus,uBlurAmt;uniform vec2 uRes,uNF;uniform mat4 uIVP,uPVP;
float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}vec3 g(vec2 t){vec4 v=texture(uV,t);return texture(uT,t).rgb*v.a+v.rgb;}
float coc(float z){return clamp(abs(1./uFocus-1./z)*uFocus*1.15-.12,0.,1.)*uBlurAmt;}
void main(){if(uCine<.5){o=vec4(g(uv),1.);return;}
 float d=texture(uDepth,uv).r,z=lz(d);vec4 w=uIVP*vec4(vec3(uv,d)*2.-1.,1.);vec4 p=uPVP*(w/w.w);vec2 vel=clamp((uv-(p.xy/p.w*.5+.5))*.6,-.035,.035);float c0=coc(z);if(z<uFocus*1.5)vel*=.15;
 float ph=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 s=g(uv);float k=1.;for(float i=0.;i<12.;i++){float a=(i+ph)*2.39996,r=sqrt((i+.5)/12.);vec2 t=uv+vec2(cos(a)*uRes.y/uRes.x,sin(a))*r*c0*.021+vel*((i+ph)/12.-.5);float zc=lz(texture(uDepth,t).r);float q=zc<z-.05*z?coc(zc)/max(uBlurAmt,.01)+.02:1.;s+=min(g(t),vec3(9.))*q;k+=q;}o=vec4(s/k,1.);}`;
const FS_BRIGHT = `in vec2 uv;out vec4 o;uniform sampler2D uT,uV;uniform float uMix;uniform vec2 uPx;void main(){vec3 c=vec3(0.);vec4 d=mix(vec4(0,0,0,1),texture(uV,uv),uMix);for(int i=0;i<4;i++){vec3 s=min(texture(uT,uv+uPx*vec2((i&1)*2-1,(i>>1)*2-1)).rgb*d.a+d.rgb,vec3(14.));c+=s*smoothstep(1.1,3.2,max(s.r,max(s.g,s.b)));}o=vec4(c*.25,1.);}`;
const FS_BLUR = `in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec3 c=texture(uT,uv).rgb*.19;for(int i=1;i<6;i++){float w=.405*exp(-float(i*i)/9.)*.62;vec2 f=uPx*(float(i)*1.6-.3);c+=(texture(uT,uv+f).rgb+texture(uT,uv-f).rgb)*w;}o=vec4(c,1.);}`;
const FS_TONE = `in vec2 uv;out vec4 o;uniform sampler2D uT,uB,uV;uniform float uFlash,uHurt,uTime,uExp,uMix;void main(){vec4 d=mix(vec4(0,0,0,1),texture(uV,uv),uMix);vec3 c=texture(uT,uv).rgb*d.a+d.rgb+texture(uB,uv).rgb*.22;c*=uExp;vec2 q=uv-.5;c*=1.-dot(q,q)*.75;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,smoothstep(0.,1.,c),.25);
 c=mix(c,vec3(.55,.02,.0),uHurt*smoothstep(.12,.55,dot(q,q)*1.6));c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.99,78.23)))*43758.5)-.5)*.022;c=mix(c,vec3(1.,.97,.9),uFlash);o=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
const FS_FXAA = `in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec4 m=texture(uT,uv);float a=texture(uT,uv+vec2(-1,-1)*uPx).a,b=texture(uT,uv+vec2(1,-1)*uPx).a,c=texture(uT,uv+vec2(-1,1)*uPx).a,d=texture(uT,uv+vec2(1,1)*uPx).a;float mn=min(m.a,min(min(a,b),min(c,d))),mx=max(m.a,max(max(a,b),max(c,d)));if(mx-mn<max(.03,mx*.1)){o=vec4(m.rgb,1.);return;}
 vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+k),-8.,8.)*uPx;vec3 A=.5*(texture(uT,uv+r*(-1./6.)).rgb+texture(uT,uv+r*(1./6.)).rgb),B=A*.5+.25*(texture(uT,uv-r*.5).rgb+texture(uT,uv+r*.5).rgb);float l=dot(B,vec3(.299,.587,.114));o=vec4(l<mn||l>mx?A:B,1.);}`;
// particles: smoke, sparks and glows as point sprites
const VS_PART = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in float aK;uniform mat4 uVP;uniform float uH;out vec4 vC;flat out float vK;void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=clamp(aP.w*uH/gl_Position.w,1.,700.);vC=aC;vK=aK;}`;
const FS_PART = `in vec4 vC;flat in float vK;out vec4 o;uniform sampler2D uNoise;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;if(vK>.5){float n=texture(uNoise,gl_PointCoord*.4+vK).r;float a=vC.a*(1.-r)*smoothstep(.15,.6,n*(1.35-r));o=vec4(vC.rgb*a,a);}else{float a=vC.a*pow(1.-r,2.);o=vec4(vC.rgb*a,0.);}}`;
// a few hundred specks: each one looks itself up in the shadow map, so it only lights up inside a beam
const VS_SPECK = SHADOW + `uniform mat4 uVP;uniform vec3 uEye;uniform float uTime,uH;out float vA;float h(float n){return fract(sin(n*127.1)*43758.55);}void main(){float i=float(gl_VertexID);vec3 s=vec3(h(i),h(i+.37),h(i+.71)),box=vec3(13.,7.,13.);vec3 p=s*box+vec3(sin(uTime*.21+i),uTime*-.035+sin(uTime*.3+i*2.)*.2,cos(uTime*.17+i*1.7))*.5;p=mod(p-uEye,box)-box*.5+uEye;gl_Position=uVP*vec4(p,1.);float v=sunTap(p);vA=v*(.45+.55*sin(uTime*(1.+h(i+.9)*2.)+i))*smoothstep(.3,1.2,gl_Position.w)*step(0.,p.y);gl_PointSize=clamp((.006+.006*h(i+.5))*uH/gl_Position.w,1.2,7.);}`;
const FS_SPECK = `in float vA;out vec4 o;uniform vec3 uSunCol;void main(){vec2 q=gl_PointCoord*2.-1.;float a=max(1.-dot(q,q),0.)*vA;o=vec4(uSunCol*a*.24,0.);}`;
const FS_CONE = `in vec3 vW,vN,vL,vLN;in vec4 vE;flat in vec4 vC;flat in vec4 vT;out vec4 o;uniform vec3 uEye;void main(){float f=1.-abs(dot(normalize(vN),normalize(uEye-vW)));float a=pow(f,3.)*vT.w*smoothstep(1.,.0,abs(vL.y)/1.1);o=vec4(vec3(.85,.9,1.)*a,0.);}`;

const P = { main: program(VS_MESH, FS_MAIN, 'main'), depth: program(VS_DEPTH, FS_DEPTH, 'depth'), sky: program(VS_FULL.replace('0.,1.)', '1.,1.)'), FS_SKY, 'sky'), vol: program(VS_FULL, FS_VOL, 'vol'), vblur: program(VS_FULL, FS_VBLUR, 'vblur'), comb: program(VS_FULL, FS_COMBINE, 'combine'), bright: program(VS_FULL, FS_BRIGHT, 'bright'), blur: program(VS_FULL, FS_BLUR, 'blur'), tone: program(VS_FULL, FS_TONE, 'tone'), fxaa: program(VS_FULL, FS_FXAA, 'fxaa'), part: program(VS_PART, FS_PART, 'part'), speck: program(VS_SPECK, FS_SPECK, 'speck'), cone: program(VS_MESH, FS_CONE, 'cone') };

// ---- noise textures ----
function fbm2(n, seed, base, octs) { const r = rng(seed), O = []; for (let k = 0, s = base; k < octs && s <= n; k++, s *= 2) O.push([s, Float32Array.from({ length: s * s }, r)]); const out = new Float32Array(n * n); let mn = 9, mx = -9;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, a = 0.5; for (const [s, g] of O) { const fx = x * s / n, fy = y * s / n, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const x1 = (ix + 1) % s, y1 = (iy + 1) % s, p = g[iy * s + ix], q = g[iy * s + x1], u = g[y1 * s + ix], w = g[y1 * s + x1]; v += a * (p + (q - p) * tx + (u + (w - u) * tx - p - (q - p) * tx) * ty); a *= 0.55; } out[y * n + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) / (mx - mn); return out; }
const noiseTex = (() => { const n = 512, a = fbm2(n, 11, 4, 7), b = fbm2(n, 29, 8, 6), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = rng(5); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
  for (let i = 0; i < 150; i++) { const x = r() * n, y = r() * n, t = r() * TAU, l = 15 + r() * 120, k = r() * 0.8 + 0.2; g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 0.5 + r() * 0.9; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(t) * l, y + oy + Math.sin(t) * l); g.stroke(); } }
  const s = g.getImageData(0, 0, n, n).data, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 2] = s[i * 4]; d[i * 4 + 3] = 255; }
  const t = tex2D(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, d, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; })();
const noise3D = (() => { const n = 32, r = rng(3), g = [4, 8, 16].map(s => [s, Float32Array.from({ length: s * s * s }, r)]), d = new Uint8Array(n * n * n), sm = t => t * t * (3 - 2 * t);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, a = 0.57; for (const [s, k] of g) { const fx = x * s / n, fy = y * s / n, fz = z * s / n, ix = fx | 0, iy = fy | 0, iz = fz | 0, tx = sm(fx - ix), ty = sm(fy - iy), tz = sm(fz - iz), at = (i, j, l) => k[((iz + l) % s) * s * s + ((iy + j) % s) * s + (ix + i) % s]; v += a * lerp(lerp(lerp(at(0, 0, 0), at(1, 0, 0), tx), lerp(at(0, 1, 0), at(1, 1, 0), tx), ty), lerp(lerp(at(0, 0, 1), at(1, 0, 1), tx), lerp(at(0, 1, 1), at(1, 1, 1), tx), ty), tz); a *= 0.5; } d[z * n * n + y * n + x] = clamp((v - 0.2) * 1.55, 0, 1) * 255; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; })();

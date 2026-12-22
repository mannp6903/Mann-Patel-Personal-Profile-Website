/** The street's shaders. Colours are linear light; passes store c / (1 + max(c)), so bright signs keep smooth edges when
 *  the multisampled picture is resolved, and the last pass undoes it. */
const COMMON = `
vec3 pack(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 unpack(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const FOG = `
uniform vec3 uCam,uFog;uniform float uFogD;
vec3 fog(vec3 c,vec3 w){float d=length(w-uCam)*uFogD;return mix(c,uFog,1.-exp(-d*d));}
`;

/* ── The street: light is baked per corner, one number per light group, and mixed here ── */
export const meshVS = `
layout(location=0) in vec3 aPos;layout(location=1) in vec2 aNor;layout(location=2) in vec4 aMat;
layout(location=3) in vec4 aL0;layout(location=4) in vec4 aL1;layout(location=5) in float aL2;
uniform mat4 uVP,uM;uniform vec4 uBox;uniform vec3 uPal[96];uniform vec3 uG[9];uniform float uPow[29];uniform vec3 uCube[6];
uniform float uProbe,uSelf;uniform vec3 uTint,uSunD,uSunC;
out vec3 vAlb,vIrr,vEmi,vW,vN;flat out int vKind;flat out vec2 vE;
void main(){
  vec3 p=uBox.xyz+aPos*uBox.w;
  vec3 n=vec3(aNor,1.-abs(aNor.x)-abs(aNor.y));
  if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
  n=normalize(mat3(uM)*n);
  vec4 w=uM*vec4(p,1.);
  vKind=int(aMat.y+.5);
  vec3 alb=uPal[int(aMat.x+.5)];
  if(vKind==3)alb*=uTint;
  vec4 a=aL0*aL0,b=aL1*aL1;float c=aL2*aL2;
  if(uProbe>.5){
    vec3 q=n*n;
    vIrr=(q.x*(n.x>0.?uCube[0]:uCube[1])+q.y*(n.y>0.?uCube[2]:uCube[3])+q.z*(n.z>0.?uCube[4]:uCube[5]))*mix(.35,1.,a.x);
    vIrr+=uSunC*max(dot(n,uSunD),0.)*mix(.4,1.,a.x);
  }else vIrr=a.x*uG[0]+a.y*uG[1]+a.z*uG[2]+a.w*uG[3]+b.x*uG[4]+b.y*uG[5]+b.z*uG[6]+b.w*uG[7]+c*uG[8];
  int eg=int(aMat.z+.5);
  vE=vec2(aMat.z,aMat.w/255.);
  vEmi=alb*(aMat.w/255.)*uPow[eg]*uSelf;
  vAlb=alb;vW=w.xyz;vN=n;
  gl_Position=uVP*w;
}`;
export const meshFS = `${COMMON}${FOG}
in vec3 vAlb,vIrr,vEmi,vW,vN;flat in int vKind;flat in vec2 vE;
uniform float uClip,uTime,uSkyline;uniform vec3 uHaze,uSkyC;
out vec4 o;
float line(float x,float w){float d=fwidth(x);float f=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+d*1.5,f))*(1.-smoothstep(.18,.6,d));}
void main(){
  if(vW.z<uClip)discard;
  vec3 n=normalize(vN),v=normalize(uCam-vW),alb=vAlb,c;
  vec2 q=abs(n.y)>.5?vW.xz:(abs(n.x)>.5?vW.yz:vW.xy);
  if(uSkyline>.5){
    float up=clamp(vW.z/34.,0.,1.);
    c=mix(mix(uFog,uHaze,smoothstep(.0,.42,up)),uHaze*.5+uSkyC*.1,up*.75);
    if(vE.y>.97)c=vec3(1.,.13,.09)*(1.5+sin(uTime*1.7)*.8)*uSelfK();
    else if(abs(n.z)<.5&&vE.y>.05){
      vec2 g=q/vec2(1.05,1.35),id=floor(g),f=fract(g);
      float r=h21(id+floor(vE.y*91.)),on=step(r,vE.y*.75);
      float aa=max(fwidth(g.x),fwidth(g.y));
      float m=smoothstep(.2-aa,.2+aa,f.x)*smoothstep(.2-aa,.2+aa,1.-f.x)*smoothstep(.22-aa,.22+aa,f.y)*smoothstep(.22-aa,.22+aa,1.-f.y);
      m=mix(m,.3,smoothstep(.3,.9,aa));
      float tw=.8+.2*sin(uTime*(.3+r*2.)+r*40.);
      c+=mix(vec3(1.,.6,.27),vec3(.75,.85,1.),step(.8,h21(id+7.)))*on*m*tw*uSelfK()*.62;
    }
    o=vec4(pack(c),1.);return;
  }
  float ao=1.;
  if(vKind==1){
    float row=q.y/.105,sh=floor(row)*.5;vec2 b=vec2(q.x/.31+sh,row);
    float far=smoothstep(.25,.8,fwidth(row));
    float m=max(line(b.x,.03),line(b.y,.09));
    float k=h21(floor(b)+3.);
    alb*=mix(1.+(k-.5)*.38,1.,far);
    alb=mix(alb,alb*.55+vec3(.02),m*.75);
  }else if(vKind==2){
    float g=vn(vW.xy*3.+vW.z)*.5+vn(vW.xy*11.)*.25;
    alb*=.88+g*.16;
    float s=h21(floor(vW.xy*70.)+floor(vW.z*70.));
    float d=fwidth(vW.x)*70.;
    ao=1.+step(.988,s)*pow(max(dot(n,normalize(v+vec3(.3,-.4,.8))),0.),6.)*7.*(1.-smoothstep(.5,2.,d));
  }else if(vKind==4){
    vec2 b=vec2(vW.x/.95+h11(floor(vW.y/.16))*3.,vW.y/.16);
    alb*=.86+.26*h21(floor(b)+1.)-.05*vn(vec2(vW.x*3.,vW.y*50.));
    alb*=1.-.55*max(line(b.y,.035),line(b.x,.006));
  }
  c=alb*vIrr*ao;
  float rim=pow(1.-max(dot(n,v),0.),3.);
  c+=alb*uSkyC*rim*.55;
  if(vKind==7){
    // A lit window: warmer and brighter low down, a curtain's soft edge, the sky on its glass
    float g=.62+.55*(1.-fract(vW.z*.61));
    c+=vEmi*g*(.9+.1*sin(vW.x*9.));
    c+=uSkyC*(.25+rim*2.);
  }else c+=vEmi;
  o=vec4(pack(fog(c,vW)),1.);
}`.replaceAll('uSelfK()', 'uHazeK').replace('uniform float uClip', 'uniform float uHazeK,uClip');

/* ── Road, pavement and far bank ── */
export const groundVS = `
uniform mat4 uVP;out vec3 vW;
const vec3 S[3]=vec3[3](vec3(-3.55,9.,.14),vec3(-11.55,-3.55,0.),vec3(-60.,-11.55,.1));
void main(){
  int k=gl_VertexID/6,i=gl_VertexID%6;
  vec2 c=vec2(i==1||i==2||i==4?1.:0.,i==2||i==4||i==5?1.:0.);
  vec3 s=S[k];vW=vec3(mix(-90.,100.,c.x),mix(s.x,s.y,c.y),s.z);gl_Position=uVP*vec4(vW,1.);
}`;
export const groundFS = `${COMMON}${FOG}
in vec3 vW;uniform sampler2D uLight,uRefl;uniform vec3 uG[9],uSkyC;uniform vec2 uRes;uniform float uTime,uReflK,uGlow;uniform vec4 uBlob,uTram;
out vec4 o;
vec3 irr(vec2 p){
  vec2 t=vec2(clamp((p.x+40.)/84.,.001,.999),clamp(1.-(p.y+14.2)/14.8,.004,.996));
  vec3 s=vec3(0);
  for(int i=0;i<9;i++){float l=texture(uLight,(t+vec2(i%3,i/3))/3.).r;s+=l*l*uG[i];}
  // Past the baked sheet there is only the sky's light
  return mix(uG[0]*.8+uG[1]*.5,s,smoothstep(-14.4,-13.6,p.y));
}
float line(float x,float w){float d=fwidth(x);float f=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+d*1.5,f))*(1.-smoothstep(.18,.6,d));}
void main(){
  vec3 v=normalize(uCam-vW);vec2 p=vW.xy;
  vec3 L=irr(p);
  float n1=vn(p*.55+3.),n2=vn(p*2.3),n3=vn(p*9.);
  vec3 alb;float wet,rough;
  bool road=p.y<-3.55&&p.y>-11.55;
  if(road){
    float px=fwidth(p.x)+fwidth(p.y);
    alb=vec3(.036,.041,.054)*(.75+.5*mix(n3,.5,smoothstep(.02,.12,px)));
    float puddle=smoothstep(.42,.7,n1*.7+n2*.3);
    wet=mix(.55,1.,puddle);rough=mix(.62,.12,puddle);
    float slush=smoothstep(1.7,.35,min(-3.55-p.y,p.y+11.55)+n2*.9-.35);
    alb=mix(alb,vec3(.62,.68,.8),slush*.9);wet*=1.-slush*.9;
    // Streetcar rails, polished
    float r=min(min(abs(p.y+5.28),abs(p.y+6.72)),min(abs(p.y+8.48),abs(p.y+9.92)));
    float rail=1.-smoothstep(.035,.035+fwidth(p.y)*1.2,r);
    float bed=1.-smoothstep(.1,.1+fwidth(p.y)*1.5,r);
    alb=mix(alb,vec3(.012),bed*.7*(1.-slush));alb=mix(alb,vec3(.3,.32,.36),rail);wet=mix(wet,1.,rail);rough=mix(rough,.35,rail);
  }else if(p.y>-3.55){
    vec2 g=vec2(p.x/1.2,p.y/1.18);
    float j=max(line(g.x,.012),line(g.y,.012));
    alb=vec3(.23,.235,.25)*(.88+.24*h21(floor(g))+.12*(n3-.5));
    alb*=1.-j*.55;
    float walked=smoothstep(1.25,.45,abs(p.y+1.95)+(n2-.5)*.9);
    float dust=(1.-walked)*smoothstep(.25,.62,n1*.6+n2*.5);
    alb=mix(alb,vec3(.74,.79,.9),dust*.92);
    wet=.5*(1.-dust);rough=.75;
  }else{alb=vec3(.7,.76,.88)*(.9+.2*n2);wet=0.;rough=1.;}
  // Soft contact shadows under the walker and the streetcar
  float d=length((p-uBlob.xy)/vec2(uBlob.z,uBlob.z*.7));
  L*=1.-uBlob.w*.72*(1.-smoothstep(.2,1.,d));
  vec2 e=abs(p-uTram.xy)-uTram.zw;
  L*=mix(.18,1.,smoothstep(-.4,.7,max(e.x,e.y)));
  vec3 c=alb*L;
  float fr=pow(1.-max(v.z,0.),3.);
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 R;
  if(uReflK>0.&&wet>.02){
    vec2 rip=vec2(vn(p*vec2(5.,3.)+uTime*.08)-.5,vn(p*vec2(3.,7.)-uTime*.06)-.5);
    float dist=length(uCam-vW);
    vec2 off=rip*vec2(.012,.05)*(1.+rough*2.)*min(1.,9./dist);
    float j=h21(gl_FragCoord.xy)-.5;
    R=vec3(0);float W=0.;
    for(int i=0;i<5;i++){
      float t=(float(i)+j)/4.-.5,w=1.-abs(t)*1.2;
      R+=unpack(textureLod(uRefl,uv+off+vec2(0.,t*rough*.16),rough*4.2).rgb)*w;W+=w;
    }
    R/=W;
  }else R=uFog*.8;
  c+=R*wet*mix(.1,.86,fr);
  c+=uSkyC*fr*.05;
  // Snow glints near the lamps
  o=vec4(pack(fog(c,vW)),1.);
}`;

/* ── Sky ── */
export const triVS = `out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
export const skyFS = `${COMMON}
in vec2 vUv;uniform mat4 uInv;uniform vec3 uTop,uMid,uHor,uSunC,uSunD;uniform float uStars,uTime,uSunK,uFlip,uCloud;
out vec4 o;
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}
void main(){
  vec4 a=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);
  d.z*=uFlip;
  float h=d.z;
  vec3 c=mix(uHor,uMid,smoothstep(-.02,.2,h));c=mix(c,uTop,smoothstep(.16,.62,h));
  vec2 s=vec2(atan(d.x,d.y),h);
  if(uStars>.01&&h>.02){
    vec2 g=s*vec2(70.,80.),id=floor(g);float r=h21(id);
    if(r>.93){vec2 q=fract(g)-.5-(vec2(h21(id+9.),h21(id+5.))-.5)*.7;
      float tw=.55+.45*sin(uTime*(1.+r*3.)+r*90.);
      c+=vec3(.8,.88,1.)*smoothstep(.1*(.4+r*.8),.0,length(q))*tw*uStars*smoothstep(.05,.35,h)*1.3;}
  }
  float cl=smoothstep(.46,.82,fbm(vec2(s.x*2.4+uTime*.004,h*7.)))*smoothstep(.0,.12,h)*(1.-smoothstep(.45,.8,h));
  c=mix(c,mix(uHor,uMid,.35)*1.12+uSunC*uSunK*.22,cl*uCloud);
  float m=max(dot(d,uSunD),0.);
  c+=uSunC*uSunK*(pow(m,6.)*.22+pow(m,48.)*.5+pow(m,700.)*2.);
  c+=vec3(1.,.86,.62)*uSunK*smoothstep(.99935,.9996,m)*9.;
  o=vec4(pack(c),1.);
}`;

/* ── Flat pictures in the scene: shop screens, Mann's portrait, the neon name ── */
export const quadVS = `uniform mat4 uVP;uniform vec3 uC;uniform vec2 uS;out vec2 vUv;out vec3 vW;
void main(){vec2 c=vec2(gl_VertexID%2,gl_VertexID/2);vUv=c;vW=uC+vec3((c.x-.5)*uS.x,0.,(c.y-.5)*uS.y);gl_Position=uVP*vec4(vW,1.);}`;
export const quadFS = `${COMMON}${FOG}
in vec2 vUv;in vec3 vW;uniform sampler2D uT;uniform int uMode;uniform vec3 uK,uSkyC;uniform float uClip,uPower,uSpan,uAt,uTime;
out vec4 o;
void main(){
  if(vW.z<uClip)discard;
  vec2 uv=vec2(vUv.x,1.-vUv.y);
  if(uMode==2){
    vec4 t=texture(uT,uv);
    vec3 off=vec3(.055,.06,.075)*t.r;
    vec3 on=uK*t.g*1.15+mix(uK,vec3(1.),.62)*t.r*3.4;
    vec3 c=off*(1.-uPower)+on*uPower;
    float a=clamp(t.r+t.g*.9*uPower,0.,1.);
    o=vec4(pack(c)*step(.003,a),a*step(.003,t.r));return;
  }
  vec3 c;
  if(uMode==0){
    c=texture(uT,vec2(uv.x,uAt+uv.y*uSpan)).rgb*uPower;
    vec2 e=abs(vUv-.5)*2.;c*=1.-.22*pow(max(e.x,e.y),6.);
    c+=uSkyC*(.12+.35*smoothstep(.55,.0,abs(vUv.x-vUv.y*.6-.1)))*.4;
  }else c=texture(uT,uv).rgb*uK;
  o=vec4(pack(fog(c,vW)),1.);
}`;

/* ── Glows around bulbs ── */
export const haloVS = `uniform mat4 uVP;uniform vec4 uH[48];uniform vec3 uHC[48];uniform vec3 uRight,uUp,uCam;out vec2 vP;out vec3 vC;
void main(){vec2 c=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;vec4 h=uH[gl_InstanceID];vP=c;vC=uHC[gl_InstanceID];
vec3 d=normalize(uCam-h.xyz);gl_Position=uVP*vec4(h.xyz+d*min(.5,h.w*.4)+(uRight*c.x+uUp*c.y)*h.w,1.);}`;
export const haloFS = `in vec2 vP;in vec3 vC;out vec4 o;void main(){float r=length(vP);float g=max(0.,1.-r);o=vec4(vC*(g*g*g*.5+pow(g,9.)*.5),0.);}`;

/* ── Falling snow ── */
export const snowVS = `${COMMON}
uniform mat4 uVP;uniform vec3 uCam,uFwd;uniform float uTime,uPx,uN,uWind;out float vA;out float vS;
const vec3 B=vec3(26.,22.,13.);
void main(){
  float i=float(gl_VertexID);vec3 r=vec3(h11(i+1.),h11(i*1.7+5.),h11(i*2.3+11.));
  float sp=.55+r.y*.75;
  vec3 p=r*B;p.z-=uTime*sp;p.x+=uTime*(.35+uWind)+sin(uTime*(.5+r.x)+r.z*20.)*.3;p.y+=cos(uTime*.4+r.y*30.)*.25;
  vec3 c=uCam+uFwd*9.-B*.5;p=mod(p-c,B)+c;
  vec4 q=uVP*vec4(p,1.);gl_Position=q;
  float s=(.014+.026*r.z)*uPx/max(q.w,.1);
  gl_PointSize=clamp(s,1.,uPx*.03);
  vA=min(1.,s)*smoothstep(.5,2.2,q.w)*(1.-smoothstep(13.,20.,q.w))*step(-.02,p.z);vS=s;
  if(p.y>.1&&p.z<4.)vA=0.; // behind the shopfronts and under their ceilings: indoors
}`;
export const snowFS = `in float vA;in float vS;uniform vec3 uC;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(vS<2.5?1.:1.-smoothstep(.35,1.,r))*vA*.85;o=vec4(uC*a,a);}`;

/* ── Coloured paper and light when a new shop opens ── */
export const burstVS = `${COMMON}
uniform mat4 uVP;uniform float uT,uPx;uniform vec3 uK;out vec3 vC;out float vA;
void main(){
  float i=float(gl_VertexID);vec3 r=vec3(h11(i+2.),h11(i*3.1+5.),h11(i*1.9+13.));
  vec3 v=vec3((r.x-.5)*7.,-1.5-r.y*3.6,2.+r.z*4.4);
  float t=uT;vec3 p=vec3(16.+(r.x-.5)*5.6,-.4,4.7)+v*(1.-exp(-t*1.5))/1.5+vec3(sin(t*3.+r.y*20.)*.16,0.,-1.15*t*t*.55);
  p.z=max(p.z,.16+r.x*.02);
  vec4 q=uVP*vec4(p,1.);gl_Position=q;gl_PointSize=clamp((.06+.06*r.y)*uPx/q.w*(.55+.45*abs(sin(t*6.*(.5+r.z)+r.x*30.))),1.5,40.);
  int k=int(r.y*4.);vC=k==0?vec3(.94,.92,.85):k==1?uK:k==2?vec3(.65,.95,.07):vec3(.85,.12,.06);
  vA=1.-smoothstep(3.4,5.,t);
}`;
export const burstFS = `in vec3 vC;in float vA;out vec4 o;void main(){o=vec4(vC*vA,vA);}`;

/* ── Finishing: bloom, exposure, a filmic curve, grain ── */
export const downFS = `${COMMON}
in vec2 vUv;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;out vec4 o;
vec3 s(vec2 d){vec3 c=texture(uT,vUv+d*uPx).rgb;return uFirst>.5?unpack(c):c;}
void main(){
  vec3 a=s(vec2(0))*4.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));a/=8.;
  if(uFirst>.5){float m=max(a.r,max(a.g,a.b));a*=smoothstep(.55,1.7,m);a=min(a,vec3(9.));}
  o=vec4(a,1.);
}`;
export const upFS = `in vec2 vUv;uniform sampler2D uT;uniform vec2 uPx;uniform float uK;out vec4 o;
void main(){vec3 c=texture(uT,vUv).rgb*4.;
for(int i=0;i<4;i++){float x=i<2?-1.:1.,y=i%2==0?-1.:1.;c+=texture(uT,vUv+vec2(x,y)*uPx).rgb;c+=texture(uT,vUv+(i==0?vec2(1.4,0):i==1?vec2(-1.4,0):i==2?vec2(0,1.4):vec2(0,-1.4))*uPx).rgb*2.;}
o=vec4(c/16.*uK,1.);}`;
export const finalFS = `${COMMON}
in vec2 vUv;uniform sampler2D uT,uB,uD;uniform float uExp,uBloom,uTime,uTilt,uFade,uGrain;uniform vec2 uRes;out vec4 o;
vec3 film(vec3 x){
  // Hue-friendly filmic curve (AgX, Troy Sobotka's approach, polynomial fit)
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 I=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  x=A*x;x=clamp((log2(max(x,1e-6))+12.47393)/(4.026069+12.47393),0.,1.);
  vec3 a=x*x,b=a*a;
  x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;
  // A little more contrast and colour than the neutral look
  float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.22));x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,1.32);
  return clamp(I*x,0.,1.);
}
void main(){
  vec2 q=vUv-.5;
  vec3 c=unpack(texture(uT,vUv).rgb);
  // The miniature look: softer at the top and bottom of the frame
  float t=smoothstep(.34,.56,abs(vUv.y-.48))*uTilt;
  if(t>.01){vec3 s=vec3(0);vec2 r=vec2(uRes.y/uRes.x,1.)*.0075*t;
    for(int i=0;i<20;i++){float a=float(i)*2.39996,k=sqrt((float(i)+.5)/20.);s+=texture(uT,vUv+vec2(cos(a),sin(a))*r*k).rgb;}
    c=mix(c,unpack(s/20.),min(1.,t*4.));}
  c+=texture(uB,vUv).rgb*uBloom;
  c*=uExp*(1.-.42*smoothstep(.25,.95,length(q*vec2(1.05,1.))*1.25));
  c=film(c);
  c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*uGrain;
  o=vec4(c*uFade,1.);
}`;

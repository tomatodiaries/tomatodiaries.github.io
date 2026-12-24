/* dragon — an outline dragon that flies out of the photograph's horizon (nav icon, experiment).
   Self-contained: it adds its own button and styles. To remove it, delete this file and the
   <script src="dragon-v6.js"> line in each html file.
   The dragon is a 3D model drawn in lines only: its surfaces are never coloured, they just
   hide the lines behind them, so the photograph shows through.
   It only flies on pages with one of the photos below (home, contact). On the other pages the
   icon stays in the same place as a still drawing: no hover, no click, not announced. */
(function(){
  /* ---------- settings ---------- */
  var INK=[43/255,36/255,24/255], TOTAL=16.8;      // appears at 0, fills the window at 15, then sweeps overhead
  // what stands in front of the sky in each photo (fractions of the picture), and the flight:
  // [seconds, x, y, wingspan, yaw, pitch, roll]; 'v' at the end = fractions of the window, not the photo
  var END=[[11.4,.37,.40,.55,.6,.35,-.34,'v'],[13.2,.56,.47,.95,-.3,.55,.2,'v'],[15,.5,.50,1.5,-.06,.5,0,'v'],[16.8,.5,-1.2,2.5,.05,.75,.1,'v']];
  var PHOTOS={
    'me.png':{front:[[0,0],[.135,0],[.145,.06],[.175,.11],[.18,.16],[.2,.195],[.235,.23],[.3,.223],[.465,.205],[.5,.235],[.54,.265],[.546,.34],[.71,.327],[.722,.352],[.738,.36],[.742,.41],[.748,.48],[.756,.53],[.79,.518],[.85,.502],[.885,.51],[.935,.505],[.94,.475],[.95,.463],[.97,.475],[.99,.5],[1,.5],[1,1],[0,1]],
      path:[[0,.84,.522,.03,-.5,.3,0],[1.7,.845,.475,.045,-.8,.3,.1],[3.4,.82,.43,.085,-.9,.1,.35],[4.9,.85,.345,.15,.7,.25,-.4],[6.4,.83,.21,.25,.4,.3,-.3],[8,.67,.135,.4,-.9,.05,.5],[9.7,.45,.13,.62,-.6,0,.25]].concat(END)},
    'tenerife.png':{front:[[0,.452],[.28,.432],[.37,.41],[.48,.373],[.61,.345],[.7,.323],[.76,.322],[.8,.35],[.835,.4],[.88,.45],[.9,.456],[1,.456],[1,1],[0,1]],
      path:[[0,.945,.465,.03,-.3,.3,0],[1.7,.945,.43,.045,-.5,.3,.1],[3.4,.92,.38,.075,-.9,.1,.35],[4.9,.82,.28,.15,-1,.15,.4],[6.4,.55,.22,.27,-.9,0,.25],[8,.36,.22,.42,.6,.1,-.45],[9.7,.55,.2,.62,.6,.1,-.3]].concat(END)}
  };

  /* ---------- button ---------- */
  var fort=document.getElementById('fort');if(!fort)return;
  var css=document.createElement('style');
  css.textContent='.dragon-sky{position:fixed;inset:0;width:100%;height:100%;z-index:50;pointer-events:none}'+
    'body.dragon-near main,body.dragon-near footer{opacity:.1;transition:opacity 2.6s ease}'+
    '.dragon-still{display:block;line-height:0;color:#000;opacity:.35;pointer-events:none}'+
    '@media (pointer:coarse){#dragon{position:relative}#dragon::after{content:"";position:absolute;inset:-11px -8px}}'+  // finger-sized tap area
    '@media (max-width:600px){nav li.dragon-li{position:absolute;top:1.5rem;height:2rem;display:flex;align-items:center;right:calc(clamp(1.2rem,4vw,3rem) + 28px + 1rem)}}';
  document.head.appendChild(css);
  var li=document.createElement('li');li.className='dragon-li';
  var icon='<svg viewBox="0 0 30 24" width="28" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">'+
    '<path d="M1.2 8.2L4.6 5.4L3.6 3.4L7 5L9.6 7.8Q10.6 11 13 12.2L10.8 1.6Q18 2.4 21 8.8Q18.6 8.2 17.8 10.2Q16.4 9.4 15.6 11.6"/><path d="M10.8 1.6L16 10M10.8 1.6L17.8 10.2"/><path d="M1.2 8.2L4.8 8.8L3.2 10.4L6.6 10.2Q7.6 15.4 12.4 17L11.4 20.4M14.6 17.4L14.4 20.8"/><path d="M13 12.2Q18.4 12.6 20.2 16.4Q22 20.6 25.4 18Q27.2 16.2 25.6 14.2L28.8 12.6L27.8 16.2Q27.2 21.4 22.8 21.4Q18.8 21 16.6 17.4L12.4 17"/></svg>';
  var active=!!photo();
  li.innerHTML=active?'<button class="fort-btn" id="dragon" type="button" aria-label="Release the dragon" title="dragon">'+icon+'</button>'
    :'<span class="dragon-still">'+icon+'</span>';
  if(!active)li.setAttribute('aria-hidden','true');
  fort.closest('li').before(li);
  if(!active)return;
  var btn=li.firstChild;

  /* ---------- small vector kit ---------- */
  var sin=Math.sin,cos=Math.cos,PI=Math.PI;
  function add(a,b,k){return[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]}
  function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}
  function mix(a,b,k){return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
  function clamp(x,a,b){return x<a?a:x>b?b:x}
  function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
  function table(T,x){ // rows [x, a, b, ...], smooth interpolation
    var i=0;while(i<T.length-2&&x>T[i+1][0])i++;
    var k=smooth(T[i][0],T[i+1][0],x),o=[];
    for(var j=1;j<T[i].length;j++)o.push(T[i][j]+(T[i+1][j]-T[i][j])*k);
    return o;
  }
  function curve(P,s){ // Catmull-Rom through points, s 0..1
    var n=P.length-1,i=Math.min(n-1,Math.floor(s*n)),k=s*n-i;
    var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n,i+2)],o=[];
    for(var j=0;j<3;j++)o.push(.5*(2*b[j]+(c[j]-a[j])*k+(2*a[j]-5*b[j]+4*c[j]-d[j])*k*k+(3*b[j]-a[j]-3*c[j]+d[j])*k*k*k));
    return o;
  }
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}

  /* ---------- model: a list of surfaces (hide lines, show their outline) and lines ---------- */
  var M=null;
  function build(){
    var parts=[],nv=0,faces=[],edges=[],lines=[];
    var D={};                       // per-frame skeleton
    function part(n,upd){parts.push({o:nv,n:n,upd:upd});nv+=n;return nv-n}
    // grid of nu x nv points. wrap: closed around v. fn(i,j) -> point
    function surf(nu,nw,wrap,fn,weight){
      var o=part(nu*nw,function(put){for(var i=0;i<nu;i++)for(var j=0;j<nw;j++)put(fn(i,j))});
      var map={},W=wrap?nw:nw-1;
      function edge(a,b,f){var k=a<b?a+'_'+b:b+'_'+a;if(map[k]!=null)edges[map[k]][3]=f;else{map[k]=edges.length;edges.push([a,b,f,-1,weight||1])}}
      for(var i=0;i<nu-1;i++)for(var j=0;j<W;j++){
        var a=o+i*nw+j,b=o+i*nw+(j+1)%nw,c=b+nw,d=a+nw,f=faces.length;
        faces.push([a,b,c,d]);edge(a,b,f);edge(b,c,f);edge(c,d,f);edge(d,a,f);
      }
    }
    function line(n,weight,detail,fn){
      var o=part(n,function(put){for(var i=0;i<n;i++)put(fn(i/(n-1),i))});
      lines.push([o,n,weight,detail]);
    }
    // tube along path(s); rings>0 draws that many ring marks
    function tube(n,m,path,rad,rings,weight){
      var fr=[];
      parts.push({o:nv,n:0,upd:function(){
        var p=[],i;for(i=0;i<n;i++)p.push(path(i/(n-1)));
        for(i=0;i<n;i++){
          var T=norm(sub(p[Math.min(n-1,i+1)],p[Math.max(0,i-1)]));
          var ref=Math.abs(T[0])>.85?[0,1,0]:[1,0,0],U=norm(cross(T,ref)),R=cross(U,T);
          fr[i]=[p[i],R,U,rad(i/(n-1))];
        }}});
      function at(i,a,lift){var f=fr[i],r=f[3]*(lift||1);return add(add(f[0],f[1],r*cos(a)),f[2],r*sin(a))}
      surf(n,m,true,function(i,j){return at(i,j/m*2*PI)},weight);
      for(var k=1;k<=(rings||0);k++)(function(i){line(m+1,.5,1,function(s){return at(i,s*2*PI,1.02)})})(Math.round(k*(n-1)/(rings+1)));
      // point on the tube at s (0..1 along it) and angle a
      return function(s,a,lift){var x=clamp(s,0,1)*(n-1),i=Math.min(n-2,Math.floor(x));return mix(at(i,a,lift),at(i+1,a,lift),x-i)};
    }
    function scales(on,rows,cnt,s0,s1){ // scallops wrapped around a tube
      for(var i=0;i<rows;i++)for(var c=0;c<cnt;c++)(function(q,a0){
        if(rnd()<.08)return;
        line(5,.42,2,function(s){return on(q+(s1-s0)/rows*1.15*sin(s*PI),a0+2*PI/cnt*s,1.03)});
      })(s0+(s1-s0)*i/rows,(c+(i%2)/2)*2*PI/cnt);
    }
    function thorn(base,tip,w,m,bend){ // pointed cone between moving points
      tube(6,m||6,function(s){var a=base(),b=tip();var p=mix(a,b,s);if(bend)p=add(p,bend,sin(s*PI));return p},function(s){return w*(1-s)+.002},0,.8);
    }


    /* spine: neck, trunk, tail */
    var N=150,L=17.4,SH=4.6,RAD=[[0,.40],[.8,.34],[2.4,.42],[3.8,.72],[5.2,1.02],[6.6,.86],[8,.56],[10,.36],[13,.2],[16,.09],[17.4,.04]];
    function spine(t){
      var ph=D.ph,step=L/(N-1),S=new Array(N),i0=Math.round(SH/step);
      function dir(q){
        var e,y;
        if(q<SH){var k=q/SH;
          e=table([[0,-.42],[.2,-.12],[.5,.62],[.8,.55],[1,.12]],k)[0]-D.nod*(1-smooth(0,.75,k))+.05*sin(ph-1-q*.5);
          y=.16*sin(t*1.1)*sin(k*PI)+D.look*(1-k)*.6;
        }else{var d=q-SH,g=smooth(1.5,9,d);
          e=.1-.1*smooth(0,3,d)+g*.34*sin(ph*.5-d*.62)+.05*sin(ph-1);
          y=g*.6*sin(t*1.25-d*.55);
        }
        return[cos(e)*sin(y),sin(e),cos(e)*cos(y)];
      }
      var p=[0,0,0],i;S[i0]={p:p};
      for(i=i0-1;i>=0;i--){p=add(p,dir((i+.5)*step),step);S[i]={p:p}}
      p=[0,0,0];
      for(i=i0+1;i<N;i++){p=add(p,dir((i-.5)*step),-step);S[i]={p:p}}
      for(i=0;i<N;i++){
        var T=dir(i*step),R=norm(cross([0,1,0],T)),U=cross(T,R);
        S[i].T=T;S[i].R=R;S[i].U=U;S[i].r=table(RAD,i*step)[0];
      }
      return S;
    }
    function skin(q,a,lift){ // point on the body; q = ring (may be fractional), a = angle, 0 right, PI/2 back
      var i=Math.min(N-2,Math.max(0,Math.floor(q))),k=q-i,A=D.S[i],B=D.S[i+1];
      var r=(A.r+(B.r-A.r)*k)*(lift||1),p=mix(A.p,B.p,k);
      return add(add(p,mix(A.R,B.R,k),r*.88*cos(a)),mix(A.U,B.U,k),r*1.05*sin(a));
    }
    var BM=20;
    surf(N,BM,true,function(i,j){return skin(i,j/BM*2*PI)},1.15);
    // scales: overlapping scallops on back and flanks, broad plates on the belly
    var row=0,belly=.95;
    for(var q=1;q<N-14;q+=q<70?1.35:1.6,row++){
      var r=table(RAD,q*L/(N-1))[0],cnt=clamp(Math.round(r*24),6,22),span=2*PI-2*belly;
      for(var c=0;c<cnt;c++)(function(q,c,cnt,off){
        if(rnd()<.06)return;                                     // a few gaps keep it hand-drawn
        var a0=-PI/2+belly+span*(c+off)/cnt,da=span/cnt,len=1.5;
        line(5,.45,2,function(s){return skin(q+len*sin(s*PI),a0+da*s,1.012)});
      })(q,c,cnt,row%2?.5:0);
      if(row%2===0)(function(q){line(11,.7,1,function(s){return skin(q+.9*sin(s*PI),-PI/2-belly+2*belly*s,1.02)})})(q);
    }
    [-1,1].forEach(function(d){line(90,.6,1,function(s){return skin(3+s*(N-20),-PI/2+d*belly,1.02)})});
    // crest of swept spines from skull to tail
    for(var b=2;b<N-6;b+=3.2)(function(b){
      var f=b/N,h=(.34+.5*Math.exp(-Math.pow((f-.2)/.16,2)))*(1-.72*f)*(rnd()*.25+.85),w=2.5;
      surf(5,2,false,function(i,j){
        var s=i/4,A=skin(b+(j?w:0)*(1-s)+s*s*2.2+s*1.2,PI/2,.97);
        var S=D.S[Math.min(N-1,Math.round(b))];
        return add(add(A,S.U,h*s),S.T,-h*.75*s*s);
      },.85);
      line(4,.45,2,function(s){var S=D.S[Math.min(N-1,Math.round(b))],A=skin(b+w*.45+s*1.6,PI/2,1);return add(add(A,S.U,h*.7*s),S.T,-h*.4*s*s)});
    })(b);
    // tail blade
    (function(){
      function bl(x,z){var S=D.S[N-1];return add(add(S.p,S.R,x),S.T,-z)}
      [-1,1].forEach(function(d){
        var prof=[[0,.05],[.12,.2],[.3,.62],[.42,.5],[.62,.4],[.85,.18],[1,0]];
        surf(13,3,false,function(i,j){var s=i/12;return bl(d*table(prof,s)[0]*j/2,s*1.7-.3)},1);
        for(var k=1;k<5;k++)(function(k){line(4,.5,1,function(s){return bl(d*s*.5*(1-k*.17),k*.2-.15+s*.28)})})(k);
      });
      line(6,.8,1,function(s){return bl(0,s*1.7-.3)});
    })();

    /* wings */
    function wing(side){
      var Z=.05;
      function W(x,z,y){
        x=x*(1-D.fold);z=z-D.fold*x*.55;
        var k=clamp(x/10*40,0,39.99),i=Math.floor(k),f=k-i,A=D.bend[i],B=D.bend[i+1];
        var X=A[0]+(B[0]-A[0])*f,Y=A[1]+(B[1]-A[1])*f;
        return[side*(.55+X-sin(A[2])*(y||0)),.5+Y+cos(A[2])*(y||0),Z+z];
      }
      var S=[0,0],E=[1.9,-.75],Wr=[3.5,1.15];
      function bez(a,c,b){return function(u){var v=1-u;return[a[0]*v*v+2*c[0]*u*v+b[0]*u*u,a[1]*v*v+2*c[1]*u*v+b[1]*u*u]}}
      var F=[bez(Wr,[7,2.9],[9.6,-.5]),bez(Wr,[6.5,.9],[8.3,-3.5]),bez(Wr,[5.2,-.4],[6.1,-5]),bez(Wr,[4.0,-1.2],[3.9,-5.2])];
      var G=bez(E,[1.8,-2.4],[1.6,-4.4]),H=bez(S,[0,-1.6],[0,-3.2]);
      function web(A,B,deep,bil){
        return function(u,v){
          var w=1-deep*Math.pow(sin(v*PI),.75)+.018*sin(v*23)*sin(v*PI),a=A(u*w),b=B(u*w);
          return W(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,(bil+D.puff)*sin(v*PI)*sin(Math.min(1,u*1.1)*PI*.8));
        };
      }
      var webs=[web(F[0],F[1],.2,.2),web(F[1],F[2],.2,.22),web(F[2],F[3],.2,.22),web(F[3],G,.17,.18),web(G,H,.14,.1)];
      webs.forEach(function(w,k){
        surf(13,11,false,function(i,j){return w(i/12,j/10)},.95);
        // folds fanning from the wrist, and branching veins
        [.17,.33,.5,.67,.84].forEach(function(v,n){line(12,.5,1,function(s){var u=.12+s*(n%2?.6:.8);return w(u,v+.025*sin(s*6+n))})});
        for(var n=0;n<9;n++)(function(u,v,d){line(5,.38,2,function(s){return w(u+s*.13,v+d*s*(.1+.06*s))})})(.25+rnd()*.5,[.17,.33,.5,.67,.84][n%5],rnd()<.5?-1:1);
        line(14,.45,1,function(s){return w(.93,.04+.92*s)});  // hem along the torn edge
      });
      // membrane in front of the arm
      surf(8,4,false,function(i,j){var s=i/7,v=j/3,f=[Wr[0]*s,Wr[1]*s+.55*sin(s*PI)*.6],k=s<.5?mix([0,0,0],[E[0],E[1],0],s*2):mix([E[0],E[1],0],[Wr[0],Wr[1],0],s*2-1);return W(f[0]+(k[0]-f[0])*v,f[1]+(k[1]-f[1])*v,0)},.9);
      // bones, sitting on the membrane
      scales(tube(12,10,function(s){return W(E[0]*s,E[1]*s+.12*sin(s*PI),0)},function(s){return .36-.16*s+.05*sin(s*PI)},0,1),10,9,.05,1);
      scales(tube(12,10,function(s){return W(E[0]+(Wr[0]-E[0])*s,E[1]+(Wr[1]-E[1])*s,0)},function(s){return .22-.08*s+.06*sin(s*PI)},0,1),13,8,0,.97);
      F.forEach(function(f,k){
        tube(18,6,function(s){var p=f(s*1.045);return W(p[0],p[1],.02)},function(s){return (.13-.11*s)*(1+.5*Math.exp(-Math.pow((s-.42)/.04,2)))+.012},0,1);
      });
      // knuckle and thumb claw
      tube(7,7,function(s){return W(Wr[0]-.1+.3*s,Wr[1]-.15+.35*s,0)},function(s){return .2*sin(.3+s*2.5)},0,.9);
      tube(9,6,function(s){return W(Wr[0]+.1-.1*s,Wr[1]+.1+1.05*s,.1+.35*sin(s*2.4))},function(s){return .14*(1-s)+.004},4,1);
    }
    wing(1);wing(-1);

    /* legs */
    function leg(side,P,r0,r1,toe){
      var pts=P.map(function(p){return[p[0]*side,p[1],p[2]]});
      function sway(p,s){return[p[0],p[1]+.08*s*sin(D.ph-1),p[2]+.1*s*sin(D.ph-2)]}
      function at(s){return sway(curve(pts,s),s)}
      scales(tube(22,12,at,function(s){return r0+(r1-r0)*s+.35*r0*sin(clamp(s*2.4,0,1)*PI)-.03*sin(clamp((s-.5)*2.5,0,1)*PI)},0,1.05),16,11,.08,.97);
      thorn(function(){return at(.5)},function(){return add(at(.5),[side*.15,.1,-.65],1)},.13);
      [-.5,-.17,.17,.5].forEach(function(d,n){
        function tp(s){var e=at(1),l=toe*(n===1||n===2?1.1:.95);return add(e,[side*.1*s+d*1.05*s*toe,-.12*s-.3*s*s+.22*sin(s*PI),l*s*.95],1)}
        tube(9,7,tp,function(s){return .085*(1-.35*s)+.03*sin(s*PI*2.2)},3,.9);
        thorn(function(){return tp(.95)},function(){return add(tp(1),[d*.14,-.25,.12],1)},.09,6,[0,.07,.05]);
      });
      thorn(function(){return at(.97)},function(){return add(at(1),[0,-.2,-.32],1)},.07,6);
    }
    [1,-1].forEach(function(d){
      leg(d,[[.45,-.25,-.1],[1.15,-.6,-.7],[1.4,-.85,-.5],[1.35,-1.15,.2],[1.3,-1.35,.5]],.42,.14,.44);
      leg(d,[[.35,-.1,-3],[1.0,-.4,-2.2],[1.25,-.8,-2.3],[1.1,-.95,-3.4],[1.1,-1.2,-3.75]],.52,.15,.46);
    });

    /* head */
    var HS=1.22;
    function hp(x,y,z){var h=D.head;return add(add(add(h.p,h.R,x*HS),h.U,y*HS),h.T,z*HS)}
    var SK=[[-.5,.28,.26,-.26],[-.15,.42,.42,-.26],[.2,.50,.47,-.2],[.5,.47,.42,-.14],[.8,.36,.28,-.12],[1.2,.27,.2,-.1],[1.6,.25,.17,-.11],[1.9,.25,.21,-.14],[2.1,.18,.15,-.18],[2.22,.03,-.02,-.2]];
    function skull(z,a,l){var k=table(SK,z),w=k[0]*(l||1),s=sin(a);return hp(w*cos(a),s>0?k[1]*(l||1)*Math.pow(s,.85):k[2]*-s,z)}
    var Hm=18,Hn=24;
    surf(Hn,Hm,true,function(i,j){return skull(-.5+2.72*i/(Hn-1),j/Hm*2*PI)},1.15);
    function jw(x,y,z){ // jaw hinges open
      var o=D.jaw,z0=.05,y0=-.2,c=cos(o),s=sin(o),Y=y,zz=z-z0;
      return hp(x,y0+Y*c-zz*s,z0+zz*c+Y*s);
    }
    var JW=[[-.15,.34,-.3],[.2,.42,-.32],[.6,.34,-.24],[1.1,.24,-.17],[1.6,.2,-.17],[1.9,.17,-.2],[2.05,.03,-.08]];
    function jaw(z,a,l){var k=table(JW,z),s=sin(a);return jw(k[0]*cos(a)*(l||1),s>0?.03*s:k[1]*-s*(l||1),z)}
    surf(18,14,true,function(i,j){return jaw(-.15+2.2*i/17,j/14*2*PI)},1.15);
    [1,-1].forEach(function(d){
      // cheek skin stretched between the jaws
      surf(5,4,false,function(i,j){var z=.1+i*.12,A=skull(z,d>0?-.25:PI+.25,.96),B=jaw(z,d>0?-.2:PI+.2,.96);return mix(A,B,j/3)},.7);
      function sa(a){return d>0?a:PI-a}
      // eye: almond, inner ring, slit pupil
      function eye(r,e,s){var x=s*2*PI;return skull(.56+r*cos(x)*1.5,sa(.62+e*sin(x)+.12*cos(x)),1.03)}
      line(17,1,0,function(s){return eye(.125,.2,s)});line(13,.7,1,function(s){return eye(.07,.15,s)});line(9,1.2,1,function(s){return eye(.012,.14,s)});
      line(9,.7,1,function(s){return skull(.36+s*.5,sa(.34-.1*sin(s*PI)),1.02)});
      // brow and horns
      tube(10,7,function(s){return skull(.95-s*.95,sa(1.02-.1*sin(s*PI)),1.06)},function(s){return .03+.05*sin(s*2.6)},0,1);
      var h0=function(){return skull(-.12,sa(1.0),.92)};
      tube(24,9,function(s){var b=h0(),h=D.head;return add(add(add(b,h.R,d*(.2*s+.42*s*s)*1.5),h.U,.8*s-.35*s*s+.3*s*s*s),h.T,-2.5*s+.35*s*s)},function(s){return .2*Math.pow(1-s,.8)+.004},15,1.1);
      var h1=function(){return skull(-.1,sa(.5),.92)};
      tube(14,7,function(s){var b=h1(),h=D.head;return add(add(add(b,h.R,d*(.75*s-.15*s*s)),h.U,.12*s+.1*s*s),h.T,-1.35*s)},function(s){return .13*(1-s)+.003},7,1);
      // frill spikes joined by a small membrane
      var sp=[[.05,.15,.75],[.02,-.2,.65],[.05,-.5,.5]].map(function(c){
        var b=function(){return skull(c[0],sa(c[1]),.95)},tip=function(){var h=D.head;return add(add(add(b(),h.R,d*c[2]*.8),h.U,c[1]*.8),h.T,-c[2]*1.15)};
        thorn(b,tip,.085,6);return[b,tip];
      });
      for(var k=0;k<2;k++)(function(A,B){surf(5,6,false,function(i,j){var s=i/4*(.85-.3*sin(j/5*PI)),v=j/5;return mix(mix(A[0](),A[1](),s),mix(B[0](),B[1](),s),v)},.7)})(sp[k],sp[k+1]);
      // nostril and snout lines
      line(9,.9,0,function(s){var x=s*5;return skull(1.93+.07*cos(x),sa(.75+.22*sin(x)),1.03)});
      for(k=0;k<4;k++)(function(k){line(6,.55,1,function(s){return skull(1.05+k*.17+.07*sin(s*PI),sa(.1+s*.8),1.02)})})(k);
      line(14,.8,1,function(s){return skull(.5+s*1.6,sa(-.2),1.03)});
      line(12,.7,1,function(s){return skull(.85+s*.95,sa(1.25),1.03)});
      // teeth
      for(k=0;k<11;k++)(function(k){
        var z=.5+k*.152,big=(k===9||k===6)?1.9:(k%2?1:.75);
        thorn(function(){return skull(z,sa(-.45),.93)},function(){var b=skull(z,sa(-.45),.9);return add(add(b,D.head.U,-.19*big),D.head.T,-.05)},.045,5);
        if(k<10)thorn(function(){return jaw(z,sa(.1),.9)},function(){var h=D.head,b=jaw(z,sa(.1),.88);return add(add(b,h.U,.15*(k===8?2:1)*cos(D.jaw)),h.T,.14*sin(D.jaw))},.042,5);
      })(k);
      // beard spikes under the jaw
      for(k=0;k<4;k++)(function(k){thorn(function(){return jaw(.15+k*.4,sa(-1),.95)},function(){var h=D.head,b=jaw(.15+k*.4,sa(-1));return add(add(add(b,h.U,-.36+k*.06),h.T,-.3),h.R,d*.08)},.06,5)})(k);
      // head scales
      for(var z=-.4;z<1.85;z+=.15)for(k=0;k<6;k++)(function(z,k){
        var a=.2+k*.22+(Math.round(z/.15)%2)*.11;if(z>.2&&z<.95&&a<.95)return;
        line(5,.45,2,function(s){return skull(z-.1*sin(s*PI),sa(a+.22*s),1.02)});
      })(z,k);
    });
    // ribbed palate, and creases under the jaw
    for(var k=0;k<7;k++)(function(k){line(7,.55,1,function(s){return skull(.4+k*.2+.06*sin(s*PI),-PI/2-.9+1.8*s,1.02)});
      line(7,.55,1,function(s){return jaw(.2+k*.22-.08*sin(s*PI),-PI/2-.9+1.8*s,1.03)})})(k);
    // tongue
    tube(14,6,function(s){return jw(.04*sin(s*6+D.ph),.07+.16*s*s*sin(D.ph*2+s*4)*.5+.12*s,.2+s*1.75)},function(s){return .1*(1-s*.8)},0,.8);

    M={nv:nv,faces:faces,edges:edges,lines:lines,P:new Float32Array(nv*3),
      pose:function(t,roar,pitch){D.nod=Math.max(0,pitch)*.95;
        D.ph=t*2*PI/1.7;D.jaw=.1+.06*sin(t*2)+.5*roar;D.look=.25*sin(t*.8)*(1-roar);
        var c=cos(D.ph+.5);D.fold=.2*Math.max(0,c);D.puff=.28*-c*.8;
        D.bend=[[0,0,0]];var x=0,y=0,du=.25;
        for(var i=1;i<=40;i++){var u=i*du,th=.14+(.46+.03*u)*sin(D.ph-.2*u)-.02*u;x+=cos(th)*du;y+=sin(th)*du;D.bend.push([x,y,th])}
        D.S=spine(t);
        // head keeps roughly level and forward at the end of the neck
        var s0=D.S[0],T=norm(add(s0.T,[0,.1-.5*roar,0],1)),R=norm(cross([0,1,0],T));
        D.head={p:add(s0.p,T,.25),T:T,R:R,U:cross(T,R)};
        D.S.bob=.22*-cos(D.ph);
        var P=this.P,n=0;function put(p){P[n++]=p[0];P[n++]=p[1]+D.S.bob;P[n++]=p[2]}
        parts.forEach(function(q){n=q.o*3;q.upd(put)});
      }};
  }

  /* ---------- renderer: WebGL depth for hidden lines, then thick lines ---------- */
  function makeGL(){
    var cv=document.createElement('canvas');
    var gl=cv.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
    if(!gl)return null;
    function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
    var pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec4 p;varying float a;void main(){a=p.w;gl_Position=vec4(p.xyz,1.);}'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying float a;void main(){gl_FragColor=vec4('+INK.map(function(c){return c.toFixed(4)}).join(',')+',1.)*a;}'));
    gl.linkProgram(pr);gl.useProgram(pr);
    gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);gl.useProgram(pr);
    var bufT=gl.createBuffer(),bufL=gl.createBuffer(),tri=null,seg=null,scr=null,sgn=null;
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return{cv:cv,draw:function(w,h,dpr,o){ // o: x,y (px), dist, f, yaw,pitch,roll, alpha
      if(!tri){tri=new Float32Array(M.faces.length*24);var c=M.edges.length;M.lines.forEach(function(l){c+=l[1]});seg=new Float32Array(c*24);scr=new Float32Array(M.nv*3);sgn=new Int8Array(M.faces.length)}
      var P=M.P,cy=cos(o.yaw),sy=sin(o.yaw),cp=cos(o.pitch),sp=sin(o.pitch),cr=cos(o.roll),sr=sin(o.roll),i,k;
      for(i=0;i<M.nv;i++){
        var x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=x*cr-y*sr,b=x*sr+y*cr,c2=b*cp+z*sp,d=z*cp-b*sp;
        var X=a*cy+d*sy,Zz=d*cy-a*sy,dep=Math.max(1.2,o.dist-Zz);
        scr[i*3]=o.x+o.f*X/dep;scr[i*3+1]=o.y-o.f*c2/dep;scr[i*3+2]=-Zz;
      }
      var kx=2/w,ky=2/h,n=0;
      function v(buf,i){buf[n++]=scr[i*3]*kx-1;buf[n++]=1-scr[i*3+1]*ky;buf[n++]=scr[i*3+2]/26;buf[n++]=1}
      for(i=0;i<M.faces.length;i++){
        var f=M.faces[i],A=f[0]*3,B=f[1]*3,C=f[2]*3,E=f[3]*3;
        sgn[i]=((scr[C]-scr[A])*(scr[E+1]-scr[B+1])-(scr[C+1]-scr[A+1])*(scr[E]-scr[B]))>0?1:-1;
        v(tri,f[0]);v(tri,f[1]);v(tri,f[2]);v(tri,f[0]);v(tri,f[2]);v(tri,f[3]);
      }
      var nt=n/4;n=0;
      var sc=o.f/o.dist,W0=clamp(.3*Math.sqrt(sc),.5,3.4),lod=[1,smooth(5,15,sc),smooth(13,34,sc)*.8];
      var bias=.05/26+.0004;
      function segm(i,j,wd,al){
        var x0=scr[i*3],y0=scr[i*3+1],x1=scr[j*3],y1=scr[j*3+1],dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy);
        if(l<.02||(x0<-60&&x1<-60)||(x0>w+60&&x1>w+60)||(y0<-60&&y1<-60)||(y0>h+60&&y1>h+60))return;
        var ux=dx/l*wd*.35,uy=dy/l*wd*.35,nx=-dy/l*wd*.5,ny=dx/l*wd*.5,z0=scr[i*3+2]/26-bias,z1=scr[j*3+2]/26-bias;
        x0-=ux;y0-=uy;x1+=ux;y1+=uy;
        var q=[x0+nx,y0+ny,z0,x0-nx,y0-ny,z0,x1+nx,y1+ny,z1,x1+nx,y1+ny,z1,x0-nx,y0-ny,z0,x1-nx,y1-ny,z1];
        for(var m=0;m<18;m+=3){seg[n++]=q[m]*kx-1;seg[n++]=1-q[m+1]*ky;seg[n++]=q[m+2];seg[n++]=al}
      }
      for(i=0;i<M.lines.length;i++){var L=M.lines[i],al=lod[L[3]];if(al<.02)continue;
        var wd=Math.max(.5,W0*L[2]),al2=al*Math.min(1,W0*L[2]/.6+.25);
        for(k=0;k<L[1]-1;k++)segm(L[0]+k,L[0]+k+1,wd,al2)}
      for(i=0;i<M.edges.length;i++){var e=M.edges[i];
        if(e[3]<0||sgn[e[2]]!==sgn[e[3]])segm(e[0],e[1],W0*e[4],1)}
      var pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
      gl.viewport(0,0,pw,ph);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false,false,false,false);gl.disable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER,bufT);gl.bufferData(gl.ARRAY_BUFFER,tri,gl.DYNAMIC_DRAW);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,nt);
      gl.colorMask(true,true,true,true);gl.depthMask(false);gl.enable(gl.BLEND);
      gl.bindBuffer(gl.ARRAY_BUFFER,bufL);gl.bufferData(gl.ARRAY_BUFFER,seg.subarray(0,n),gl.DYNAMIC_DRAW);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,n/4);
    },free:function(){var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()}};
  }

  /* ---------- flight ---------- */
  function photo(){
    var found=null;
    [].forEach.call(document.querySelectorAll('main img'),function(im){
      var f=(im.getAttribute('src')||'').split('/').pop();if(PHOTOS[f])found={img:im,cfg:PHOTOS[f]}});
    return found;
  }
  function place(path,t,r,w,h){
    var S=Math.max(Math.min(w,h*1.35),h*.6);   // on tall phones the wings reach past the sides
    var K=path.map(function(k){return k[7]?[k[0],k[1]*w,k[2]*h,Math.log(k[3]*S),k[4],k[5],k[6]]
      :[k[0],r.left+k[1]*r.width,r.top+k[2]*r.height,Math.log(k[3]*r.width),k[4],k[5],k[6]]});
    var i=0;while(i<K.length-2&&t>K[i+1][0])i++;
    var a=K[i],b=K[i+1],p=K[Math.max(0,i-1)],q=K[Math.min(K.length-1,i+2)],H=b[0]-a[0],s=clamp((t-a[0])/H,0,1),o=[];
    for(var j=1;j<7;j++){
      var m0=p===a?(b[j]-a[j])/H:(b[j]-p[j])/(b[0]-p[0]),m1=q===b?(b[j]-a[j])/H:(q[j]-a[j])/(q[0]-a[0]);
      o.push((2*s*s*s-3*s*s+1)*a[j]+(s*s*s-2*s*s+s)*H*m0+(3*s*s-2*s*s*s)*b[j]+(s*s*s-s*s)*H*m1);
    }
    var f=h*2.3;
    return{x:o[0],y:o[1],f:f,dist:19*f/Math.exp(o[2]),yaw:o[3],pitch:o[4],roll:o[5]};
  }

  var run=null;
  function start(){
    if(run||document.body.classList.contains('drawing'))return;
    var ph=photo();
    if(!ph)return;
    if(!M)build();
    var R=makeGL();if(!R)return;
    var cv=document.createElement('canvas');cv.className='dragon-sky';cv.setAttribute('aria-hidden','true');
    document.body.appendChild(cv);var ctx=cv.getContext('2d');
    btn.disabled=fort.disabled=true;
    ph.img.scrollIntoView({block:'center',behavior:'smooth'});
    var still=window.matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,last=0,raf=0,tt=still?4:TOTAL;
    function frame(t){
      var w=document.documentElement.clientWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio||1),r=ph.img.getBoundingClientRect();
      if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
      cv.style.width=w+'px';cv.style.height=h+'px';
      var o=place(ph.cfg.path,still?9:t,r,w,h);
      M.pose(still?2.1:t,still?0:smooth(12.6,14,t)*(1-smooth(15.6,16.4,t)),o.pitch);
      R.draw(w,h,dpr,o);
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      ctx.globalAlpha=still?Math.min(smooth(0,.6,t),1-smooth(3.2,4,t)):smooth(0,.5,t);
      ctx.drawImage(R.cv,0,0,w,h);
      // behind the hills and towers until it is close enough to pass in front of them
      var hide=1-smooth(7.6,9,still?9:t);
      if(hide>0){
        ctx.globalAlpha=hide;ctx.globalCompositeOperation='destination-out';ctx.beginPath();
        ph.cfg.front.forEach(function(p,i){ctx[i?'lineTo':'moveTo'](r.left+p[0]*r.width,r.top+p[1]*r.height)});
        ctx.fill();ctx.globalCompositeOperation='source-over';
      }
      document.body.classList.toggle('dragon-near',!still&&t>10.2&&t<15.9);
    }
    function stop(){
      cancelAnimationFrame(raf);document.body.classList.remove('dragon-near');
      cv.remove();R.free();btn.disabled=fort.disabled=false;run=null;removeEventListener('keydown',esc);
    }
    function esc(e){if(e.key==='Escape')stop()}
    function tick(now){
      if(last)t+=Math.min(.1,(now-last)/1000);last=now;   // pauses with the tab
      if(t>=tt){stop();return}
      try{frame(t)}catch(e){stop();return}
      raf=requestAnimationFrame(tick);
    }
    addEventListener('keydown',esc);
    run={seek:function(x){cancelAnimationFrame(raf);frame(x)},stop:stop};
    // let the photo scroll into place first
    setTimeout(function(){if(run)raf=requestAnimationFrame(tick)},500);
  }
  btn.addEventListener('click',start);
})();

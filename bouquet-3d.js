document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('roseBouquet');
    const controls = document.getElementById('bouquetControls');
    const status = document.getElementById('bouquetStatus');
    if (!canvas) return;
    function showFallback() {
        if (window.drawBouquetFallback) window.drawBouquetFallback();
        document.getElementById('bouquetHint').textContent = 'Turn the bouquet to discover the message.';
        document.getElementById('turnBack').addEventListener('click', () => { status.hidden=false; });
        document.getElementById('turnFront').addEventListener('click', () => { status.hidden=true; });
        controls.hidden=false;
    }
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) {
        showFallback();
        return;
    }
    const vertexSource = [
        'attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor; attribute vec2 aUV;',
        'uniform mat4 uVP; uniform mat4 uModel;',
        'varying vec3 vNormal; varying vec3 vColor; varying vec3 vWorld; varying vec2 vUV;',
        'void main(){ vec4 world=uModel*vec4(aPosition,1.0); vWorld=world.xyz;',
        'vNormal=mat3(uModel)*aNormal; vColor=aColor; vUV=aUV; gl_Position=uVP*world; }'
    ].join('\n');
    const fragmentSource = [
        'precision mediump float; varying vec3 vNormal; varying vec3 vColor; varying vec3 vWorld; varying vec2 vUV;',
        'uniform sampler2D uTexture; uniform float uCard;',
        'void main(){ if(uCard>0.5){ vec4 tex=texture2D(uTexture,vUV); if(tex.a<0.12) discard; gl_FragColor=tex; return; }',
        'vec3 n=normalize(vNormal); if(!gl_FrontFacing) n=-n;',
        'vec3 key=normalize(vec3(-3.5,6.0,7.0)-vWorld*0.35);',
        'vec3 fill=normalize(vec3(4.0,2.0,-4.0)); vec3 eye=normalize(vec3(0.0,1.0,10.5)-vWorld);',
        'float diffuse=max(dot(n,key),0.0); float back=max(dot(n,fill),0.0);',
        'float shine=pow(max(dot(n,normalize(key+eye)),0.0),26.0)*0.16;',
        'float rim=pow(1.0-max(dot(n,eye),0.0),3.0)*0.10;',
        'vec3 lit=vColor*(0.52+0.45*diffuse+0.17*back)+vec3(shine+rim);',
        'gl_FragColor=vec4(clamp(lit,0.0,1.0),1.0); }'
    ].join('\n');
    function shader(type, source) {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
    }
    let program;
    try {
        program = gl.createProgram();
        gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
        gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    } catch (error) {
        console.warn('3D bouquet unavailable', error);
        const replacement = document.createElement('canvas');
        replacement.id = canvas.id;
        replacement.setAttribute('role', 'img');
        replacement.setAttribute('aria-label', canvas.getAttribute('aria-label'));
        canvas.replaceWith(replacement);
        showFallback();
        return;
    }
    gl.useProgram(program);
    const add = (a,b) => a.map((v,i) => v+b[i]);
    const sub = (a,b) => a.map((v,i) => v-b[i]);
    const mul = (a,k) => a.map(v => v*k);
    const dot = (a,b) => a.reduce((s,v,i) => s+v*b[i],0);
    const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit = a => mul(a,1/(Math.hypot(...a)||1));
    const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
    const clamp = x => Math.max(0,Math.min(1,x));
    const color = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
    const vertices = [];
    function surface(n,m,position,tint) {
        const grid = [];
        for (let j=0;j<=m;j++) {
            const v=j/m, row=[];
            for (let i=0;i<=n;i++) {
                const u=i/n, e=.0002;
                const p=position(u,v);
                const du=sub(position(clamp(u+e),v),position(clamp(u-e),v));
                const dv=sub(position(u,clamp(v+e)),position(u,clamp(v-e)));
                let normal=unit(cross(du,dv));
                if (Math.hypot(...normal)<.1) normal=[0,1,0];
                const c=typeof tint==='function' ? tint(u,v) : tint;
                row.push([...p,...normal,...c,u,v]);
            }
            grid.push(row);
        }
        for (let j=0;j<m;j++) for (let i=0;i<n;i++) {
            vertices.push(...grid[j][i],...grid[j][i+1],...grid[j+1][i],
                ...grid[j][i+1],...grid[j+1][i+1],...grid[j+1][i]);
        }
    }
    function frame(axis) {
        const y=unit(axis);
        const x=unit(cross(y,Math.abs(y[2])>.96 ? [0,1,0] : [0,0,1]));
        return [x,y,unit(cross(x,y))];
    }
    function local(origin,basis,p) {
        return add(origin,add(add(mul(basis[0],p[0]),mul(basis[1],p[1])),mul(basis[2],p[2])));
    }
    function bez(a,b,c,t) {
        return add(add(mul(a,(1-t)*(1-t)),mul(b,2*(1-t)*t)),mul(c,t*t));
    }
    function tube(a,b,c,r,tint) {
        surface(7,14,(u,v) => {
            const p=bez(a,b,c,v);
            const tangent=unit(add(mul(sub(b,a),1-v),mul(sub(c,b),v)));
            const basis=frame(tangent), angle=2*Math.PI*u;
            return add(p,add(mul(basis[0],r*Math.cos(angle)),mul(basis[2],r*Math.sin(angle))));
        },tint);
    }
    const roseColors = {
        blue: ['#4885b5','#83bee8','#c4e8ff','#effaff'].map(color),
        white: ['#a2b6cb','#d3e4ef','#f4faff','#ffffff'].map(color),
        pink: ['#bb6796','#e99bbf','#ffd0e4','#fff0f7'].map(color)
    };
    const stemColor=color('#659d85'), veinColor=color('#b2d5ad');
    function leaf(origin,dir,length,width,phase) {
        const basis=frame(dir);
        const dark=color('#508d79'), light=color('#a7d3af');
        function point(u,v) {
            const w=(u*2-1)*width*Math.pow(Math.sin(Math.PI*v),.75);
            const bend=.16*length*Math.sin(Math.PI*v);
            return local(origin,basis,[w,length*v,bend + .12*width*(1-Math.abs(u*2-1)) + .025*Math.sin(v*25+phase)*Math.abs(u*2-1)]);
        }
        surface(8,18,point,(u,v) => mix(dark,light,.3+.55*(1-Math.abs(2*u-1))+.1*v));
        tube(point(.5,.02),point(.5,.5),point(.5,.97),.008,veinColor);
    }
    function rose(origin,r,palette,axis,phase) {
        const basis=frame(axis), [dark,mid,light,rim]=roseColors[palette];
        const rings=[[1,8],[.81,7],[.63,6],[.46,5],[.30,4],[.16,3]];
        rings.forEach(([scale,count],ring) => {
            for (let j=0;j<count;j++) {
                const angle=phase+j*2*Math.PI/count+ring*.62;
                surface(12,10,(u,v) => {
                    const s=2*u-1;
                    const theta=angle+s*Math.PI/count*1.38 + .47*(1-v);
                    const edge=v*(.72+.28*Math.cos(s*Math.PI/2));
                    const rad=r*scale*(.20+.80*v)*(1-.08*s*s*v)+r*.08*Math.pow(v,7)*scale;
                    const h=r*(-.43+ring*.115+(.90-ring*.025)*edge-.23*Math.pow(edge,5));
                    return local(origin,basis,[rad*Math.cos(theta),h,rad*Math.sin(theta)]);
                },(u,v) => {
                    const body=mix(dark,mid,clamp(v*2.2));
                    const luminous=mix(body,light,clamp((v-.38)*1.4));
                    return mix(luminous,rim,Math.pow(v,12)*.8);
                });
            }
        });
        for (let k=0;k<5;k++) {
            const a=phase+k*2*Math.PI/5;
            const start=local(origin,basis,[0,-r*.38,0]);
            const dir=add(mul(basis[0],Math.cos(a)),add(mul(basis[2],Math.sin(a)),mul(basis[1],-.45)));
            leaf(start,dir,r*.6,r*.13,a);
        }
    }
    // Wrapped stems and the pleated paper are real 3D surfaces.
    const flowers=[
        [-.92,1.77,-.48,.53,'white'],[-.12,2.05,-.52,.56,'blue'],[.76,1.86,-.48,.54,'pink'],
        [-1.65,1.12,-.27,.53,'pink'],[-.88,1.18,-.05,.57,'blue'],[.03,1.37,-.03,.59,'white'],
        [.93,1.20,-.03,.58,'blue'],[1.64,1.02,-.20,.51,'white'],
        [-1.35,.48,.35,.55,'white'],[-.52,.60,.45,.60,'pink'],[.40,.63,.48,.60,'blue'],
        [1.25,.46,.38,.55,'pink'],[-.88,-.03,.72,.52,'blue'],[.02,.04,.84,.59,'white'],
        [.88,-.05,.70,.52,'blue'],[-.43,-.38,.67,.46,'pink'],[.42,-.37,.67,.46,'pink']
    ];
    flowers.forEach(([x,y,z,r,p],i) => {
        const end=[(i%5-2)*.065,-2.57,(Math.floor(i/5)-1.5)*.045];
        tube([x,y-.18,z], [x*.52,-1.35,z*.55],end,.034,stemColor);
        rose([x,y,z],r,p,[x*.11,.65,.78],i*.81);
    });
    for (let i=0;i<16;i++) {
        const side=i%2 ? 1 : -1, tier=Math.floor(i/2);
        const start=[side*(.7+.1*(tier%3)),.12-tier*.10,(tier%3-1)*.3];
        leaf(start,[side*(.9+.1*(tier%2)),.28-(tier%3)*.2,(tier%3-1)*.3],
            .50+(tier%3)*.09,.17+(tier%2)*.035,i);
    }
    const paperA=color('#a8d4ed'), paperB=color('#d9f1ff'), paperC=color('#87b8db');
    for (let panel=0;panel<4;panel++) {
        const start=panel*Math.PI/2-.35, span=Math.PI/2+.20;
        function paper(u,v) {
            const a=start+u*span;
            const fold=.045*Math.cos(a*10)*v;
            const r=.20+1.42*Math.pow(v,1.12)+fold;
            const top=-.38+.26*Math.cos(3*a)-.32*Math.sin(a);
            return [r*Math.cos(a),-2.70+(top+2.70)*v,r*.72*Math.sin(a)];
        }
        surface(30,14,paper,(u,v) => {
            const fold=.5+.5*Math.cos((start+u*span)*10);
            return mix(mix(paperC,paperA,.5+.4*fold),paperB,.18+.47*v+.12*fold);
        });
        tube(paper(0,0),paper(0,.5),paper(0,1),.012,paperB);
    }
    const ribbonDark=color('#bd729c'), ribbonLight=color('#ffd1e3'), ribbonMid=color('#ed9abd');
    surface(64,4,(u,v) => {
        const a=u*2*Math.PI, r=.68+.015*Math.sin(a*3);
        return [r*Math.cos(a),-1.92+(v-.5)*.23,r*.74*Math.sin(a)];
    },(u,v) => mix(ribbonMid,ribbonLight,.3+.45*Math.sin(Math.PI*v)));
    for (const side of [-1,1]) {
        surface(32,5,(u,v) => {
            const t=u*2*Math.PI;
            return [side*(.36*(1-Math.cos(t))),-1.89+.18*Math.sin(t)+(v-.5)*.17,
                .55+.10*Math.sin(t)+.04*Math.sin(Math.PI*v)];
        },(u,v) => mix(ribbonDark,ribbonLight,.35+.52*Math.sin(Math.PI*v)));
        surface(7,18,(u,v) => [
            side*(.08+.36*v)+(u-.5)*(.18+.07*v),
            -1.96-.67*v + .065*Math.abs(2*u-1)*Math.pow(v,12),
            .57+.09*Math.sin(v*Math.PI)+(u-.5)*.03
        ],(u,v) => mix(ribbonMid,ribbonLight,.25+.55*Math.sin(Math.PI*u)));
    }
    const knot=[0,-1.91,.60];
    surface(20,12,(u,v) => {
        const a=u*2*Math.PI, b=v*Math.PI;
        return add(knot,[.13*Math.sin(b)*Math.cos(a),.12*Math.cos(b),.10*Math.sin(b)*Math.sin(a)]);
    },ribbonMid);
    const modelCount=vertices.length/11;
    const modelData=new Float32Array(vertices);
    vertices.length=0;

    // The card faces the back. Its UVs are mirrored in world X so the text reads correctly.
    const cardCanvas=document.createElement('canvas');
    cardCanvas.width=1024; cardCanvas.height=620;
    const c=cardCanvas.getContext('2d');
    function rounded(x,y,w,h,r) {
        c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r);
        c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r);
        c.arcTo(x,y,x+w,y,r); c.closePath();
    }
    const paper=c.createLinearGradient(0,0,1024,620);
    paper.addColorStop(0,'#fff9fb'); paper.addColorStop(.5,'#fffdf8'); paper.addColorStop(1,'#fbe1ed');
    rounded(12,12,1000,596,40); c.fillStyle=paper; c.fill();
    rounded(35,35,954,550,29); c.strokeStyle='#c98bab'; c.lineWidth=3; c.stroke();
    rounded(46,46,932,528,23); c.strokeStyle='#e9c2d5'; c.lineWidth=2; c.stroke();
    c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#68465e';
    c.font='italic 56px Georgia, serif';
    ["I'm sorry for any moment","you felt sad,","I love you lola"].forEach((line,i) => c.fillText(line,512,210+i*84));
    c.fillStyle='#cf83a9'; c.font='42px Georgia, serif'; c.fillText('\u2665',512,490);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cardCanvas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const cardData=new Float32Array([
        1.23,.37,-1.60, 0,0,-1, 1,1,1, 0,0,
        -1.23,.37,-1.60, 0,0,-1, 1,1,1, 1,0,
        1.23,-1.12,-1.60, 0,0,-1, 1,1,1, 0,1,
        -1.23,.37,-1.60, 0,0,-1, 1,1,1, 1,0,
        -1.23,-1.12,-1.60, 0,0,-1, 1,1,1, 1,1,
        1.23,-1.12,-1.60, 0,0,-1, 1,1,1, 0,1
    ]);
    function buffer(data) {
        const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); return b;
    }
    const modelBuffer=buffer(modelData), cardBuffer=buffer(cardData);
    const attrs=[['aPosition',3,0],['aNormal',3,12],['aColor',3,24],['aUV',2,36]]
        .map(([name,size,offset]) => [gl.getAttribLocation(program,name),size,offset]);
    function bind(b) {
        gl.bindBuffer(gl.ARRAY_BUFFER,b);
        attrs.forEach(([loc,size,offset]) => {
            if (loc<0) return;
            gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset);
        });
    }
    const uVP=gl.getUniformLocation(program,'uVP'), uModel=gl.getUniformLocation(program,'uModel');
    const uCard=gl.getUniformLocation(program,'uCard');
    function multiply(a,b) {
        const out=new Float32Array(16);
        for (let c=0;c<4;c++) for (let r=0;r<4;r++)
            for (let k=0;k<4;k++) out[c*4+r]+=a[k*4+r]*b[c*4+k];
        return out;
    }
    function lookAt(eye,target) {
        const z=unit(sub(eye,target)), x=unit(cross([0,1,0],z)), y=cross(z,x);
        return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,
            -dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    }
    function perspective(aspect) {
        const f=1/Math.tan(35*Math.PI/360), near=.1, far=50;
        return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1,
            0,0,2*far*near/(near-far),0]);
    }
    let yaw=.12, target=null, dragging=false, lastX=0, pending=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    function render() {
        pending=0;
        if (target!==null) {
            const d=target-yaw;
            if (Math.abs(d)<.008 || reduced.matches) { yaw=target; target=null; }
            else yaw+=d*.20;
        }
        const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
        const w=Math.max(1,Math.round(rect.width*dpr)), h=Math.max(1,Math.round(rect.height*dpr));
        if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
        gl.viewport(0,0,w,h);
        gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
        gl.uniformMatrix4fv(uVP,false,multiply(perspective(w/h),lookAt([0,1.0,10.5],[0,-.15,0])));
        const co=Math.cos(yaw), si=Math.sin(yaw);
        gl.uniformMatrix4fv(uModel,false,new Float32Array([co,0,-si,0, 0,1,0,0, si,0,co,0, 0,0,0,1]));
        gl.uniform1f(uCard,0); bind(modelBuffer); gl.drawArrays(gl.TRIANGLES,0,modelCount);
        gl.uniform1f(uCard,1); bind(cardBuffer); gl.drawArrays(gl.TRIANGLES,0,6);
        const back=Math.cos(yaw)<-.75;
        if (status.hidden===back) status.hidden=!back;
        if (target!==null) request();
    }
    function request() { if (!pending) pending=requestAnimationFrame(render); }
    function turnTo(angle) {
        const delta=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
        target=yaw+delta; request();
    }
    canvas.addEventListener('pointerdown',e => {
        if (e.button!==0) return;
        dragging=true; target=null; lastX=e.clientX;
        canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',e => {
        if (!dragging) return;
        yaw+=(e.clientX-lastX)*.012; lastX=e.clientX; request();
    });
    function stop() { dragging=false; canvas.classList.remove('is-dragging'); }
    canvas.addEventListener('pointerup',stop);
    canvas.addEventListener('pointercancel',stop);
    canvas.addEventListener('lostpointercapture',stop);
    canvas.addEventListener('keydown',e => {
        if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
            e.preventDefault(); target=null; yaw+=(e.key==='ArrowLeft' ? -.22 : .22); request();
        }
    });
    document.getElementById('turnBack').addEventListener('click',() => turnTo(Math.PI));
    document.getElementById('turnFront').addEventListener('click',() => turnTo(0));
    controls.hidden=false;
    if ('ResizeObserver' in window) new ResizeObserver(request).observe(canvas);
    else window.addEventListener('resize',request);
    request();
});

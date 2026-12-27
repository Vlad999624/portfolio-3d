function sculpture(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true});
  if(!gl) return null;
  const program=gl.createProgram();
  function shader(type, source){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,source);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
  }
  shader(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec2 uv;
    uniform vec4 turn;
    varying vec3 norm,pos;
    varying vec2 coord;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 path(float t){
      return vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),-1.11*sin(3.*t))*.263;
    }
    vec3 spin(vec3 p){
      p.xz=rot(turn.x)*p.xz;
      p.yz=rot(turn.y)*p.yz;
      p.xy=rot(turn.z)*p.xy;
      return p;
    }
    void main(){
      float t=uv.x;
      vec3 center=path(t);
      vec3 tangent=normalize(path(t+.001)-path(t-.001));
      vec3 a=normalize(cross(tangent,vec3(0.,0.,1.)));
      vec3 b=cross(tangent,a);
      float v=uv.y+t*2.;
      float r=.203+.021*cos(3.*t+turn.w)+.013*cos(3.*v-5.*t);
      vec3 n=a*cos(v)+b*sin(v);
      norm=spin(n+.117*sin(3.*v-5.*t)*(b*cos(v)-a*sin(v)));
      pos=spin(center+r*n);
      coord=uv;
      float w=1.-pos.z*.135;
      gl_Position=vec4(pos.x*.838,pos.y,-pos.z*.5,w);
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 norm,pos;
    varying vec2 coord;
    uniform vec4 turn;
    float band(float a,float width){return exp(-a*a/(width*width));}
    void main(){
      vec3 n=normalize(norm);
      vec3 view=normalize(vec3(0.,0.,7.4)-pos);
      vec3 r=reflect(-view,n);
      r.xz=mat2(cos(turn.w*.3),sin(turn.w*.3),-sin(turn.w*.3),cos(turn.w*.3))*r.xz;
      float f=pow(1.-clamp(dot(view,n),0.,1.),2.3);
      float h=r.y+.24*r.x+.16*sin(4.*r.z+pos.x);
      float foil=.5+.5*cos(r.z*5.+pos.y*3.+turn.w);
      vec3 violet=mix(vec3(.33,.16,.75),vec3(.69,.49,1.),foil);
      vec3 c=vec3(.042,.028,.095)+violet*(.11+.45*band(h+.57,.35));
      c+=vec3(.74,.73,.92)*band(h-.56,.44);
      c+=vec3(.43,.58,.84)*band(h-.13,.12);
      c+=vec3(.95,.92,1.)*band(h-.72,.082);
      c+=vec3(.76,.42,1.)*band(h+.49,.095);
      c+=vec3(.62,.86,1.)*band(h+.69,.027);
      c+=vec3(.74,.68,.98)*band(r.x-.61+.25*r.z,.175)*smoothstep(-.4,.4,r.z);
      c+=vec3(.74,.85,1.)*band(r.x+.68,.13)*smoothstep(.0,.7,-r.z);
      c+=f*(violet+vec3(.22,.24,.31));
      c+=.038*pow(.5+.5*cos(104.*coord.y+13.*sin(coord.x*3.)),5.);
      c*=.81+.22*smoothstep(-.5,.4,pos.z);
      gl_FragColor=vec4(c,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const verts=[],indices=[], rows=260, cols=60;
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){
    verts.push(i/rows*Math.PI*2,j/cols*Math.PI*2);
    const k=i*(cols+1)+j;
    if(i<rows && j<cols) indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'uv');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const u=gl.getUniformLocation(program,'turn');
  return (time,p,x,y,drag)=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(u,.24+.34*Math.sin(time*.49)+x*.031+p*3.8+drag,.18*Math.cos(time*.61)+y*.031+p*1.6,.65+time*.15+p*1.75,time*.47+p*3.);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

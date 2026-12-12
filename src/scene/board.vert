#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 center;
layout(location=3) in vec3 size;
layout(location=4) in vec3 tint;
layout(location=5) in vec3 params;
uniform mat4 vp;
uniform vec3 eye;
out vec3 N,V,C;
out float mode;
void main(){
 float a=params.x,b=params.y;
 mat3 rot=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(cos(b),sin(b),0.,-sin(b),cos(b),0.,0.,0.,1.);
 vec3 pos=rot*(point*size)+center;
 N=normalize(rot*(normal/size)); V=eye-pos; C=tint;mode=params.z;
 gl_Position=vp*vec4(pos,1.);
}

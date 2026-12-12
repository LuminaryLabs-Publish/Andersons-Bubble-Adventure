#version 300 es
precision highp float;
in vec3 N,V,C;
in float mode;
out vec4 outColor;
void main(){
 vec3 n=normalize(N),v=normalize(V);
 if(mode>3.5){
 float h=-v.y;
 vec3 sky=mix(vec3(1.,.68,.79),vec3(.31,.81,1.),smoothstep(-.27,.14,h));
 sky=mix(sky,vec3(.21,.16,.66),smoothstep(.08,.65,h));
 float sun=distance(-v,normalize(vec3(.32,.19,-1.)));
 sky+=vec3(1.,.6,.15)*exp(-sun*8.)*.7;
 outColor=vec4(mix(sky,vec3(1.,.98,.75),1.-smoothstep(.083,.084,sun)),1.);return;
 }
 float rim=1.-max(dot(n,v),0.);
 if(mode>2.5){
 if(dot(n,v)<0.) discard;
 float shine=pow(max(0.,dot(n,normalize(v+vec3(-.62,.77,.2)))),70.);
 outColor=vec4(mix(vec3(.63,1.,1.),vec3(1.,.53,.95),smoothstep(-.6,.5,-n.y))+shine,clamp(.045+pow(rim,2.)*.95+shine,.0,1.));return;
 }
 if(mode>1.5){outColor=vec4(C,.29);return;}
 if(mode>.5){outColor=vec4(C,1.);return;}
 vec3 l=normalize(vec3(-.45,.85,.46));
 float light=clamp(dot(n,l)*.48+.56,.0,1.);
 vec3 col=mix(C*vec3(.52,.42,.76)+vec3(.035,.012,.105),C*1.08,light);
 col+=pow(max(dot(n,normalize(l+v)),0.),38.)*.29+pow(rim,3.)*vec3(.24,.35,.42);
 col=mix(col,vec3(.76,.74,1.),smoothstep(32.,74.,length(V))*.83);
 outColor=vec4(col,1.);
}

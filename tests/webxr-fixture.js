// Synthetic pose and session. The actual browser app still owns the render loop.
const id = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
let testSession,viewsDrawn=0, xrTick
const hand={targetRayMode:'tracked-pointer',handedness:'right',targetRaySpace:{},gamepad:{axes:[0,0,0,0],buttons:Array.from({length:6},()=>({value:0}))}}
Object.defineProperty(navigator,'xr',{value:{
 async isSessionSupported(){return true},
 async requestSession(){return testSession={
 inputSources:[hand],visibilityState:'visible',
 requestAnimationFrame(f){xrTick=f},
 async requestReferenceSpace(type){if(type==='local-floor')throw Error('test fallback');return {}},
 updateRenderState(s){this.renderState=s}, async end(){this.onend()}
 }}
}})
WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
window.XRWebGLLayer=class {
 constructor(){this.framebuffer=null}
 getViewport(v){viewsDrawn++;return {x:v.side*128,y:0,width:128,height:128}}
}
const fakeFrame={getViewerPose(){return {transform:{matrix:id},views:[0,1].map(side=>({side,transform:{inverse:{matrix:[...id.slice(0,12),side?.032:-.032,0,0,1]}},projectionMatrix:[1,0,0,0,0,1,0,0,0,0,-1,-1,0,0,-.1,0]}))}},getPose(){return {transform:{matrix:id}}}}

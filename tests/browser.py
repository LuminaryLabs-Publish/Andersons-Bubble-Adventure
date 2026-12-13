"""Run the real standalone game in sandbox Chromium and save a fixed-tick playthrough."""
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import shutil, subprocess, tempfile, time, json
import sys
spatial='--3d' in sys.argv
root=Path('.tmp/frames3d' if spatial else '.tmp/frames')
root.mkdir(parents=True,exist_ok=True)
result={}
page=Path('dist/index.html' if spatial else 'dist/2d.html').read_text()
if not spatial and Path('.tmp/reference.html').exists(): page=page.replace('<main>', '<body data-legacy="yes"><main>')
pre="""<script>
let tick, errors=[]
window.onerror=(msg,url,line,col)=>errors.push([msg,line,col])
window.requestAnimationFrame=f=>{tick=f}
</script>"""
post="""<script>
async function run(){
const report={errors}
if(document.body.dataset.legacy){const f=document.createElement('iframe');f.style.cssText='position:absolute;left:-2000px;width:1280px;height:720px;border:0';f.src='/reference';document.body.appendChild(f)}
try{
 const c=document.querySelector('canvas'), d=c.dataset
 let t=0
 const down=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}))
 const up=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}))
 const advance=()=>{tick(t); t+=1000/60+.000001}
 const check=(x,msg)=>{if(!x)throw Error(msg)}
 advance()
 check(d.status==='playing','boot')
 if(c.getContext('2d'))c.dispatchEvent(new PointerEvent('pointerdown',{clientX:180,clientY:200}))
 else {c.setPointerCapture=()=>{};for(const ev of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(ev,{clientX:innerWidth/2,clientY:innerHeight/2}))}
 advance();check(+d.bubbles===12,'pointer burst')
 down('KeyP');advance();check(d.status==='paused','pause')
 down('KeyP');down('KeyR');advance()
 down('Space');for(let i=0;i<100;i++)advance()
 check(+d.jumps===1&&+d.bubbles===0,'held jump or persistent particles '+JSON.stringify(d))
 up('Space');down('KeyR');advance();down('ArrowRight')
 for(let i=0;i<95;i++)advance()
 check(+d.respawns>0,'recovery')
 up('ArrowRight');down('KeyR');advance()
 check(+d.respawns===0&&+d.score===0,'reset')
 const jumps=[24,79,137,191,246], times=[]
 for(let i=0;i<332;i++){
 if(i===0)down('ArrowRight')
 if(jumps.includes(i))down('Space')
 if(jumps.includes(i-1))up('Space')
 const start=performance.now();advance();times.push(performance.now()-start)
 if(i%2===0)await fetch('/'+String(i/2).padStart(3,'0'),{method:'POST',body:await new Promise(r=>c.toBlob(r,'image/jpeg',.94))})
 }
 Object.assign(report,d)
 check(d.status==='won'&&+d.score===3&&+d.jumps===5&&+d.respawns===0,'completion')
 times.sort((a,b)=>a-b);report.medianMs=times[166];report.p95Ms=times[315]
 down('KeyR');advance();check(d.status==='playing'&&+d.score===0,'restart after win')
}catch(e){errors.push(String(e))}
await fetch('/result',{method:'POST',body:JSON.stringify(report)})
}
run()
</script>"""
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args): pass
 def do_GET(self):
  if self.path=='/reference' and Path('.tmp/reference.html').exists():
   self.send_response(200);self.send_header('Content-Type','text/html');self.end_headers()
   self.wfile.write((Path('.tmp/reference.html').read_text()+'''<script>document.querySelector('canvas').toBlob(b=>fetch('/legacy',{method:'POST',body:b}))</script>''').encode())
   return
  if self.path!='/': return self.send_error(404)
  self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.end_headers()
  self.wfile.write((page.replace('<script>',pre+'<script>',1)+post).encode())
 def do_POST(self):
  data=self.rfile.read(int(self.headers['Content-Length']))
  if self.path=='/result': result.update(json.loads(data))
  elif self.path=='/legacy': Path('.tmp/legacy.png').write_bytes(data)
  elif self.path[1:].isdigit(): (root/(self.path[1:]+'.jpg')).write_bytes(data)
  self.send_response(204);self.end_headers()
if spatial:
 post=post.replace('i%2===0','[0,44,106,152,184,222,272,310].includes(i)').replace('tick(t);', 'tick(t); if(Math.round(t*0.06)%8===0){const gl=c.getContext("webgl2");gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}')
if '--xr' in sys.argv:
 pre=pre.replace('</script>',Path('tests/webxr-fixture.js').read_text()+'</script>')
 post=post.replace("check(d.status==='playing','boot')", "check(d.status==='playing','boot')\n"+Path('tests/webxr-flow.js').read_text())
 post=post[:post.index(" if(c.getContext('2d'))")]+" Object.assign(report,d)\n"+post[post.index("}catch(e)"):]
if '--map' in sys.argv:
 post=post[:post.index(" check(d.status==='playing','boot')")]+Path("tests/map-flow.js").read_text()+post[post.index("}catch(e)"):]
elif spatial:
 pre=pre.replace("let tick", "history.replaceState(null,'','?classic');let tick")
with HTTPServer(('127.0.0.1',0),Handler) as server,tempfile.TemporaryDirectory() as profile:
 server.timeout=1
 browser=subprocess.Popen([os.environ.get('CHROMIUM',shutil.which('chromium')),'--headless','--window-size=960,580' if '--map' in sys.argv else '--window-size=540,340','--enable-unsafe-swiftshader','--use-angle=swiftshader',*(['--no-sandbox'] if os.getenv('ISOLATED_SANDBOX')=='1' else []),'--disable-dev-shm-usage','--disable-background-networking','--user-data-dir='+profile,'http://127.0.0.1:%d/'%server.server_port],stderr=None)
 try:
  limit=time.time()+600
  while not result and time.time()<limit and browser.poll() is None:server.handle_request()
 finally:
  browser.terminate();browser.wait()
 print(result)
 assert result and not result['errors'] and result['status']==('playing' if '--xr' in sys.argv or '--map' in sys.argv else 'won')

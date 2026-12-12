"""Prepare the historical drawing function with a static fixture from 80bc12be."""
from pathlib import Path

path=Path('.tmp/history/original.html')
source=path.read_text()
draw=source[source.index("function drawBoard"):source.index("async function boot")]
page=path.read_text().split('<script')[0]+"""<script>
document.querySelector('#objective').textContent='51d6cf50 renderer  /  80bc12be static layout reference'
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
canvas.width=1280;canvas.height=720
"""+draw+"""
drawBoard({camera:{position:{x:8,y:2}},render:{descriptors:[
...[ [0,0,32,1],[5,3,5,.5],[13,5,4,.5],[21,3.5,6,.5] ].map(([x,y,w,h])=>({type:'solid',x,y,w,h})),
...[ [6.5,4.1],[14.5,6.1],[23.5,4.6] ].map(([x,y])=>({type:'collectible',x,y})),
{type:'hazard',x:10.5,y:.95,w:2,h:.25},{type:'avatar',x:1.5,y:1}
]}})
</script>"""
Path('.tmp/reference.html').write_text(page)

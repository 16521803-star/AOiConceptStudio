const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let now=100000,bus,recover;
const video={currentTime:29.95,paused:false,duration:30,readyState:4,playbackRate:1,
  play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const ctx={screenMode:true,document:{},window:{addEventListener(){}},location:{pathname:'/'},
  Date:{now:()=>now},$:id=>id==='mcVideo'?video:{classList:{toggle(){}}},
  BroadcastChannel:class{constructor(){bus=this}postMessage(){}},
  setInterval(fn,ms){if(ms===1500)recover=fn}};
vm.runInNewContext(fs.readFileSync('site/mc.js','utf8')+'\nsetupMC()',ctx);
function sync(time,enabled=true,running=true){
  bus.onmessage({data:{url:'https://example.com/video.mp4',rate:1,enabled,running,time,at:now}});
}
sync(.05);video.onplaying();
assert.equal(video.currentTime,29.95);
sync(.45);
assert.equal(video.currentTime,29.95);
assert.equal(video.playbackRate,1.04);
sync(10,true,false);
assert.equal(video.currentTime,29.95);
sync(10);
assert.equal(video.currentTime,10);
recover();now+=9000;recover();
assert.equal(video.currentTime,10.04);
video.pause();recover();assert(!video.paused);
sync(10,false);recover();assert(video.paused);
console.log('PASS loop boundary, soft drift correction, stalled source, recovery and manual off');

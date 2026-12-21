const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const nodes={};
const samples=[];
const $=id=>nodes[id]??={value:'',selectedOptions:[{text:'MC'}]};
class Context{
  currentTime=0;
  resume(){}
  close(){}
  createBuffer(_,n,rate){
    const a=new Float32Array(n);
    return {duration:n/rate,getChannelData:()=>a,a};
  }
  createBufferSource(){return {playbackRate:{},connect(){},start(){ samples.push(...this.buffer.a); }}}
}
const sandbox={$,window:{},location:{hostname:'example.com'},AbortController,AudioContext:Context,
  fetch:async()=>new Response(new ReadableStream({start(c){
    for(const bytes of [[0],[128,0,0,0],[64]]) c.enqueue(Uint8Array.from(bytes));
    c.close();
  }}))};
vm.runInNewContext(fs.readFileSync('site/voice.js','utf8')+'\nsetupVoice()',sandbox);
$('voice').value='mc';
$('script').value='Xin chào';
$('rate').value='1';
$('play').onclick().then(()=>{
  assert.deepEqual(samples,[-1,0,0.5]);
  $('stop').onclick();
  assert.equal($('status').textContent,'');
  console.log('PASS fragmented PCM and stop');
});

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
let calls=0;
const sandbox={spokenDimensions:vm.runInNewContext(fs.readFileSync('site/dimensions.js','utf8')+'\nspokenDimensions'),Blob,Response,$,window:{},location:{hostname:'example.com'},AbortController,AudioContext:Context,
  fetch:async()=> (++calls) && new Response(new ReadableStream({start(c){
    for(const bytes of [[0],[128,0,0,0],[64]]) c.enqueue(Uint8Array.from(bytes));
    c.close();
  }}))};
vm.runInNewContext(fs.readFileSync('site/cache.js','utf8')+'\n'+fs.readFileSync('site/voice.js','utf8')+'\nsetupVoice()',sandbox);
$('voice').value='mc';
$('script').value='Xin chào';
$('rate').value='1';
$('play').onclick().then(async()=>{
  assert.deepEqual(samples,[-1,0,0.5]);
  await $('play').onclick();
  assert.equal(calls,1);
  assert.equal(samples.length,6);
  const stream=sandbox.fetch;
  let attempts=0;
  sandbox.setTimeout=queueMicrotask;
  sandbox.fetch=async()=>++attempts<=10 ? new Response(null,{status:409}) : stream();
  $('script').value='Sản phẩm mới';
  await $('play').onclick();
  assert.equal(attempts,11);
  assert.equal(samples.length,9);
  attempts=0;
  sandbox.setTimeout=resolve=>{$('stop').onclick();resolve()};
  $('script').value='Hủy khi chờ';
  await $('play').onclick();
  assert.equal(attempts,1);
  $('stop').onclick();
  assert.equal($('status').textContent,'');
  console.log('PASS fragmented PCM and stop');
});

const audioMemory=new Map();
function remember(key,blob){
  audioMemory.delete(key);
  audioMemory.set(key,blob);
  let size=0;
  for(const value of audioMemory.values()) size+=value.size;
  while(size>32*1024*1024){
    const first=audioMemory.keys().next().value;
    size-=audioMemory.get(first).size;
    audioMemory.delete(first);
  }
}
function audioStore(action,key,value){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('aoi-vieneu',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('pcm');
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error("blocked"));
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('pcm',action==='get'?'readonly':'readwrite');
      const store=tx.objectStore('pcm');
      const op=action==='get'?store.get(key):action==='clear'?store.clear():store.put(value,key);
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
async function audioSource(text,voice,signal,onBusy){
  const key=JSON.stringify(['v3turbo-3.9.0-pcm48',voice,text.trim()]);
  let blob=audioMemory.get(key), source='RAM';
  if(!blob){
    source='IndexedDB';
    blob=await audioStore('get',key).catch(()=>null);
  }
  if(blob){
    remember(key,blob);
    return {res:new Response(blob),source};
  }
  const request=()=>fetch(api+'/speech',{method:'POST',signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text.trim(),voice})});
  let res=await request();
  for(let i=0;res.status===409&&i<40&&!signal.aborted;i++){
    onBusy?.();
    await new Promise(resolve=>setTimeout(resolve,Math.min(500,150+i*100)));
    signal.throwIfAborted();
    res=await request();
  }
  return {res,source:'VieNeu',key};
}

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements={},events={},spoken=[];
class Element{
  constructor(){this.children=[];this.value='';this.style={setProperty(){}};this.classList={toggle:(key,on)=>{this[key]=on}};this.selectedIndex=0}
  play(){this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
  querySelector(){return new Element()}
  add(e){this.children.push(e)}
  append(...a){this.children.push(...a)}
  replaceChildren(...a){this.children=a}
  get selectedOptions(){return [this.children[this.selectedIndex]]}
}
const html=fs.readFileSync('site/index.html','utf8');
for(const [,id] of html.matchAll(/ id="([^"]+)"/g))elements[id]=new Element();
const byId=id=>elements[id];
const speechSynthesis={cancel(){},speak(u){spoken.push(u)}};
const ctx=vm.createContext({setInterval(){},structuredClone,AbortController,JSON,console,
  location:{search:'',pathname:'/',hostname:'example.com'},
  document:{getElementById:byId,createElement:()=>new Element()},
  localStorage:{getItem(){return null}},Option:class{},BroadcastChannel:class{postMessage(){}},
  window:{speechSynthesis,addEventListener(k,f){events[k]=f}},speechSynthesis,
  SpeechSynthesisUtterance:class{constructor(t){this.text=t}},
  fetch:async p=>new Response(fs.readFileSync('site/'+p))});
for(const [,file] of html.matchAll(/<script data-src="([^"]+)"/g))vm.runInContext(fs.readFileSync('site/'+file,'utf8'),ctx);
setImmediate(()=>{
  assert.equal(byId('chips').children.length,4,byId('jsonNote').textContent);
  const mc=byId('mcVideo');
  assert.match(mc.src,/a_oi_concept_30s_silent.mp4/);
  assert(mc.muted);
  ctx.window.mcVoice(true,1.15);
  assert.equal(mc.playbackRate,1.15);
  ctx.window.mcVoice(false);
  assert.equal(mc.playbackRate,1);
  byId('mcEnabled').onchange({target:{checked:false}});
  assert(mc.hidden&&mc.paused);
  byId('mcReset').onclick();
  assert(!mc.paused);
  const card=byId('sticker');
  card.setPointerCapture=()=>{};
  card.onpointerdown({button:0,pointerId:1,clientX:50,clientY:60});
  assert.equal(card.dragging,true);
  card.onlostpointercapture();
  assert.equal(card.dragging,false);
  assert.match(byId('stickerText').textContent,/Spring Veil/);
  const photo=byId('stickerImg').src;
  assert(photo && !byId('sticker').hidden);
  byId('list').children[320].onclick();
  assert.notEqual(byId('stickerImg').src,photo);
  assert.equal(byId('stickerText').textContent,byId('name').value);
  assert.equal(byId('captionLabel').textContent,'SHOPEE LIVE');
  const originalName=byId('name').value;
  byId('name').value='Gối À Ơi';
  byId('name').oninput();
  assert.equal(byId('stickerText').textContent,'Gối À Ơi');
  byId('name').value=originalName;
  byId('name').oninput();
  byId('visibleSticker').onchange({target:{checked:false}});
  assert(byId('sticker').hidden);
  byId('centerSticker').onclick();
  byId('cardSize').oninput({target:{value:'46'}});
  assert.equal(byId('sticker').style.width,'46%');
  byId('bannerText').value='Tư vấn chọn ga';
  byId('showBanner').checked=true;
  byId('showBanner').onchange();
  assert.equal(byId('liveBanner').textContent,'Tư vấn chọn ga');
  assert(!byId('liveBanner').hidden);
  byId('list').children[0].onclick();
  assert(!byId('liveBanner').hidden);
  byId('showInfo').checked=false;
  byId('showInfo').onchange();
  assert(byId('productInfo').hidden);
  assert(byId('captionBox').hidden && !byId('liveBanner').hidden);
  const bar=byId('liveBanner');
  assert(bar.shine);
  Object.assign(byId('frame'),{clientWidth:300,clientHeight:534});
  Object.assign(bar,{offsetLeft:20,offsetTop:300,offsetWidth:240,offsetHeight:40,setPointerCapture(){}});
  bar.onpointerdown({button:0,pointerId:2,clientX:30,clientY:305});
  bar.onpointermove({clientX:40,clientY:270});
  bar.onlostpointercapture();
  assert.equal(bar.style.left,'10%');
  byId('bannerEffect').value='still';
  byId('bannerEffect').onchange();
  assert(!bar.shine);
  byId('showBanner').checked=false;
  byId('showBanner').onchange();
  assert(byId('liveBanner').hidden);
  assert(byId('captionBox').hidden);
  byId('showInfo').checked=true;
  byId('showInfo').onchange();
  assert(!byId('captionBox').hidden && !byId('productInfo').hidden);
  assert.equal(spoken.length,2);
  assert.equal(spoken[1].text,byId('script').value);
  byId('stop').onclick();
  spoken.length=0;
  byId('playAll').onclick();
  events.keydown({key:'F1',preventDefault(){}});
  assert.equal(spoken.length,2);
  assert.match(spoken[1].text,/chiều ngang/);
  spoken[1].onend();
  assert.equal(spoken.length,3);
  assert.equal(byId('stage').selectedIndex,1);
  byId('stopReply').onclick();
  spoken[2].onend();
  assert.equal(spoken.length,3);
  const catalog=JSON.parse(fs.readFileSync('site/aoiconcept.json','utf8')).products;
  byId('loopCatalog').checked=true;
  byId('playAll').onclick();
  for(const p of catalog){
    for(const stage of p.script){
      assert.equal(byId('title').textContent,p.name);
      assert.equal(spoken.at(-1).text,stage.text);
      spoken.at(-1).onend();
    }
  }
  assert.equal(byId('title').textContent,catalog[0].name);
  assert.equal(byId('stage').selectedIndex,0);
  byId('loopCatalog').checked=false;
  const before=spoken.length;
  for(const stage of catalog[0].script) spoken.at(-1).onend();
  assert.equal(spoken.length,before+catalog[0].script.length-1);
  const click=i=>byId('list').children[i].onclick();
  const finish=()=>spoken.at(-1).onend();
  click(19);
  const count=spoken.length;
  for(const stage of catalog[19].script)finish();
  assert.equal(spoken.length,count+catalog[19].script.length-1);
  byId('loopCatalog').checked=true;
  click(4);finish();
  const interrupted=spoken.at(-1);
  click(18);click(19);
  interrupted.onend();
  for(const stage of catalog[19].script){
    assert.equal(spoken.at(-1).text,stage.text);
    finish();
  }
  assert.equal(spoken.at(-1).text,catalog[4].script[1].text);
  assert.equal(byId('title').textContent,catalog[4].name);
  finish();finish();
  assert.equal(spoken.at(-1).text,catalog[5].script[0].text);
  click(23);
  const last=spoken.length;
  byId('stop').onclick();finish();
  assert.equal(spoken.length,last);
  console.log('PASS product requests, interruptions, resume, manual stop');
  console.log('PASS F1, stop, full catalog wrap and disable loop',catalog.length);
});

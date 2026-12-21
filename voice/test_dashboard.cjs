const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const elements={},events={},spoken=[];
class Element{
  constructor(){this.children=[];this.value='';this.style={setProperty(){}};this.classList={toggle(){}};this.selectedIndex=0}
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
const ctx=vm.createContext({structuredClone,AbortController,JSON,console,
  location:{search:'',pathname:'/',hostname:'example.com'},
  document:{getElementById:byId,createElement:()=>new Element()},
  localStorage:{getItem(){return null}},Option:class{},BroadcastChannel:class{postMessage(){}},
  window:{speechSynthesis,addEventListener(k,f){events[k]=f}},speechSynthesis,
  SpeechSynthesisUtterance:class{constructor(t){this.text=t}},
  fetch:async p=>new Response(fs.readFileSync('site/'+p))});
for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync('site/'+file,'utf8'),ctx);
setImmediate(()=>{
  assert.equal(byId('chips').children.length,4,byId('jsonNote').textContent);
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
  console.log('PASS init, F1, resume and stop');
});

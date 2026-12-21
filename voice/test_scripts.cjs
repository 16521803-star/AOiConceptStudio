const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const spokenDimensions=vm.runInNewContext(fs.readFileSync('site/dimensions.js','utf8')+'\nspokenDimensions');
const ctx={items:[],spokenDimensions};
for(const [raw,expected] of [
  ['1M6 x 2M','một mét sáu mươi nhân hai mét'],
  ['2mx2m2','hai mét nhân hai mét hai mươi'],
  ['1,65 m','một mét sáu mươi lăm'],
  ['50x70cm','50 nhân 70 xăng-ti-mét'],
  ['5 món, 23 Màu, size M, 3 mm','5 món, 23 Màu, size M, 3 mm'],
  ['1M2-1M8','một mét hai mươi đến một mét tám mươi']
])assert.equal(spokenDimensions(raw),expected);
vm.runInNewContext(fs.readFileSync('site/scripts.js','utf8'),ctx);
const script=[{stage:'Intro',text:'Chào cả nhà!',duration:5},{stage:'Deal',text:'Xem giỏ hàng nhé.',duration:6}];
const item={id:'spring-veil',name:'Spring Veil',script};
const load=products=>ctx.parseScripts(JSON.stringify({version:'1.0',products}));
ctx.items=load([item]).map(({id,name,script})=>({id,name,stages:script}));
assert.deepEqual(JSON.parse(ctx.snapshot()).products,[item]);
assert.throws(()=>load([item,item]));
assert.throws(()=>load([{...item,script:[]}]));
assert.throws(()=>load([{...item,script:[{text:' '}]}]));
console.log('PASS JSON round trip and invalid input');
const catalog=JSON.parse(fs.readFileSync('site/aoiconcept.json','utf8'));
const rows=load(catalog.products);
assert.equal(rows.length,catalog.products.length);
assert(rows.length>0 && rows.every(r=>r.url && r.image && r.script.length>=3));
assert(!/voucher|₫|[0-9]đ|giảm giá/i.test(JSON.stringify(rows)));
console.log('PASS default catalog',rows.length);

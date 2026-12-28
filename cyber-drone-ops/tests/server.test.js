'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {createServer,publicName}=require('../../index.js');

async function run(srv,port=0) {
  srv.listen(port,'0.0.0.0');await once(srv,'listening');
  assert.equal(srv.address().address,'0.0.0.0');return srv.address().port;
}
function close(srv){return new Promise(resolve=>srv.close(resolve));}
function get(port,url,method='GET'){
  return new Promise((resolve,reject)=>{
    const req=http.request({hostname:'127.0.0.1',port,path:url,method,agent:false},res=>{
      const chunks=[];
      res.on('data',chunk=>chunks.push(chunk));
      res.on('end',()=>resolve({code:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
    });
    req.on('error',reject);req.end();
  });
}
test('GET and HEAD return exact file bytes with expected MIME on both routes',async t=>{
  const srv=createServer();const port=await run(srv);t.after(()=>close(srv));
  const files={'':'text/html','style.css':'text/css','game.js':'text/javascript','audio.js':'text/javascript',
    'render.js':'text/javascript','art.js':'text/javascript','ui.js':'text/javascript','assets/mark.svg':'image/svg+xml',
    'assets/title.svg':'image/svg+xml','assets/ChakraPetch-Bold.ttf':'font/ttf','assets/ChakraPetch-Medium.ttf':'font/ttf'};
  for (const [name,type] of Object.entries(files)){
    const data=await fs.readFile(path.join(__dirname,'..',name||'index.html'));
    for (const prefix of ['/','/cyber-drone-ops/']){
      const url=prefix+name+'?build=1';
      const res=await get(port,url);assert.equal(res.code,200,url);assert.deepEqual(res.body,data);
      assert.equal(res.headers['content-type'].split(';')[0],type);
      const head=await get(port,url,'HEAD');assert.equal(head.code,200);
      assert.equal(+head.headers['content-length'],data.length);assert.equal(head.body.length,0);
    }
  }
  assert.equal((await get(port,'/cyber-drone-ops')).headers.location,'/cyber-drone-ops/');
});

test('Missing, private and out-of-root paths are rejected locally, methods restricted',async t=>{
  const srv=createServer(),port=await run(srv);t.after(()=>close(srv));
  for(const name of ['/missing.html','/../package.json','/%2e%2e/index.js','/assets/../game.js','/assets%2fmark.svg',
    '/%5cindex.js','/cyber-drone-ops/../index.js','/.git/config','/tests/game.test.js','/%','/game.js%00']){
    assert.equal(publicName(name),null);assert.equal((await get(port,name)).code,404,name);
  }
  const res=await get(port,'/','POST');assert.equal(res.code,405);assert.equal(res.headers.allow,'GET, HEAD');
});

test('Release listening socket and restart on exactly the same port',async()=>{
  const srv=createServer();const port=await run(srv);assert.equal((await get(port,'/')).code,200);
  await close(srv);const next=createServer();await run(next,port);
  try{assert.equal((await get(port,'/')).code,200);}finally{await close(next);}
});

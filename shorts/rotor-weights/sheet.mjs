import{createRequire}from'module';import{serve}from'./serve.mjs';const{chromium}=createRequire('/')('playwright');
const s=await serve('.');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1230,height:1130}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/web/sheet.html`);await p.waitForFunction('window.ready');await p.screenshot({path:'work/cast.png'});await b.close();s.close();

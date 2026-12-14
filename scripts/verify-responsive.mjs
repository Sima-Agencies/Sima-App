import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
import {workspaceViews} from '../lib/workspace-navigation.ts';

const base=process.env.SIMA_TEST_ORIGIN||'http://127.0.0.1:5186';
const server=process.env.SIMA_TEST_ORIGIN?null:spawn(process.execPath,
 ['scripts/run-framework.mjs','dev','--host','127.0.0.1','--port','5186'],
 {env:process.env,stdio:['ignore','pipe','pipe']});
let output='';
for(const stream of [server?.stdout,server?.stderr])stream?.on('data',content=>{output=(output+content).slice(-4000)});
let browser;
try{
 const url=base+'/demo?view=home';
 let ready=false,problem='';
 for(let attempts=0;attempts<35&&!ready;attempts++){
  if(server&&server.exitCode!==null)throw Error(output||'The preview exited.');
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(6000)});
   ready=response.ok;
   if(!ready)problem='HTTP '+response.status+' '+(await response.text()).slice(0,550);
  }catch(error){problem=String(error.cause||error);}

  if(!ready)await delay(1000);
 }
 assert.ok(ready,problem+'\n'+output);
 browser=await chromium.launch(process.env.SIMA_BROWSER_CHANNEL?{channel:process.env.SIMA_BROWSER_CHANNEL}:{});
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:width===390});
  for(const view of workspaceViews){
   await page.goto(base+'/demo?view='+view,{waitUntil:'domcontentloaded'});
   const primary=page.getByRole('navigation',{name:'Main sections',exact:true});
   await primary.waitFor({state:'visible',timeout:12000});
   assert.deepEqual((await primary.getByRole('button').allTextContents()).map(text=>text.trim()),
    ['Home','Finance','Sales','Work','Tenders','Create'],`Desktop and top navigation: ${view} at ${width}px`);
   const mobile=page.getByRole('navigation',{name:'Mobile business navigation',exact:true});
   if(width===390){
    await mobile.waitFor({state:'visible'});
    assert.deepEqual((await mobile.getByRole('button').allTextContents()).map(text=>text.trim()),
     ['Home','Finance','Create','Sales','Profile'],`Mobile navigation: ${view}`);
   }else assert.equal(await mobile.isVisible(),false);
  }
  await page.close();
 }
 for(const width of [360,390,768]){
  const page=await browser.newPage({viewport:{width,height:840},hasTouch:width<768});
  for(const path of ['finance&tab=Expenses%20%26%20purchases','crm&tab=Leads','jobs&tab=Timeline']){
   await page.goto(base+'/demo?view='+path,{waitUntil:'domcontentloaded'});
   const heading=page.getByRole('heading',{name:/^(Expenses|Leads|Job timeline)$/}).first();
   await heading.waitFor({state:'visible',timeout:12000});
   if(path.startsWith('crm')){
    await page.getByRole('tab',{name:'Leads & customers',exact:true}).click();
    await page.getByRole('button',{name:'List',exact:true}).click();
    if(width<768){
     const crmTargets=await page.locator('.crm-segments button').evaluateAll(items=>items.map(item=>item.getBoundingClientRect().height));
     assert.ok(crmTargets.length===5&&crmTargets.every(height=>height>=44),`Sales touch targets at ${width}px`);
    }
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),
    `The page scrolls horizontally: ${path} at ${width}px`);
   if(path.startsWith('finance')&&width<768){
    const buttons=await page.locator('.expense-register button:visible').evaluateAll(elements=>elements.map(element=>({name:element.textContent.trim(),height:element.getBoundingClientRect().height})));
    assert.ok(buttons.every(button=>button.height>=44),`Expense touch targets at ${width}px: ${JSON.stringify(buttons.filter(button=>button.height<44))}`);
   }
  }
  await page.close();
 }
 console.log('PASS: Consistent navigation across every view at 390 and 1440 px, and no horizontal page overflow on the checked lists.');
}finally{
 await browser?.close();
 server?.kill();
}

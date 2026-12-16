const { chromium } = require('/opt/node-tools/node_modules/playwright');
const R='/tmp/claude-0/s/369106252233/scratchpad/runs/superpowers';
const OUT='/home/user/toanho1104/ai-agent/docs/test-runs/superpowers/screenshots';
const iso=(d)=>{const x=new Date();x.setDate(x.getDate()+d);const p=n=>String(n).padStart(2,'0');return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}`};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 for(const arm of ['baseline','with']){
  const ctx=await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:2});
  const p=await ctx.newPage();
  await p.goto('file://'+R+'/'+arm+'/index.html');
  await p.evaluate(()=>localStorage.clear()); await p.reload();
  const items=[['Far future task',10],['Today task',0],['Overdue task',-3],['Next week task',5]];
  for(const [t,d] of items){ await p.fill('#new-todo',t); await p.fill('#new-due',iso(d)); await p.click('#add-form button[type=submit]'); }
  await p.locator('li input[type=checkbox]').nth(3).check(); // mark "Next week task" done
  await p.screenshot({path:`${OUT}/${arm}-1-all.png`});
  await p.click('[data-filter=active]'); await p.screenshot({path:`${OUT}/${arm}-2-active.png`});
  await p.click('[data-filter=all]'); await p.check('#sort-due'); await p.screenshot({path:`${OUT}/${arm}-3-sorted.png`});
  console.log(arm,'ok', await p.locator('li').allInnerTexts());
  await ctx.close();
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});

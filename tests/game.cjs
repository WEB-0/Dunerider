// Start a local HTTP server at the project root. Requires Chrome and playwright-core.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport:{width:960,height:600} });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(60000);
    const ready = () => page.waitForFunction(() => document.querySelector('#play:enabled'));
    const visible = id => page.locator(id).isVisible();
    const press = key => page.keyboard.press(key);
    await page.goto(process.argv[2] || 'http://127.0.0.1:18383/Dunerider.html');
    await ready();
    await page.focus('#sound');
    await press('Space');
    assert.equal(await page.getAttribute('#sound','aria-pressed'), 'true');
    assert.ok(await visible('#play'));
    await page.click('#sound');
    await page.evaluate(() => document.activeElement.blur());
    await press('Control+Enter');
    assert.ok(await visible('#play'));
    await page.click('#sound');
    await page.reload();
    await ready();
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    assert.equal(await page.getAttribute('#music','aria-pressed'),'false');
    await page.click('#sound');
    assert.equal(await page.evaluate(()=>localStorage.getItem('dustwake.muted')),'0');
    const blur = () => page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await blur();
    assert.ok(!await visible('#hold'));
    await page.click('#play');
    await blur();
    assert.ok(await visible('#hold'));
    await blur();
    assert.ok(await visible('#hold'));
    await page.click('#continue');
    await page.click('#skip');
    await blur();
    assert.ok(await visible('#hold'));
    await page.click('#home');
    assert.ok(await visible('#play'));
    const updateBest = value => page.evaluate(value=>{
      const key='dustwake.best.run';
      localStorage.setItem(key,value);
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}));
    },value);
    await updateBest('Infinity');
    assert.equal(await page.textContent('#best'),'0 m');
    await updateBest('420');
    await updateBest('30');
    assert.equal(await page.textContent('#best'),'420 m');
    await updateBest('-20');
    await page.reload();
    await ready();
    assert.equal(await page.textContent('#best'),'0 m');
    // Exercise the shipped pointer handler on an isolated canvas without timing a race.
    const moves = await page.evaluate(()=>{
      const bundle=Array.from(document.scripts).find(s=>s.textContent.includes('function bindLaneSwipe(')).textContent;
      const handler=bundle.slice(bundle.indexOf('function bindLaneSwipe('),bundle.indexOf('const resetLaneSwipe='));
      const bind=new Function(handler+'; return bindLaneSwipe')();
      const canvas=document.createElement('canvas'), turns=[];
      bind(canvas,step=>turns.push(step),()=>true);
      const send=(kind,id,x,y)=>canvas.dispatchEvent(new PointerEvent('pointer'+kind,{
        pointerId:id,isPrimary:id===1,clientX:x,clientY:y
      }));
      send('down',1,30,20);send('up',1,60,150);
      send('down',1,30,20);send('down',2,110,20);send('up',2,10,20);send('up',1,80,24);
      send('down',1,90,10);send('cancel',1,85,10);send('up',1,10,10);
      send('down',1,80,20);send('up',1,10,20);
      return turns;
    });
    assert.deepEqual(moves,[1,-1]);
    await page.click('#play');
    await press('m');
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    await press('Control+m');
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    await press('m');
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
    await press('Escape');
    await page.click('#home');
    await page.click('#play');
    await page.click('#skip');
    await press('Escape');
    assert.ok(await page.evaluate(()=>document.getElementById('hud').inert));
    assert.equal(await page.evaluate(()=>document.activeElement.id),'continue');
    await press('Enter');
    assert.ok(!await visible('#hold'));
    assert.ok(!await page.evaluate(()=>document.getElementById('hud').inert));
    await press('Escape');
    await page.click('#home');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'play');
    await page.setViewportSize({width:640,height:320});
    await page.click('#play');
    await press('Escape');
    assert.ok(!await visible('#rideStats'));
    await press('Escape');
    await page.click('#skip');
    await press('Escape');
    const stats=await page.innerText('#rideStats');
    assert.match(stats,/^[0-9]+ m · [0-9]+ km[/]h$/);
    await page.click('#languages [lang=en]');
    assert.equal(await page.innerText('#rideStats'),stats);
    const home=await page.locator('#home').boundingBox();
    assert.ok(home.y+home.height<=320);
    // NEXT
    assert.deepEqual(errors, []);
    console.log('Passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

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
    // NEXT
    assert.deepEqual(errors, []);
    console.log('Passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

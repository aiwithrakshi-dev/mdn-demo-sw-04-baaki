/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { chromium, request, expect } from '@playwright/test';
import fs from 'node:fs/promises';
const baseURL=process.env.BAAKI_TEST_URL||'http://127.0.0.1:3000';
const headers={'X-Requested-With':'XMLHttpRequest'};
await fs.mkdir('docs/recordings',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
 const landing=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:'docs/recordings/raw',size:{width:1440,height:900}}});
 const page=await landing.newPage();await page.goto(baseURL+'/');await expect(page.locator('h1')).toBeVisible();await page.waitForTimeout(2400);
 await page.screenshot({path:'docs/screenshots/landing-hero.png'});
 for(let i=0;i<11;i++){await page.mouse.wheel(0,530);await page.waitForTimeout(1100)}
 await page.waitForTimeout(1000);const lv=page.video();await landing.close();await lv.saveAs('docs/recordings/landing-scroll.webm');
 const api=await request.newContext({baseURL,extraHTTPHeaders:headers});
 const login=await api.post('/api/v1/auth/login',{data:{email:'owner@kaveri.demo',password:'Demo@12345'}});if(!login.ok())throw new Error('Login failed '+login.status());
 const data=await(await api.get('/api/v1/workspace')).json();const invoice=data.invoices.find(i=>i.outstanding>50000);
 const reference='DEMO-RECORDING-'+Date.now();const res=await api.post('/api/v1/actions',{data:{type:'import',kind:'bank',rows:[{customerId:invoice.customerId,invoiceId:invoice.id,amountPaise:invoice.outstanding,date:new Date().toISOString().slice(0,10),reference,narration:'Fictional exact invoice credit for demo recording'}]}});if(!res.ok())throw new Error('Import failed '+await res.text());
 const recording=await browser.newContext({viewport:{width:1440,height:960},storageState:await api.storageState(),recordVideo:{dir:'docs/recordings/raw',size:{width:1440,height:960}}});
 const desk=await recording.newPage();await desk.goto(baseURL+'/app/reconcile');await expect(desk.getByRole('heading',{name:'Reconcile',exact:true})).toBeVisible();
 const search=desk.getByPlaceholder('Search narration or UTR…');await search.fill(reference);const pair=desk.locator('.op-reconcile-pair').filter({hasText:reference});await expect(pair).toBeVisible();await desk.waitForTimeout(1600);
 await pair.getByRole('button',{name:'Confirm match'}).click();await expect(pair.getByText('Payment verified',{exact:true})).toBeVisible({timeout:20000});await expect(pair.locator('.stamp, .stamp-mark, [class*=stamp]').first()).toBeVisible({timeout:10000}).catch(()=>{});await desk.waitForTimeout(1800);
 await desk.screenshot({path:'docs/screenshots/reconcile.png',fullPage:true});await desk.waitForTimeout(1200);const rv=desk.video();await recording.close();await rv.saveAs('docs/recordings/paid-moment.webm');
 await fs.writeFile('docs/recordings/manifest.json',JSON.stringify({recordedAt:new Date().toISOString(),mode:'Unaltered browser capture, silent',landing:'Current implemented scroll; full pinned 3D narrative remains incomplete',confirmation:{reference,invoice:invoice.number,amountPaise:invoice.outstanding,expected:'Paid stamp and verified payment',database:'Fictional Kaveri demo bank credit'}},null,2)+'\n');
 await api.dispose();console.log('Both browser recordings and screenshots saved');
} finally {await browser.close()}

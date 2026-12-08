/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import {request} from '@playwright/test';
import fs from 'node:fs';
const context=await request.newContext({baseURL:process.env.BAAKI_TEST_URL||'http://localhost:3000',extraHTTPHeaders:{'X-Requested-With':'XMLHttpRequest'},timeout:60000});
const results=[];const check=(name,ok,detail)=>{results.push({name,pass:!!ok,detail});if(!ok)throw new Error(name+': '+JSON.stringify(detail))};
try{
 const login=await context.post('/api/v1/auth/login',{data:{email:'owner@kaveri.demo',password:'Demo@12345'}});check('Owner login',login.status()===200,login.status());
 const workspace=await (await context.get('/api/v1/workspace')).json();
 const portalResponse=await context.get('/api/v1/portal/kaveri-demo');const portal=await portalResponse.json();check('Portal and copy-only payment details',portalResponse.ok()&&!!portal.paymentDetails?.accountNumber,portalResponse.status());
 const foreign=workspace.invoices.find(i=>i.customerId!==portal.customer.id);const foreignPdf=await context.get(`/api/v1/portal/kaveri-demo/invoices/${foreign.id}/pdf`);check('Portal refuses another customer PDF',foreignPdf.status()===404,foreignPdf.status());
 const pdf=await context.get(`/api/v1/portal/kaveri-demo/invoices/${portal.invoices[0].id}/pdf`);check('Portal invoice PDF',pdf.status()===200&&pdf.headers()['content-type'].includes('application/pdf'),pdf.status());
 const reference='DEMO-QA-'+Date.now();const amount=100000;const today=new Date().toISOString().slice(0,10);
 const claim=await context.post('/api/v1/portal/kaveri-demo/actions',{data:{type:'claim',amount,date:today,utr:reference}});check('Portal payment claim accepted',claim.ok(),claim.status());
 const claimed=await (await context.get('/api/v1/workspace')).json();check('Claim appears in payment queue',claimed.payments.some(p=>p.reference===reference&&p.status==='Claimed'));
 const imported=await context.post('/api/v1/actions',{data:{type:'import',kind:'bank',rows:[{customerId:portal.customer.id,amountPaise:amount,date:today,reference,narration:'Fictional QA bank credit'}]}});check('Bank credit import',imported.ok(),imported.status());
 const before=await imported.json();const line=before.bankLines.find(b=>b.reference===reference);const beforeTotal=before.invoices.filter(i=>i.customerId===portal.customer.id).reduce((s,i)=>s+i.outstanding,0);
 const confirmed=await context.post('/api/v1/actions',{data:{type:'confirm-match',id:line.id}});check('Bank credit verification',confirmed.ok(),confirmed.status());
 const after=await confirmed.json();const afterTotal=after.invoices.filter(i=>i.customerId===portal.customer.id).reduce((s,i)=>s+i.outstanding,0);check('Ledger reduces by allocated amount',beforeTotal-afterTotal===Math.min(amount,beforeTotal),{beforeTotal,afterTotal,amount});
 check('Claim reused, not double counted',after.payments.filter(p=>p.reference===reference&&p.status==='Verified').length===1);
 const duplicate=await context.post('/api/v1/actions',{data:{type:'confirm-match',id:line.id}});check('Duplicate confirmation rejected',duplicate.status()===404,duplicate.status());
 await context.post('/api/v1/auth/login',{data:{email:'owner@nandi.demo',password:'Demo@12345'}});
 const cross=await context.get(`/api/v1/invoices/${portal.invoices[0].id}/pdf`);check('Cross-tenant invoice refused',cross.status()===404,cross.status());
 await context.post('/api/v1/auth/login',{data:{email:'collector@kaveri.demo',password:'Demo@12345'}});
 const denied=await context.post('/api/v1/actions',{data:{type:'confirm-match',id:line.id}});check('Collector cannot verify',denied.status()===403,denied.status());
 const assigned=await (await context.get('/api/v1/workspace')).json();check('Collector sees only 18 assigned customers',assigned.customers.length===18,assigned.customers.length);
}catch(e){results.push({name:'Unhandled failure',pass:false,detail:e.message});process.exitCode=1}finally{fs.mkdirSync('docs/test-results',{recursive:true});fs.writeFileSync('docs/test-results/api-smoke.json',JSON.stringify({runAt:new Date().toISOString(),results},null,2)+'\n');console.log(JSON.stringify(results,null,2));await context.dispose()}

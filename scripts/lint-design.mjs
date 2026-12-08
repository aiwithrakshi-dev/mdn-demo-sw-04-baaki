/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import fs from 'node:fs';
import path from 'node:path';
const roots=['client/src/app','client/src/features','client/src/motion','client/src/styles','client/src/components/ui/baaki.tsx','client/src/index.css'];
function files(p){return fs.statSync(p).isDirectory()?fs.readdirSync(p).flatMap(x=>files(path.join(p,x))):[p]}
const failures=[];
for(const p of roots.flatMap(files)){
 if(p.endsWith('tokens.css'))continue;
 const s=fs.readFileSync(p,'utf8');
 for(const [i,line] of s.split('\n').entries()){
  if(/#[\da-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(line))failures.push(`${p}:${i+1}: raw colour outside tokens`);
  if(/font-size\s*:\s*\d+(?:\.\d+)?px/.test(line))failures.push(`${p}:${i+1}: pixel font size outside tokens`);
  if(/className=["'][^"']*\w+-\[/.test(line))failures.push(`${p}:${i+1}: arbitrary Tailwind value`);
 }
}
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log('Design lint passed: authored screens use token colours, relative type and no arbitrary Tailwind values.');

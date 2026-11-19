import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const issues=[];
for(const file of files){
 if((/(^|\/)\.env(?:\.|$)/.test(file)&&file!=='.env.example')||/\.(pem|key|p12|pfx)$/.test(file)||/(^|\/)(node_modules|\.next|data|secrets|wallets)\//.test(file))issues.push(`${file}: forbidden file`);
 const content=fs.readFileSync(file,'utf8');
 for(const pattern of [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\bgh[pousr]_[A-Za-z0-9]{30,}/,/\bsk-(?:proj-)?[A-Za-z0-9_-]{30,}/,/(?:PRIVATE_KEY|privateKey)\s*[:=]\s*["'](?:0x)?[a-fA-F0-9]{64}["']/])if(pattern.test(content))issues.push(`${file}: possible secret (value hidden)`);
}
if(issues.length){console.error(issues.join('\n'));process.exit(1);}
console.log(`PASS: ${files.length} tracked files; no forbidden paths or known credential patterns found. This is a targeted scan, not a guarantee against every secret format.`);

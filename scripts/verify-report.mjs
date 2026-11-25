import fs from 'node:fs';
import { createPublicClient,http,isAddress,parseAbi } from 'viem';
import { baseSepolia } from 'viem/chains';
import { reportHash } from '../src/lib/canonical.ts';
const [file,registry,publisher]=process.argv.slice(2);
try{
 if(!file)throw new Error('Usage: npm run verify:report -- report.json [registryAddress publisherAddress]');
 if(fs.statSync(file).size>5_000_000)throw new Error('Report file exceeds 5 MB');
 const saved=JSON.parse(fs.readFileSync(file,'utf8'));
 if(saved.report?.version!==1||!/^0x[0-9a-fA-F]{64}$/.test(saved.hash))throw new Error('Expected a version 1 exported report and hash');
 const hash=reportHash(saved.report);if(hash!==saved.hash)throw new Error('INTEGRITY FAILURE: exported hash does not match report content');
 console.log(`Content hash verified: ${hash}`);
 if(registry||publisher){
  if(!registry||!publisher||!isAddress(registry)||!isAddress(publisher))throw new Error('Provide both valid registry and publisher addresses');
  const client=createPublicClient({chain:baseSepolia,transport:http(process.env.NEXT_PUBLIC_BASE_RPC_URL||'https://sepolia.base.org',{timeout:15000,retryCount:0})});
  if(await client.getChainId()!==84532)throw new Error('RPC is not Base Sepolia');
  const code=await client.getCode({address:registry});if(!code||code==='0x')throw new Error('Registry address contains no contract');
  const at=await client.readContract({address:registry,abi:parseAbi(['function registeredAt(address publisher, bytes32 reportHash) view returns (uint256)']),functionName:'registeredAt',args:[publisher,hash]});
  if(at===0n)throw new Error('No registration found for this publisher and report');
  console.log(`Base Sepolia registration verified at ${new Date(Number(at)*1000).toISOString()}`);
 }else console.log('Local content verification only. No blockchain lookup requested.');
 console.log('This verifies content integrity, not financial accuracy or issuer endorsement.');
}catch(e){console.error(e instanceof Error?e.message:'Verification failed');process.exitCode=1;}

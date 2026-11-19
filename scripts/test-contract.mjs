import fs from 'node:fs';
import assert from 'node:assert/strict';
import solc from 'solc';
import ganache from 'ganache';
import {createPublicClient,createWalletClient,custom,keccak256,toHex,parseEventLogs} from 'viem';
const source=fs.readFileSync('contracts/src/ReportRegistry.sol','utf8');
const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'ReportRegistry.sol':{content:source}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));
const errors=output.errors?.filter(e=>e.severity==='error')??[];assert.equal(errors.length,0,JSON.stringify(errors));
const artifact=output.contracts['ReportRegistry.sol'].ReportRegistry;
const provider=ganache.provider({logging:{quiet:true},chain:{hardfork:'shanghai'},wallet:{totalAccounts:2}});
try{
const chain={id:1337,name:'Local test EVM',nativeCurrency:{name:'ETH',symbol:'ETH',decimals:18},rpcUrls:{default:{http:['http://127.0.0.1']}}};
const wallet=createWalletClient({chain,transport:custom(provider)});const publicClient=createPublicClient({chain,transport:custom(provider)});const [alice,bob]=await wallet.getAddresses();
const tx=await wallet.deployContract({account:alice,abi:artifact.abi,bytecode:`0x${artifact.evm.bytecode.object}`,gas:2_000_000n});const receipt=await publicClient.waitForTransactionReceipt({hash:tx});assert.equal(receipt.status,'success','Deployment must succeed');const address=receipt.contractAddress;assert.ok(address);
const code=await publicClient.getCode({address});assert.ok(code && code!=='0x','Deployed registry must contain bytecode');
const hash=keccak256(toHex('TEST FIXTURE ONLY'));const args={address,abi:artifact.abi,functionName:'register',args:[hash]};
const registered=await wallet.writeContract({...args,account:alice});const r=await publicClient.waitForTransactionReceipt({hash:registered});assert.equal(r.status,'success');const events=parseEventLogs({abi:artifact.abi,logs:r.logs});assert.equal(events[0].args.reportHash,hash);assert.equal(events[0].args.publisher.toLowerCase(),alice.toLowerCase());
const timestamp=await publicClient.readContract({address,abi:artifact.abi,functionName:'registeredAt',args:[alice,hash]});assert.ok(timestamp>0n);
await assert.rejects(()=>publicClient.simulateContract({...args,account:alice}));
await assert.rejects(()=>publicClient.simulateContract({...args,account:alice,args:['0x'+'00'.repeat(32)]}));
await publicClient.simulateContract({...args,account:bob});
assert.equal(await publicClient.readContract({address,abi:artifact.abi,functionName:'registeredAt',args:[bob,hash]}),0n);
console.log('PASS: Solidity compilation, local EVM deployment, registration, event content, timestamp, duplicate rejection, zero-hash rejection, publisher isolation. No public-chain transactions sent.');
} finally {await provider.disconnect();}

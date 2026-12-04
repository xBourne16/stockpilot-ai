import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
require('@next/env').loadEnvConfig(process.cwd());
if(!process.env.DATABASE_URL)throw new Error('Set DATABASE_URL in ignored .env.local; never send it in chat.');
const schema='stockpilot_verify_'+randomBytes(8).toString('hex');
const admin=new PrismaClient();let isolated;
try{
 await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
 const target=new URL(process.env.DATABASE_URL);target.searchParams.set('schema',schema);
 const migration=spawnSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy'],{env:{...process.env,DATABASE_URL:target.toString()},encoding:'utf8',windowsHide:true});
 if(migration.status!==0)throw new Error('Migration failed in the isolated verification schema; credentials and raw connection errors are not printed.');
 isolated=new PrismaClient({datasourceUrl:target.toString()});
 const id=randomBytes(16).toString('hex');const payload={version:1,scope:'DATABASE TEST FIXTURE ONLY'};
 await isolated.analysis.create({data:{id,owner:'owner-a',symbol:'TEST',hash:'0x'+'1'.repeat(64),payload}});
 assert.equal((await isolated.analysis.findMany({where:{owner:'owner-a'}})).length,1);
 assert.equal((await isolated.analysis.findMany({where:{owner:'owner-b'}})).length,0);
 assert.deepEqual((await isolated.analysis.findUnique({where:{id}})).payload,payload);
 await assert.rejects(()=>isolated.analysis.create({data:{id,owner:'owner-b',symbol:'TEST',hash:'test',payload}}));
 await isolated.$disconnect();isolated=new PrismaClient({datasourceUrl:target.toString()});
 assert.equal((await isolated.analysis.findUnique({where:{id}})).owner,'owner-a');
 process.env.DATABASE_URL=target.toString();
 const {chargeDemo,demoDb}=await import('../src/lib/demo-access.ts');
 try {
 const first=await Promise.allSettled(Array.from({length:5},()=>chargeDemo('test-owner','AAPL')));assert.equal(first.filter(r=>r.status==='fulfilled').length,2);
 const rest=await Promise.allSettled(Array.from({length:10},(_,i)=>chargeDemo('test-owner-'+i,'AAPL')));assert.equal(rest.filter(r=>r.status==='fulfilled').length,4);
 console.log('PASS: Concurrent PostgreSQL visitor quotas: 2 per owner, 6 global; failed attempts cannot bypass limits.');
 }finally{await demoDb().$disconnect();}
 console.log('PASS: PostgreSQL connection, Prisma migration, report JSON round-trip, owner filtering, primary-key enforcement and reconnect persistence.');
}catch{
 console.error('Database verification failed. Check connectivity and schema-create permissions. No connection secrets were printed.');process.exitCode=1;
}finally{
 await isolated?.$disconnect();
 // Only this run's freshly created random verification schema is removed.
 await admin.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`).catch(()=>{console.error('Temporary verification schema cleanup failed.');process.exitCode=1;});
 await admin.$disconnect();
}

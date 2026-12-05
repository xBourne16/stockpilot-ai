import { PrismaClient } from '@prisma/client';
const globalDb=globalThis as unknown as {prisma?:PrismaClient};
export function demoDb(){return globalDb.prisma??(globalDb.prisma=new PrismaClient());}
export const demoSymbols=['AAPL','MSFT','NVDA'];
export async function chargeDemo(owner:string,symbol:string){
 if(!process.env.DATABASE_URL)throw new Error('SETUP: Public analysis requires PostgreSQL');
 if(!demoSymbols.includes(symbol))throw new Error('Public demo symbol must be AAPL, MSFT or NVDA');
 const day=new Date().toISOString().slice(0,10);
 const keys=[`global:${day}`,`${owner}:${day}`];
 // Attempts are never refunded: bounded provider spend even during outages.
 await demoDb().$transaction(async tx=>{
  for(const [id,cap] of [[`attempt-global:${day}`,30],[`attempt-${owner}:${day}`,6]] as const){
   await tx.$executeRaw`INSERT INTO "DemoUsage" ("id", "count") VALUES (${id}, 0) ON CONFLICT ("id") DO NOTHING`;
   const result=await tx.demoUsage.updateMany({where:{id,count:{lt:cap}},data:{count:{increment:1}}});
   if(result.count!==1)throw new Error('Public demo safety attempt limit reached; retry tomorrow (UTC)');
  }
 });
 // Reserve successful-report capacity before spending; refund on failure.
 await demoDb().$transaction(async tx=>{
  for(const [id,cap] of [[`global:${day}`,6],[`${owner}:${day}`,2]] as const){
   await tx.$executeRaw`INSERT INTO "DemoUsage" ("id", "count") VALUES (${id}, 0) ON CONFLICT ("id") DO NOTHING`;
   const result=await tx.demoUsage.updateMany({where:{id,count:{lt:cap}},data:{count:{increment:1}}});
   if(result.count!==1)throw new Error('Public demo daily limit reached; try the scripted walkthrough or return tomorrow (UTC)');
  }
 });
 let refundPromise:Promise<void>|undefined;
 return ()=>refundPromise??=(async()=>{
  await demoDb().$transaction(async tx=>{
   for(const id of keys)await tx.demoUsage.updateMany({where:{id,count:{gt:0}},data:{count:{decrement:1}}});
  });
 })();
}

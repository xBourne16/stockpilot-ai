import { PrismaClient } from '@prisma/client';
const globalDb=globalThis as unknown as {prisma?:PrismaClient};
export function demoDb(){return globalDb.prisma??(globalDb.prisma=new PrismaClient());}
export const demoSymbols=['AAPL','MSFT','NVDA'];
export async function chargeDemo(owner:string,symbol:string){
 if(!process.env.DATABASE_URL)throw new Error('SETUP: Public analysis requires PostgreSQL');
 if(!demoSymbols.includes(symbol))throw new Error('Public demo symbol must be AAPL, MSFT or NVDA');
 const day=new Date().toISOString().slice(0,10);
 // The same global row serializes concurrent callers across all instances.
 // Failed attempts consume quota; cookie rotation cannot bypass the global cap.
 await demoDb().$transaction(async tx=>{
  for(const [id,cap] of [[`global:${day}`,6],[`${owner}:${day}`,2]] as const){
   await tx.$executeRaw`INSERT INTO "DemoUsage" ("id", "count") VALUES (${id}, 0) ON CONFLICT ("id") DO NOTHING`;
   const result=await tx.demoUsage.updateMany({where:{id,count:{lt:cap}},data:{count:{increment:1}}});
   if(result.count!==1)throw new Error('Public demo daily limit reached; try the scripted walkthrough or return tomorrow (UTC)');
  }
 });
}

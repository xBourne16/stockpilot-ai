import { PrismaClient, Prisma } from '@prisma/client';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import type { Report, SavedReport } from './types';
import { reportHash } from './canonical';
const globalDb=globalThis as unknown as {prisma?:PrismaClient};
function db(){return globalDb.prisma??(globalDb.prisma=new PrismaClient());}
function folder(owner:string){if(!/^[a-f0-9]{64}$/.test(owner))throw new Error('Invalid owner');return path.join(process.cwd(),'data',owner);}
export async function saveReport(owner:string,report:Report):Promise<SavedReport> {
 const hash=reportHash(report);
 if(process.env.DATABASE_URL){await db().analysis.create({data:{id:report.id,owner,symbol:report.symbol,hash,payload:report as unknown as Prisma.InputJsonValue}});return {report,hash,persistence:'postgresql'};}
 if(process.env.NODE_ENV==='production') throw new Error('SETUP: PostgreSQL is required for report storage in production');
 const dir=folder(owner);await mkdir(dir,{recursive:true});await writeFile(path.join(dir,`${report.id}.json`),JSON.stringify({report,hash,persistence:'local-file'}),{flag:'wx'});return {report,hash,persistence:'local-file'};
}
export async function listReports(owner:string):Promise<SavedReport[]> {
 if(process.env.DATABASE_URL){const rows=await db().analysis.findMany({where:{owner},orderBy:{createdAt:'desc'},take:30});return rows.map(r=>({report:r.payload as unknown as Report,hash:r.hash as `0x${string}`,persistence:'postgresql'}));}
 if(process.env.NODE_ENV==='production')return [];
 const dir=folder(owner);let files:string[];try{files=await readdir(dir);}catch{return [];}
 return (await Promise.all(files.filter(f=>f.endsWith('.json')).slice(-100).map(async f=>JSON.parse(await readFile(path.join(dir,f),'utf8')) as SavedReport))).sort((a,b)=>b.report.createdAt.localeCompare(a.report.createdAt)).slice(0,30);
}

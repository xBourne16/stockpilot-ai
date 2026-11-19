import { NextRequest } from 'next/server';
import { getMarket } from '@/lib/market';
import { json,error } from '@/lib/http';
export async function GET(req:NextRequest){try{return json(req,await getMarket(req.nextUrl.searchParams.get('symbol')||'AAPL'));}catch(e){return error(req,e);}}

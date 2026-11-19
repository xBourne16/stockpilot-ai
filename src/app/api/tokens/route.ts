import { NextRequest } from 'next/server';
import { getTokens } from '@/lib/market';
import { json,error } from '@/lib/http';
export async function GET(req:NextRequest){try{return json(req,await getTokens());}catch(e){return error(req,e);}}

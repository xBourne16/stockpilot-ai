import type { Bar } from './types';
export function parseCsv(text:string):Bar[]{
 if(text.length>2_000_000)throw new Error('CSV must be smaller than 2 MB');const lines=text.trim().replace(/^\uFEFF/,'').split(/\r?\n/);const headers=lines.shift()!.toLowerCase().split(',').map(s=>s.trim());
 const fields=['date','open','high','low','close','volume'];if(fields.some(k=>!headers.includes(k))||new Set(headers).size!==headers.length)throw new Error('CSV needs unique date,open,high,low,close,volume columns');
 for(const line of lines){const cells=line.split(',');if(cells.length!==headers.length||fields.some(k=>!cells[headers.indexOf(k)]?.trim()))throw new Error('Invalid CSV: missing or extra cells');}
 const rows=lines.map(line=>{const values=line.split(',');const get=(k:string)=>values[headers.indexOf(k)]?.trim();const bar={date:get('date'),open:Number(get('open')),high:Number(get('high')),low:Number(get('low')),close:Number(get('close')),volume:Number(get('volume'))};if(!bar.date||!/^\d{4}-\d{2}-\d{2}$/.test(bar.date)||!Number.isFinite(Date.parse(bar.date))||new Date(bar.date).toISOString().slice(0,10)!==bar.date||[bar.open,bar.high,bar.low,bar.close].some(v=>!Number.isFinite(v)||v<=0)||!Number.isFinite(bar.volume)||bar.volume<0||bar.low>Math.min(bar.open,bar.close)||bar.high<Math.max(bar.open,bar.close,bar.low))throw new Error('Invalid OHLCV row');return bar as Bar;}).sort((a,b)=>a.date.localeCompare(b.date));
 if(rows.length<2||rows.length>5000||rows.some((b,i)=>i>0&&rows[i-1].date===b.date))throw new Error('Use 2–5000 unique daily observations');return rows;
}

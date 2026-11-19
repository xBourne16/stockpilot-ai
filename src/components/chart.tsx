'use client';
import { useState } from 'react';
export function Chart({points,label='Price history',unit='$'}:{points:{date:string;value:number}[];label?:string;unit?:string}){
 const [hover,setHover]=useState<number|null>(null);const width=900,height=260,pad=20;
 const values=points.map(p=>p.value);const min=Math.min(...values),max=Math.max(...values),range=max-min||1;
 const xy=(p:{value:number},i:number)=>[pad+i/(Math.max(1,points.length-1))*(width-pad*2),height-pad-(p.value-min)/range*(height-pad*2)];
 const line=points.map((p,i)=>`${i?'L':'M'}${xy(p,i).join(',')}`).join(' ');
 return <div className="chart" onMouseLeave={()=>setHover(null)}>
  <div className="chart-label">{hover!==null&&points[hover]?`${points[hover].date} · ${unit}${points[hover].value.toLocaleString(undefined,{maximumFractionDigits:2})}`:label}</div>
  <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={points.length?`${label}, ${points.length} observations, ${points[0].date} to ${points.at(-1)!.date}`:'No price data loaded'} onMouseMove={e=>{const r=e.currentTarget.getBoundingClientRect();setHover(Math.min(points.length-1,Math.max(0,Math.round(((e.clientX-r.left)/r.width)*(points.length-1)))));}}>
   <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#347dff" stopOpacity=".25"/><stop offset="100%" stopColor="#347dff" stopOpacity="0"/></linearGradient></defs>
   {[0,1,2,3,4].map(i=><g key={i}><line x1="0" y1={20+i*55} x2={width} y2={20+i*55} stroke="#1c2532" strokeDasharray="3 6"/>{points.length>0&&<text x={width-3} y={16+i*55} textAnchor="end" fill="#6c7b90" fontSize="11">{(max-i*range/4).toFixed(2)}</text>}</g>)}
   {points.length>0&&<><path d={`${line} L${width-pad},${height} L${pad},${height} Z`} fill="url(#chart-fill)"/><path d={line} stroke="#438bff" strokeWidth="2.4" fill="none"/>{hover!==null&&points[hover]&&<circle cx={xy(points[hover],hover)[0]} cy={xy(points[hover],hover)[1]} r="5" fill="#a8cbff"/>}</>}
  </svg>
  {!points.length&&<div className="chart-empty"><span className="empty-cross">＋</span><strong>Your next insight starts with evidence.</strong><span>Load market history or import your own daily CSV.</span></div>}
  <div className="chart-axis"><span>{points[0]?.date??'SOURCE REQUIRED'}</span><span>{points.length?`${points.length} observations`:'No synthetic market data'}</span><span>{points.at(-1)?.date??'DAILY SESSIONS'}</span></div>
 </div>;
}

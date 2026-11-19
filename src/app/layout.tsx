import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
export const metadata:Metadata={title:'STOCKPILOT AI — Three Minds. One Market.',description:'Evidence-backed equity research, independent AI debate, and verifiable report commitments on Base Sepolia.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>;}

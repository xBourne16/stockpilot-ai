'use client';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider,createConfig,http } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';
import { useState } from 'react';
import { BUILDER_DATA_SUFFIX } from '@/lib/attribution';
const config=createConfig({chains:[baseSepolia],connectors:[injected()],ssr:true,transports:{[baseSepolia.id]:http(process.env.NEXT_PUBLIC_BASE_RPC_URL||'https://sepolia.base.org')},dataSuffix:BUILDER_DATA_SUFFIX});
export function Providers({children}:{children:React.ReactNode}){const [query]=useState(()=>new QueryClient());return <WagmiProvider config={config}><QueryClientProvider client={query}>{children}</QueryClientProvider></WagmiProvider>;}

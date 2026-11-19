'use client';
import { QueryClient,QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider,createConfig,http } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';
import { useState } from 'react';
const config=createConfig({chains:[baseSepolia],connectors:[injected()],ssr:true,transports:{[baseSepolia.id]:http(process.env.NEXT_PUBLIC_BASE_RPC_URL||'https://sepolia.base.org')}});
export function Providers({children}:{children:React.ReactNode}){const [query]=useState(()=>new QueryClient());return <WagmiProvider config={config}><QueryClientProvider client={query}>{children}</QueryClientProvider></WagmiProvider>;}

import { parseAbi } from 'viem';
export const registryAbi=parseAbi(['function register(bytes32 reportHash)','function registeredAt(address publisher, bytes32 reportHash) view returns (uint256)','event ReportRegistered(address indexed publisher, bytes32 indexed reportHash, uint256 timestamp)']);
export const registryAddress=process.env.NEXT_PUBLIC_REGISTRY_ADDRESS as `0x${string}`|undefined;

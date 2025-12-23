import { sepolia } from 'wagmi/chains';
import type { Chain } from 'wagmi/chains';

export interface NetworkConfig {
  chain: Chain;
  contractAddress: `0x${string}`;
  blockExplorer: {
    name: string;
    url: string;
  };
}

export const networkConfigs: Record<number, NetworkConfig> = {
  [sepolia.id]: {
    chain: sepolia,
    contractAddress:
      (import.meta.env.VITE_CONTRACT_ADDRESS_SEPOLIA as `0x${string}`) ||
      '0xb2Ae570f34352b131FA716adBA316cfcBf8843b0', // fallback to known deployed address
    blockExplorer: {
      name: 'Etherscan',
      url: 'https://sepolia.etherscan.io',
    },
  },
};

export const getNetworkConfig = (
  chainId: number
): NetworkConfig | undefined => {
  return networkConfigs[chainId];
};

export const getSupportedChainIds = (): number[] => {
  return Object.keys(networkConfigs).map(Number);
};

export const isChainSupported = (chainId: number): boolean => {
  return chainId in networkConfigs;
};

export const getContractAddress = (
  chainId: number
): `0x${string}` | undefined => {
  return networkConfigs[chainId]?.contractAddress;
};

export const getExplorerUrl = (
  chainId: number,
  txHash: string
): string | undefined => {
  const config = networkConfigs[chainId];
  return config ? `${config.blockExplorer.url}/tx/${txHash}` : undefined;
};

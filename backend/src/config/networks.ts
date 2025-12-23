import dotenv from 'dotenv';
import { NetworkConfig } from '@/types/property';

// Ensure environment variables are loaded
dotenv.config();

/**
 * Multi-chain network configuration
 * Maps chainId to network details loaded from environment variables
 */
export const NETWORKS: NetworkConfig = {
  // Ethereum Sepolia Testnet
  11155111: {
    name: 'Sepolia',
    rpcUrl: process.env.SEPOLIA_RPC || '',
    contractAddress: process.env.SEPOLIA_CONTRACT_ADDRESS || '',
  },
};

/**
 * List of supported chain IDs
 */
export const SUPPORTED_CHAIN_IDS = Object.keys(NETWORKS).map(Number);

/**
 * Get network configuration by chain ID
 */
export function getNetworkConfig(chainId: number) {
  const network = NETWORKS[chainId];
  if (!network) {
    throw new Error(`Unsupported chain ID: ${chainId}`);
  }

  if (!network.rpcUrl) {
    throw new Error(`RPC URL not configured for chain ID: ${chainId}`);
  }

  if (!network.contractAddress) {
    throw new Error(`Contract address not configured for chain ID: ${chainId}`);
  }

  return network;
}

/**
 * Validate that all required environment variables are set
 */
export function validateNetworkConfiguration(): void {
  const missingConfigs: string[] = [];

  Object.entries(NETWORKS).forEach(([chainId, config]) => {
    if (!config.rpcUrl) {
      missingConfigs.push(`${config.name} RPC URL (Chain ID: ${chainId})`);
    }
    if (!config.contractAddress) {
      missingConfigs.push(
        `${config.name} Contract Address (Chain ID: ${chainId})`
      );
    }
  });

  if (missingConfigs.length > 0) {
    throw new Error(
      `Missing network configuration for: ${missingConfigs.join(', ')}. ` +
        'Please check your environment variables.'
    );
  }
}

/**
 * Get network name by chain ID
 */
export function getNetworkName(chainId: number): string {
  const network = NETWORKS[chainId];
  return network ? network.name : `Unknown (${chainId})`;
}

/**
 * Check if chain ID is supported
 */
export function isSupportedChainId(chainId: number): boolean {
  return chainId in NETWORKS;
}

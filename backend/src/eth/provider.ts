import { JsonRpcProvider } from 'ethers';
import { getNetworkConfig } from '@/config/networks';
import { logger } from '@/utils/logger';

/**
 * Provider cache to reuse connections
 */
const providerCache = new Map<number, JsonRpcProvider>();

/**
 * Get or create a JSON RPC provider for the specified chain
 */
export function getProvider(chainId: number): JsonRpcProvider {
  // Return cached provider if exists
  if (providerCache.has(chainId)) {
    return providerCache.get(chainId)!;
  }

  // Get network configuration
  const network = getNetworkConfig(chainId);

  // Create new provider
  const provider = new JsonRpcProvider(network.rpcUrl, chainId);

  // Add connection error handling
  provider.on('error', (error) => {
    logger.error('Provider error', {
      chainId,
      network: network.name,
      error: error.message,
    });
  });

  // Cache the provider
  providerCache.set(chainId, provider);

  logger.info('Created new provider', {
    chainId,
    network: network.name,
  });

  return provider;
}

/**
 * Test provider connectivity for a chain
 */
export async function testProviderConnection(
  chainId: number
): Promise<boolean> {
  try {
    const provider = getProvider(chainId);
    const network = await provider.getNetwork();

    if (Number(network.chainId) !== chainId) {
      logger.error('Chain ID mismatch', {
        expected: chainId,
        actual: Number(network.chainId),
      });
      return false;
    }

    logger.info('Provider connection test successful', {
      chainId,
      networkName: network.name,
      blockNumber: await provider.getBlockNumber(),
    });

    return true;
  } catch (error) {
    logger.error('Provider connection test failed', {
      chainId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return false;
  }
}

/**
 * Clear provider cache (useful for testing or reconnection)
 */
export function clearProviderCache(): void {
  providerCache.clear();
  logger.info('Provider cache cleared');
}

/**
 * Get current block number for a chain
 */
export async function getCurrentBlockNumber(chainId: number): Promise<bigint> {
  const provider = getProvider(chainId);
  return BigInt(await provider.getBlockNumber());
}

/**
 * Get current gas price for a chain
 */
export async function getCurrentGasPrice(chainId: number): Promise<bigint> {
  const provider = getProvider(chainId);
  return await provider.getFeeData().then((fee) => fee.gasPrice || BigInt(0));
}

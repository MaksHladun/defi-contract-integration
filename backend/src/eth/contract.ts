import { Contract } from 'ethers';
import { getProvider } from '@/eth/provider';
import { getNetworkConfig } from '@/config/networks';
import { logger } from '@/utils/logger';

/**
 * PropertyRegistry Smart Contract ABI
 * Only includes the functions and events we need for read operations
 */
const PROPERTY_REGISTRY_ABI = [
  // Read functions
  'function getProperty(uint256 id) external view returns (tuple(uint256 id, string name, uint256 value, bool active, address creator, uint256 createdAt, uint256 updatedAt))',
  'function getPropertyBasic(uint256 id) external view returns (string name, uint256 value, bool active)',
  'function isPropertyActive(uint256 id) external view returns (bool)',
  'function getNextPropertyId() external view returns (uint256)',
  'function totalProperties() external view returns (uint256)',
  'function owner() external view returns (address)',

  // Events
  'event PropertyCreated(uint256 indexed id, string indexed name, uint256 value, address indexed creator)',
  'event PropertyUpdated(uint256 indexed id, uint256 value, bool active, address indexed updater)',
];

/**
 * Contract instance cache
 */
const contractCache = new Map<number, Contract>();

/**
 * Get or create a read-only contract instance for the specified chain
 */
export function getReadContract(chainId: number): Contract {
  const cacheKey = chainId;

  if (contractCache.has(cacheKey)) {
    return contractCache.get(cacheKey)!;
  }

  const network = getNetworkConfig(chainId);
  const provider = getProvider(chainId);

  const contract = new Contract(
    network.contractAddress,
    PROPERTY_REGISTRY_ABI,
    provider
  );

  contractCache.set(cacheKey, contract);

  logger.info('Created read contract instance', {
    chainId,
    contractAddress: network.contractAddress,
    network: network.name,
  });

  return contract;
}

/**
 * Get contract info for monitoring
 */
export async function getContractInfo(chainId: number): Promise<{
  nextPropertyId: bigint;
  totalProperties: bigint;
  owner: string;
  contractAddress: string;
}> {
  try {
    const contract = getReadContract(chainId);
    const network = getNetworkConfig(chainId);

    // Type assertion to ensure methods exist
    const typedContract = contract as Contract & {
      getNextPropertyId(): Promise<bigint>;
      totalProperties(): Promise<bigint>;
      owner(): Promise<string>;
    };

    const [nextPropertyId, totalProperties, owner] = await Promise.all([
      typedContract.getNextPropertyId(),
      typedContract.totalProperties(),
      typedContract.owner(),
    ]);

    return {
      nextPropertyId,
      totalProperties,
      owner,
      contractAddress: network.contractAddress,
    };
  } catch (error) {
    logger.error('Failed to get contract info', {
      chainId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Clear contract cache
 */
export function clearContractCache(): void {
  contractCache.clear();
  logger.info('Contract cache cleared');
}

/**
 * Get the contract ABI for external use
 */
export function getContractABI(): string[] {
  return PROPERTY_REGISTRY_ABI;
}

import { useMemo } from 'react';
import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi';
import { parseEther } from 'viem';
import { getContractAddress } from '@/config/networks';
import {
  PROPERTY_REGISTRY_ABI,
  type Property,
  type CreatePropertyForm,
} from '@/types/property';
import { useWallet } from './useWallet';

export const usePropertyContract = () => {
  const { chainId, isOnSupportedChain } = useWallet();

  // Get and validate contract address
  const contractAddress = useMemo(() => {
    if (!chainId) return undefined;

    const address = getContractAddress(chainId);

    // Validate that we have a proper contract address
    if (!address || address === '0x' || address.length !== 42) {
      console.error(
        `Invalid contract address for chain ${chainId}: ${address}`
      );
      return undefined;
    }

    return address;
  }, [chainId]);

  // Write operations
  const {
    writeContract,
    data: writeData,
    isPending: isWritePending,
    error: writeError,
  } = useWriteContract();

  // Transaction confirmation
  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: confirmError,
  } = useWaitForTransactionReceipt({
    hash: writeData,
  });

  // Read a specific property
  const useProperty = (propertyId: bigint | undefined) => {
    return useReadContract({
      address: contractAddress,
      abi: PROPERTY_REGISTRY_ABI,
      functionName: 'getProperty',
      args: propertyId !== undefined ? [propertyId] : undefined,
      query: {
        enabled: Boolean(
          contractAddress && isOnSupportedChain && propertyId !== undefined
        ),
        refetchInterval: 30000, // Refetch every 30 seconds
      },
    });
  };

  // Read next property ID
  const useNextPropertyId = () => {
    return useReadContract({
      address: contractAddress,
      abi: PROPERTY_REGISTRY_ABI,
      functionName: 'getNextPropertyId',
      query: {
        enabled: Boolean(contractAddress && isOnSupportedChain),
        refetchInterval: 30000,
      },
    });
  };

  // Read total properties count
  const useTotalProperties = () => {
    return useReadContract({
      address: contractAddress,
      abi: PROPERTY_REGISTRY_ABI,
      functionName: 'totalProperties',
      query: {
        enabled: Boolean(contractAddress && isOnSupportedChain),
        refetchInterval: 30000,
      },
    });
  };

  // Create a new property
  const createProperty = async (data: CreatePropertyForm) => {
    if (!contractAddress) {
      throw new Error(`Contract address not configured for chain ${chainId}`);
    }

    if (!isOnSupportedChain) {
      throw new Error('Please switch to a supported network');
    }

    try {
      const valueInWei = parseEther(data.value);

      console.log('Creating property with:', {
        contractAddress,
        name: data.name,
        value: valueInWei.toString(),
        chainId,
      });

      writeContract({
        address: contractAddress,
        abi: PROPERTY_REGISTRY_ABI,
        functionName: 'createProperty',
        args: [data.name, valueInWei],
      });
    } catch (error) {
      console.error('Failed to create property:', error);
      throw error;
    }
  };

  // Helper to format property data
  const formatProperty = (
    rawProperty: readonly [
      bigint,
      string,
      bigint,
      boolean,
      `0x${string}`,
      bigint,
      bigint
    ]
  ): Property => {
    return {
      id: rawProperty[0],
      name: rawProperty[1],
      value: rawProperty[2],
      active: rawProperty[3],
      creator: rawProperty[4],
      createdAt: rawProperty[5],
      updatedAt: rawProperty[6],
    };
  };

  return {
    // Contract state
    contractAddress,
    isContractReady: Boolean(contractAddress && isOnSupportedChain),

    // Read hooks
    useProperty,
    useNextPropertyId,
    useTotalProperties,

    // Write operations
    createProperty,
    isWritePending,
    isConfirming,
    isConfirmed,
    writeData, // Transaction hash

    // Errors
    writeError,
    confirmError,

    // Utilities
    formatProperty,
  };
};

import type { Address } from 'viem';

// Property data structure matching smart contract
export interface Property {
  id: bigint;
  name: string;
  value: bigint;
  active: boolean;
  creator: Address;
  createdAt: bigint;
  updatedAt: bigint;
}

// Form data for creating properties
export interface CreatePropertyForm {
  name: string;
  value: string; // String for form input, converted to bigint
}

// Backend event data structure
export interface BlockchainEvent {
  id: string;
  chainId: number;
  txHash: string;
  blockNumber: string;
  logIndex: number;
  eventName: 'PropertyCreated' | 'PropertyUpdated';
  propertyId?: string;
  payload: {
    id?: string;
    name?: string;
    value?: string;
    creator?: string;
    active?: boolean;
    updater?: string;
    updated?: string;
  };
  timestamp: string;
}

// Backend API response format
export interface EventsResponse {
  success: boolean;
  data?: {
    events: BlockchainEvent[];
    total: number;
    limit: number;
    offset: number;
  };
  error?: string;
}

// API query filters
export interface EventFilters {
  chainId?: number;
  propertyId?: string;
  eventName?: 'PropertyCreated' | 'PropertyUpdated';
  limit?: number;
  offset?: number;
}

// Contract ABI types
export const PROPERTY_REGISTRY_ABI = [
  // Read functions
  {
    inputs: [{ internalType: 'uint256', name: 'id', type: 'uint256' }],
    name: 'getProperty',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'id', type: 'uint256' },
          { internalType: 'string', name: 'name', type: 'string' },
          { internalType: 'uint256', name: 'value', type: 'uint256' },
          { internalType: 'bool', name: 'active', type: 'bool' },
          { internalType: 'address', name: 'creator', type: 'address' },
          { internalType: 'uint256', name: 'createdAt', type: 'uint256' },
          { internalType: 'uint256', name: 'updatedAt', type: 'uint256' },
        ],
        internalType: 'struct PropertyRegistry.Property',
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getNextPropertyId',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'totalProperties',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  // Write functions
  {
    inputs: [
      { internalType: 'string', name: '_name', type: 'string' },
      { internalType: 'uint256', name: '_value', type: 'uint256' },
    ],
    name: 'createProperty',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  // Events
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'id', type: 'uint256' },
      { indexed: true, internalType: 'string', name: 'name', type: 'string' },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'value',
        type: 'uint256',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'creator',
        type: 'address',
      },
    ],
    name: 'PropertyCreated',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'uint256', name: 'id', type: 'uint256' },
      {
        indexed: false,
        internalType: 'uint256',
        name: 'value',
        type: 'uint256',
      },
      { indexed: false, internalType: 'bool', name: 'active', type: 'bool' },
      {
        indexed: true,
        internalType: 'address',
        name: 'updater',
        type: 'address',
      },
    ],
    name: 'PropertyUpdated',
    type: 'event',
  },
] as const;

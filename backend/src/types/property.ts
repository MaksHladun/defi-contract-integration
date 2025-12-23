export interface BlockchainEvent {
  id: string;
  chainId: number;
  txHash: string;
  blockNumber: number;
  logIndex: number;
  eventName: string;
  propertyId?: bigint;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export interface EventFilters {
  chainId?: number | undefined;
  propertyId?: string | undefined;
  eventName?: string | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
}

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

export interface ChainInfo {
  chainId: number;
  name: string;
  rpcUrl: string;
  contractAddress: string;
}

export interface NetworkConfig {
  [chainId: number]: {
    name: string;
    rpcUrl: string;
    contractAddress: string;
  };
}

export interface PropertyCreatedEvent {
  id: bigint;
  name: string;
  value: bigint;
  creator: string;
}

export interface PropertyUpdatedEvent {
  id: bigint;
  value: bigint;
  active: boolean;
  updater: string;
}

export interface IndexingState {
  chainId: number;
  contractAddress: string;
  lastBlockNumber: bigint;
  isActive: boolean;
}

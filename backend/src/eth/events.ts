import { Contract } from 'ethers';
import { v4 as uuidv4 } from 'uuid';
import { Prisma } from '@prisma/client';
import { getReadContract } from '@/eth/contract';
import { getNetworkConfig, SUPPORTED_CHAIN_IDS } from '@/config/networks';
import { getCurrentBlockNumber } from '@/eth/provider';
import {
  BlockchainEvent,
  PropertyCreatedEvent,
  PropertyUpdatedEvent,
} from '@/types/property';
import { logger, createLogger } from '@/utils/logger';
import { prisma } from '@/database/prisma';

/**
 * Event listener instances per chain
 */
const eventListeners = new Map<
  number,
  {
    contract: Contract;
    isListening: boolean;
  }
>();

/**
 * Start event listeners for all supported chains
 */
export async function startEventListeners(): Promise<void> {
  logger.info('Starting event listeners for all supported chains', {
    supportedChains: SUPPORTED_CHAIN_IDS,
  });

  // Initialize indexing states for all chains
  await initializeIndexingStates();

  for (const chainId of SUPPORTED_CHAIN_IDS) {
    try {
      await startChainEventListener(chainId);
    } catch (error) {
      logger.error('Failed to start event listener', {
        chainId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      // Continue with other chains even if one fails
    }
  }

  logger.info('Event listeners startup completed');
}

/**
 * Initialize indexing states for all supported chains
 */
async function initializeIndexingStates(): Promise<void> {
  try {
    for (const chainId of SUPPORTED_CHAIN_IDS) {
      const network = getNetworkConfig(chainId);
      const currentBlock = await getCurrentBlockNumber(chainId);

      // Create or update indexing state
      await prisma.indexingState.upsert({
        where: { chainId },
        update: {
          contractAddress: network.contractAddress,
          isActive: true,
        },
        create: {
          chainId,
          contractAddress: network.contractAddress,
          lastBlockNumber: currentBlock,
          isActive: true,
        },
      });

      logger.info('Initialized indexing state', {
        chainId,
        contractAddress: network.contractAddress,
        currentBlock: currentBlock.toString(),
      });
    }
  } catch (error) {
    logger.error('Failed to initialize indexing states', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Start event listener for a specific chain
 */
async function startChainEventListener(chainId: number): Promise<void> {
  try {
    const network = getNetworkConfig(chainId);
    const contract = getReadContract(chainId);

    const chainLogger = createLogger({
      chainId,
      network: network.name,
      contractAddress: contract.target,
    });

    // Check if already listening
    if (eventListeners.has(chainId)) {
      chainLogger.warn('Event listener already exists for this chain');
      return;
    }

    chainLogger.info('Starting event listeners');

    // Listen to PropertyCreated events
    contract.on('PropertyCreated', async (id, name, value, creator, event) => {
      try {
        await handlePropertyCreatedEvent(
          chainId,
          {
            id,
            name,
            value,
            creator,
          },
          event
        );
      } catch (error) {
        chainLogger.error('Error handling PropertyCreated event', {
          error: error instanceof Error ? error.message : 'Unknown error',
          txHash: event.log?.transactionHash,
        });
      }
    });

    // Listen to PropertyUpdated events
    contract.on(
      'PropertyUpdated',
      async (id, value, active, updater, event) => {
        try {
          await handlePropertyUpdatedEvent(
            chainId,
            {
              id,
              value,
              active,
              updater,
            },
            event
          );
        } catch (error) {
          chainLogger.error('Error handling PropertyUpdated event', {
            error: error instanceof Error ? error.message : 'Unknown error',
            txHash: event.log?.transactionHash,
          });
        }
      }
    );

    // Store listener reference
    eventListeners.set(chainId, {
      contract,
      isListening: true,
    });

    chainLogger.info('Event listeners started successfully');
  } catch (error) {
    logger.error('Failed to start chain event listener', {
      chainId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Handle PropertyCreated events
 */
async function handlePropertyCreatedEvent(
  chainId: number,
  eventData: PropertyCreatedEvent,
  eventLog: any
): Promise<void> {
  try {
    const blockchainEvent: Omit<BlockchainEvent, 'id' | 'timestamp'> = {
      chainId,
      txHash: eventLog.log.transactionHash,
      blockNumber: Number(eventLog.log.blockNumber),
      logIndex: eventLog.log.index,
      eventName: 'PropertyCreated',
      propertyId: eventData.id,
      payload: {
        id: eventData.id.toString(),
        name: eventData.name,
        value: eventData.value.toString(),
        creator: eventData.creator,
      },
    };

    // Store event in database with idempotency
    await storeEvent(blockchainEvent);

    // Update indexing state
    await updateLastProcessedBlock(chainId, BigInt(eventLog.log.blockNumber));

    logger.info('PropertyCreated event processed', {
      chainId,
      propertyId: eventData.id.toString(),
      propertyName: eventData.name,
      txHash: eventLog.log.transactionHash,
      blockNumber: eventLog.log.blockNumber,
    });
  } catch (error) {
    logger.error('Failed to handle PropertyCreated event', {
      chainId,
      propertyId: eventData.id.toString(),
      txHash: eventLog.log?.transactionHash,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Handle PropertyUpdated events
 */
async function handlePropertyUpdatedEvent(
  chainId: number,
  eventData: PropertyUpdatedEvent,
  eventLog: any
): Promise<void> {
  try {
    const blockchainEvent: Omit<BlockchainEvent, 'id' | 'timestamp'> = {
      chainId,
      txHash: eventLog.log.transactionHash,
      blockNumber: Number(eventLog.log.blockNumber),
      logIndex: eventLog.log.index,
      eventName: 'PropertyUpdated',
      propertyId: eventData.id,
      payload: {
        id: eventData.id.toString(),
        value: eventData.value.toString(),
        active: eventData.active,
        updater: eventData.updater,
      },
    };

    // Store event in database with idempotency
    await storeEvent(blockchainEvent);

    // Update indexing state
    await updateLastProcessedBlock(chainId, BigInt(eventLog.log.blockNumber));

    logger.info('PropertyUpdated event processed', {
      chainId,
      propertyId: eventData.id.toString(),
      newValue: eventData.value.toString(),
      isActive: eventData.active,
      txHash: eventLog.log.transactionHash,
      blockNumber: eventLog.log.blockNumber,
    });
  } catch (error) {
    logger.error('Failed to handle PropertyUpdated event', {
      chainId,
      propertyId: eventData.id.toString(),
      txHash: eventLog.log?.transactionHash,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Store event in database with idempotency check
 */
async function storeEvent(
  eventData: Omit<BlockchainEvent, 'id' | 'timestamp'>
): Promise<void> {
  try {
    await prisma.event.upsert({
      where: {
        chainId_txHash_logIndex: {
          chainId: eventData.chainId,
          txHash: eventData.txHash,
          logIndex: eventData.logIndex,
        },
      },
      update: {
        // Update payload in case of reprocessing
        payload: eventData.payload as Prisma.InputJsonValue,
      },
      create: {
        id: uuidv4(),
        chainId: eventData.chainId,
        txHash: eventData.txHash,
        blockNumber: eventData.blockNumber,
        logIndex: eventData.logIndex,
        eventName: eventData.eventName,
        propertyId: eventData.propertyId ?? null,
        payload: eventData.payload as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    logger.error('Failed to store event', {
      chainId: eventData.chainId,
      txHash: eventData.txHash,
      eventName: eventData.eventName,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

/**
 * Update last processed block for a chain
 */
async function updateLastProcessedBlock(
  chainId: number,
  blockNumber: bigint
): Promise<void> {
  try {
    await prisma.indexingState.update({
      where: { chainId },
      data: { lastBlockNumber: blockNumber },
    });
  } catch (error) {
    logger.error('Failed to update last processed block', {
      chainId,
      blockNumber: blockNumber.toString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Stop event listeners for all chains
 */
export async function stopEventListeners(): Promise<void> {
  logger.info('Stopping all event listeners');

  for (const [chainId, listener] of eventListeners) {
    try {
      if (listener.isListening) {
        listener.contract.removeAllListeners();

        // Mark as inactive in database
        await prisma.indexingState.update({
          where: { chainId },
          data: { isActive: false },
        });

        logger.info('Stopped event listener', { chainId });
      }
    } catch (error) {
      logger.error('Error stopping event listener', {
        chainId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  eventListeners.clear();
  logger.info('All event listeners stopped');
}

/**
 * Get event listener status
 */
export function getEventListenerStatus(): Record<number, boolean> {
  const status: Record<number, boolean> = {};

  for (const [chainId, listener] of eventListeners) {
    status[chainId] = listener.isListening;
  }

  return status;
}

/**
 * Get indexing states from database
 */
export async function getIndexingStates(): Promise<any[]> {
  try {
    return await prisma.indexingState.findMany({
      orderBy: { chainId: 'asc' },
    });
  } catch (error) {
    logger.error('Failed to get indexing states', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  }
}

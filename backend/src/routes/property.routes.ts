import { Router, Request, Response } from 'express';
import {
  EventFilters,
  EventsResponse,
  BlockchainEvent,
} from '@/types/property';
import { validateChainId } from '@/utils/validateChain';
import { getNetworkName } from '@/config/networks';
import { getContractInfo } from '@/eth/contract';
import { getEventListenerStatus, getIndexingStates } from '@/eth/events';
import { prisma } from '@/database/prisma';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/events
 * Query indexed blockchain events with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Extract and validate query parameters
    const filters: EventFilters = {
      chainId: req.query.chainId ? Number(req.query.chainId) : undefined,
      propertyId: req.query.propertyId as string,
      eventName: req.query.eventName as string,
      limit: req.query.limit ? Math.min(Number(req.query.limit), 1000) : 100,
      offset: req.query.offset ? Number(req.query.offset) : 0,
    };

    // Validate chainId if provided
    if (filters.chainId !== undefined) {
      validateChainId(filters.chainId);
    }

    // Validate eventName if provided
    if (
      filters.eventName &&
      !['PropertyCreated', 'PropertyUpdated'].includes(filters.eventName)
    ) {
      throw new Error(
        'Invalid event name. Must be PropertyCreated or PropertyUpdated'
      );
    }

    logger.info('Events query request', {
      filters,
      ip: req.ip,
    });

    // Build Prisma where clause
    const whereClause: any = {};

    if (filters.chainId !== undefined) {
      whereClause.chainId = filters.chainId;
    }

    if (filters.propertyId) {
      whereClause.propertyId = BigInt(filters.propertyId);
    }

    if (filters.eventName) {
      whereClause.eventName = filters.eventName;
    }

    // Query events from database
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where: whereClause,
        orderBy: [{ blockNumber: 'desc' }, { logIndex: 'desc' }],
        take: filters.limit!,
        skip: filters.offset!,
      }),
      prisma.event.count({
        where: whereClause,
      }),
    ]);

    // Transform events to response format
    const transformedEvents: BlockchainEvent[] = events.map((event) => {
      const transformed: BlockchainEvent = {
        id: event.id,
        chainId: event.chainId,
        txHash: event.txHash,
        blockNumber: Number(event.blockNumber),
        logIndex: event.logIndex,
        eventName: event.eventName,
        payload: event.payload as Record<string, unknown>,
        timestamp: event.timestamp,
      };

      // Only add propertyId if it's not null and convert BigInt to string
      if (event.propertyId !== null) {
        transformed.propertyId = event.propertyId.toString();
      }

      return transformed;
    });

    const response: EventsResponse = {
      success: true,
      data: {
        events: transformedEvents,
        total,
        limit: filters.limit!,
        offset: filters.offset!,
      },
    };

    logger.info('Events query successful', {
      totalEvents: total,
      returnedEvents: events.length,
      filters,
    });

    res.json(response);
  } catch (error) {
    logger.error('Events query failed', {
      query: req.query,
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip,
    });

    const response: EventsResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };

    res.status(400).json(response);
  }
});

/**
 * GET /api/events/stats
 * Get event statistics
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    logger.info('Event stats request', { ip: req.ip });

    // Get event counts by chain
    const eventsByChain = await prisma.event.groupBy({
      by: ['chainId'],
      _count: {
        id: true,
      },
      orderBy: {
        chainId: 'asc',
      },
    });

    // Get event counts by type
    const eventsByType = await prisma.event.groupBy({
      by: ['eventName'],
      _count: {
        id: true,
      },
      orderBy: {
        eventName: 'asc',
      },
    });

    // Get recent events count (last 24 hours)
    const recentEventsCount = await prisma.event.count({
      where: {
        timestamp: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    });

    const response = {
      success: true,
      data: {
        totalEvents: eventsByChain.reduce(
          (sum, chain) => sum + chain._count.id,
          0
        ),
        eventsByChain: eventsByChain.map((item) => ({
          chainId: item.chainId,
          network: getNetworkName(item.chainId),
          count: item._count.id,
        })),
        eventsByType: eventsByType.map((item) => ({
          eventName: item.eventName,
          count: item._count.id,
        })),
        recentEvents24h: recentEventsCount,
      },
    };

    logger.info('Event stats retrieved successfully');
    res.json(response);
  } catch (error) {
    logger.error('Event stats request failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve event statistics',
    });
  }
});

/**
 * GET /api/events/indexing
 * Get indexing status for all chains
 */
router.get('/indexing', async (req: Request, res: Response) => {
  try {
    logger.info('Indexing status request', { ip: req.ip });

    const [indexingStates, listenerStatus] = await Promise.all([
      getIndexingStates(),
      Promise.resolve(getEventListenerStatus()),
    ]);

    const response = {
      success: true,
      data: {
        chains: indexingStates.map((state) => ({
          chainId: state.chainId,
          network: getNetworkName(state.chainId),
          contractAddress: state.contractAddress,
          lastBlockNumber: state.lastBlockNumber.toString(),
          isActive: state.isActive,
          isListening: listenerStatus[state.chainId] || false,
          lastUpdated: state.updatedAt,
        })),
        summary: {
          totalChains: indexingStates.length,
          activeChains: indexingStates.filter((state) => state.isActive).length,
          listeningChains: Object.values(listenerStatus).filter(Boolean).length,
        },
      },
    };

    logger.info('Indexing status retrieved successfully');
    res.json(response);
  } catch (error) {
    logger.error('Indexing status request failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve indexing status',
    });
  }
});

/**
 * GET /api/events/contract/:chainId
 * Get contract information for a specific chain
 */
router.get('/contract/:chainId', async (req: Request, res: Response) => {
  try {
    const chainId = validateChainId(req.params.chainId);

    logger.info('Contract info request', {
      chainId,
      network: getNetworkName(chainId),
      ip: req.ip,
    });

    const info = await getContractInfo(chainId);

    const response = {
      success: true,
      data: {
        chainId,
        network: getNetworkName(chainId),
        contractAddress: info.contractAddress,
        nextPropertyId: info.nextPropertyId.toString(),
        totalProperties: info.totalProperties.toString(),
        owner: info.owner,
      },
    };

    logger.info('Contract info retrieved', {
      chainId,
      nextPropertyId: info.nextPropertyId.toString(),
      totalProperties: info.totalProperties.toString(),
    });

    res.json(response);
  } catch (error) {
    logger.error('Contract info request failed', {
      chainId: req.params.chainId,
      error: error instanceof Error ? error.message : 'Unknown error',
      ip: req.ip,
    });

    const response = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };

    res.status(400).json(response);
  }
});

export default router;

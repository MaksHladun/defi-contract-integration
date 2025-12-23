import dotenv from 'dotenv';
import { createApp, startServer } from '@/server';
import { startEventListeners, stopEventListeners } from '@/eth/events';
import { testProviderConnection } from '@/eth/provider';
import { testDatabaseConnection, disconnectDatabase } from '@/database/prisma';
import { logger } from '@/utils/logger';

// Load environment variables
dotenv.config();

/**
 * Initialize and start the event indexer backend
 */
async function main(): Promise<void> {
  try {
    logger.info('Starting Property Registry Event Indexer', {
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
    });

    // Validate environment configuration
    logger.info('Validating environment configuration...');

    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required');
    }

    logger.info('Environment configuration validated');

    // Test database connection
    logger.info('Testing database connection...');
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      throw new Error('Failed to connect to database');
    }
    logger.info('Database connection successful');

    // Test provider connections
    logger.info('Testing provider connections...');
    const { SUPPORTED_CHAIN_IDS } = require('@/config/networks');

    const connectionTests = await Promise.allSettled(
      SUPPORTED_CHAIN_IDS.map((chainId: number) =>
        testProviderConnection(chainId)
      )
    );

    const failedConnections = connectionTests.filter(
      (result) => result.status === 'rejected' || !result.value
    );

    if (failedConnections.length > 0) {
      logger.warn('Some provider connections failed', {
        failed: failedConnections.length,
        total: SUPPORTED_CHAIN_IDS.length,
      });
      // Continue anyway - connections might recover
    } else {
      logger.info('All provider connections successful');
    }

    // Create Express app
    logger.info('Creating Express application...');
    const app = createApp();

    // Start event listeners
    logger.info('Starting blockchain event listeners...');
    await startEventListeners();

    // Start HTTP server
    logger.info('Starting HTTP server...');
    await startServer(app);

    logger.info('🚀 Property Registry Event Indexer started successfully');

    // Setup graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);

      try {
        logger.info('Stopping event listeners...');
        await stopEventListeners();

        logger.info('Disconnecting from database...');
        await disconnectDatabase();

        logger.info('Shutdown completed');
        process.exit(0);
      } catch (error) {
        logger.error('Error during shutdown', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start application', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });
    process.exit(1);
  }
}

// Start the application
main().catch((error) => {
  console.error('Unhandled error during startup:', error);
  process.exit(1);
});

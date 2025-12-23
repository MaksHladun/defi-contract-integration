import React, { useState } from 'react';
import { formatEther } from 'viem';
import { useQuery } from '@tanstack/react-query';
import { useWallet } from '@/hooks/useWallet';
import { backendService } from '@/services/backend';
import { getExplorerUrl } from '@/config/networks';
import type { BlockchainEvent } from '@/types/property';

const EventHistory: React.FC = () => {
  const { chainId, isOnSupportedChain } = useWallet();

  const [filter, setFilter] = useState<
    'all' | 'PropertyCreated' | 'PropertyUpdated'
  >('all');
  const [propertyIdFilter, setPropertyIdFilter] = useState('');

  const {
    data: events = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['events', chainId, filter, propertyIdFilter.trim()],
    queryFn: async (): Promise<BlockchainEvent[]> => {
      if (!chainId || !isOnSupportedChain) {
        return [];
      }

      const eventData = await backendService.getEvents({
        chainId,
        eventName: filter === 'all' ? undefined : filter,
        propertyId: propertyIdFilter.trim() || undefined,
        limit: 100,
      });

      console.log('🔍 Raw eventData:', eventData);

      // Clean and validate event data to prevent object rendering issues
      const cleanedEvents = eventData.map(
        (event: any): BlockchainEvent => ({
          ...event,
          id: String(event.id),
          chainId: Number(event.chainId),
          txHash: String(event.txHash),
          blockNumber: String(event.blockNumber),
          logIndex: Number(event.logIndex),
          eventName: event.eventName as 'PropertyCreated' | 'PropertyUpdated',
          propertyId: event.propertyId ? String(event.propertyId) : undefined,
          timestamp: String(event.timestamp),
          payload: event.payload
            ? {
                ...event.payload,
                name: event.payload.name
                  ? typeof event.payload.name === 'object'
                    ? JSON.stringify(event.payload.name)
                    : String(event.payload.name)
                  : undefined,
                value: event.payload.value
                  ? typeof event.payload.value === 'object'
                    ? JSON.stringify(event.payload.value)
                    : String(event.payload.value)
                  : undefined,
                creator: event.payload.creator
                  ? typeof event.payload.creator === 'object'
                    ? JSON.stringify(event.payload.creator)
                    : String(event.payload.creator)
                  : undefined,
                updater: event.payload.updater
                  ? typeof event.payload.updater === 'object'
                    ? JSON.stringify(event.payload.updater)
                    : String(event.payload.updater)
                  : undefined,
                updated: event.payload.updated
                  ? typeof event.payload.updated === 'object'
                    ? JSON.stringify(event.payload.updated)
                    : String(event.payload.updated)
                  : undefined,
                active: event.payload.active,
              }
            : {},
        })
      );

      console.log('✅ Cleaned events:', cleanedEvents);
      return cleanedEvents;
    },
    enabled: !!(chainId && isOnSupportedChain),
    refetchInterval: 2000, // Refetch every 2 seconds
    staleTime: 1000, // Consider data stale after 1 second
  });

  const formatAddress = (address: string) => {
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getEventIcon = (eventName: string) => {
    switch (eventName) {
      case 'PropertyCreated':
        return '➕'; // Plus sign
      case 'PropertyUpdated':
        return '✏️'; // Pencil
      default:
        return '📄'; // Document
    }
  };

  const getEventColor = (eventName: string) => {
    switch (eventName) {
      case 'PropertyCreated':
        return 'event-created';
      case 'PropertyUpdated':
        return 'event-updated';
      default:
        return 'event-default';
    }
  };

  return (
    <div className="event-history-section">
      <h3>Event History</h3>

      {/* Backend Status */}

      {/* Filters */}
      {isOnSupportedChain && (
        <div className="filters">
          <div className="filter-group">
            <label htmlFor="eventFilter">Event Type:</label>
            <select
              id="eventFilter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
            >
              <option value="all">All Events</option>
              <option value="PropertyCreated">Property Created</option>
              <option value="PropertyUpdated">Property Updated</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="propertyFilter">Property ID:</label>
            <input
              type="text"
              id="propertyFilter"
              value={propertyIdFilter}
              onChange={(e) => setPropertyIdFilter(e.target.value)}
              placeholder="Filter by property ID"
            />
          </div>

          <button
            onClick={() => refetch()}
            className="btn btn-secondary"
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : '↻ Refresh'}
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="loading-message">
          Loading events from blockchain indexer...
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="error-message">
          Failed to load events:{' '}
          {error instanceof Error ? error.message : 'Unknown error'}
        </div>
      )}

      {/* Events List */}
      {!isLoading && !error && events.length > 0 && (
        <div className="events-list">
          {events.map((event) => {
            const explorerUrl = getExplorerUrl(event.chainId, event.txHash);

            return (
              <div
                key={event.id}
                className={`event-card ${getEventColor(event.eventName)}`}
              >
                <div className="event-header">
                  <div className="event-title">
                    <span className="event-icon">
                      {getEventIcon(event.eventName)}
                    </span>
                    <span className="event-name">{event.eventName}</span>
                    {event.propertyId && (
                      <span className="property-id">
                        ID: {String(event.propertyId)}
                      </span>
                    )}
                  </div>
                  <div className="event-time">
                    {formatTimestamp(event.timestamp)}
                  </div>
                </div>

                <div className="event-details">
                  {event.eventName === 'PropertyCreated' && (
                    <>
                      <div className="detail-row">
                        <span className="label">Value:</span>
                        <span className="value">
                          {event.payload.value
                            ? `${formatEther(
                                BigInt(String(event.payload.value))
                              )} ETH`
                            : 'N/A'}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="label">Creator:</span>
                        <span className="value">
                          {event.payload.creator
                            ? formatAddress(String(event.payload.creator))
                            : 'N/A'}
                        </span>
                      </div>
                    </>
                  )}

                  {event.eventName === 'PropertyUpdated' && (
                    <>
                      <div className="detail-row">
                        <span className="label">New Value:</span>
                        <span className="value">
                          {event.payload.value
                            ? `${formatEther(
                                BigInt(String(event.payload.value))
                              )} ETH`
                            : 'N/A'}
                        </span>
                      </div>

                      <div className="detail-row">
                        <span className="label">Active:</span>
                        <span className="value">
                          {event.payload.active !== undefined
                            ? event.payload.active
                              ? 'Yes'
                              : 'No'
                            : 'N/A'}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="label">Updater:</span>
                        <span className="value">
                          {event.payload.updater
                            ? formatAddress(event.payload.updater)
                            : 'N/A'}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="event-footer">
                  <div className="tx-info">
                    <span className="tx-label">Block:</span>
                    <span className="tx-value">{event.blockNumber}</span>
                  </div>
                  {explorerUrl && (
                    <a
                      href={explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="explorer-link"
                    >
                      View Transaction
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* No Data State */}
      {!isLoading && !error && events.length === 0 && isOnSupportedChain && (
        <div className="no-data-message">
          No events found for the current filters.
        </div>
      )}

      {/* Connection Instructions */}
      {!isOnSupportedChain && (
        <div className="warning-message">
          Please switch to a supported network to view event history.
        </div>
      )}
    </div>
  );
};

export default EventHistory;

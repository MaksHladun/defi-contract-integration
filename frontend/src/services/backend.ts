import type {
  EventsResponse,
  EventFilters,
  BlockchainEvent,
} from '@/types/property';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

class BackendService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /**
   * Fetch events from the backend with optional filters
   */
  async getEvents(filters: EventFilters = {}): Promise<BlockchainEvent[]> {
    try {
      const params = new URLSearchParams();

      if (filters.chainId) {
        params.append('chainId', filters.chainId.toString());
      }
      if (filters.propertyId) {
        params.append('propertyId', filters.propertyId);
      }
      if (filters.eventName) {
        params.append('eventName', filters.eventName);
      }
      if (filters.limit) {
        params.append('limit', filters.limit.toString());
      }
      if (filters.offset) {
        params.append('offset', filters.offset.toString());
      }

      const url = `${this.baseUrl}/api/events${
        params.toString() ? `?${params.toString()}` : ''
      }`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: EventsResponse = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch events');
      }

      return data.data?.events || [];
    } catch (error) {
      console.error('Failed to fetch events from backend:', error);
      throw error;
    }
  }

  /**
   * Get events for a specific property
   */
  async getPropertyEvents(
    chainId: number,
    propertyId: string
  ): Promise<BlockchainEvent[]> {
    return this.getEvents({
      chainId,
      propertyId,
      limit: 100,
    });
  }

  /**
   * Get recent events for a specific chain
   */
  async getChainEvents(
    chainId: number,
    limit: number = 50
  ): Promise<BlockchainEvent[]> {
    return this.getEvents({
      chainId,
      limit,
    });
  }

  /**
   * Get event statistics from backend
   */
  async getEventStats() {
    try {
      const response = await fetch(`${this.baseUrl}/api/events/stats`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.success ? data.data : null;
    } catch (error) {
      console.error('Failed to fetch event stats:', error);
      return null;
    }
  }

  /**
   * Health check for backend service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.ok;
    } catch (error) {
      console.error('Backend health check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const backendService = new BackendService(BACKEND_URL);

// Export class for testing or custom instances
export { BackendService };

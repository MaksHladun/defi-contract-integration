import React, { useState } from 'react';
import { formatEther } from 'viem';
import { useWallet } from '@/hooks/useWallet';
import { usePropertyContract } from '@/hooks/usePropertyContract';
import type { Property } from '@/types/property';

const PropertyDetails: React.FC = () => {
  const { isConnected, isOnSupportedChain } = useWallet();
  const { useProperty, isContractReady } = usePropertyContract();

  const [propertyId, setPropertyId] = useState<string>('1');
  const [searchId, setSearchId] = useState<bigint | undefined>(BigInt(1));

  // Fetch property data
  const {
    data: propertyData,
    isLoading,
    error,
    refetch,
  } = useProperty(searchId);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const id = propertyId.trim();
    if (id && !isNaN(Number(id)) && Number(id) > 0) {
      setSearchId(BigInt(id));
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  const formatTimestamp = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleString();
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 8)}...${address.slice(-6)}`;
  };

  let property: Property | null = null;
  if (propertyData) {
    // propertyData is already formatted by wagmi based on ABI
    property = propertyData as Property;
  }

  return (
    <div className="property-details-section">
      <h3>Property Details</h3>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="search-form">
        <div className="form-group">
          <label htmlFor="propertyId">Property ID:</label>
          <div className="search-input-group">
            <input
              type="number"
              id="propertyId"
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              placeholder="Enter property ID"
              min="1"
            />
            <button
              type="submit"
              disabled={!isContractReady}
              className="btn btn-primary"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={!isContractReady || !searchId}
              className="btn btn-secondary"
            >
              ↻ Refresh
            </button>
          </div>
        </div>
      </form>

      {isLoading && (
        <div className="loading-message">Loading property details...</div>
      )}

      {error && (
        <div className="error-message">
          Failed to load property: {String(error?.message || error)}
        </div>
      )}

      {property &&
        !!property.name &&
        property.name !== '' &&
        !isLoading &&
        !error && (
          <div className="property-data">
            <div className="property-card">
              <div className="property-header">
                <h4>{property.name}</h4>
                <div
                  className={`status-badge ${
                    property.active ? 'active' : 'inactive'
                  }`}
                >
                  {property.active ? 'Active' : 'Inactive'}
                </div>
              </div>

              <div className="property-details">
                <div className="detail-row">
                  <span className="label">ID:</span>
                  <span className="value">
                    {property?.id?.toString() || 'N/A'}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="label">Value:</span>
                  <span className="value">
                    {property?.value ? formatEther(property.value) : '0'} ETH
                  </span>
                </div>

                <div className="detail-row">
                  <span className="label">Creator:</span>
                  <span className="value address" title={property?.creator}>
                    {property?.creator
                      ? formatAddress(property.creator)
                      : 'N/A'}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="label">Created:</span>
                  <span className="value">
                    {property?.createdAt
                      ? formatTimestamp(property.createdAt)
                      : 'N/A'}
                  </span>
                </div>

                <div className="detail-row">
                  <span className="label">Updated:</span>
                  <span className="value">
                    {property?.updatedAt
                      ? formatTimestamp(property.updatedAt)
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

      {!isLoading &&
        !error &&
        !!searchId &&
        (!property || !property.name || property.name === '') && (
          <div className="no-data-message">
            No property found with ID {searchId.toString()}. This property may
            not exist or may not be initialized.
          </div>
        )}

      {!isConnected && (
        <div className="info-message">
          Please connect your wallet to view property details.
        </div>
      )}
      {isConnected && !isOnSupportedChain && (
        <div className="warning-message">
          Please switch to a supported network to view property details.
        </div>
      )}
    </div>
  );
};

export default PropertyDetails;

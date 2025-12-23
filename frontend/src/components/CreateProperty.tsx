import React, { useState } from 'react';
import { useWallet } from '@/hooks/useWallet';
import { usePropertyContract } from '@/hooks/usePropertyContract';
import { getExplorerUrl } from '@/config/networks';
import type { CreatePropertyForm } from '@/types/property';

const CreateProperty: React.FC = () => {
  const { isConnected, chainId, isOnSupportedChain } = useWallet();
  const {
    createProperty,
    isWritePending,
    isConfirming,
    isConfirmed,
    writeData,
    writeError,
    confirmError,
    useNextPropertyId,
    useTotalProperties,
  } = usePropertyContract();

  const [formData, setFormData] = useState<CreatePropertyForm>({
    name: '',
    value: '1.0',
  });
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);

  // Fetch contract stats
  const { data: nextPropertyId } = useNextPropertyId();
  const { data: totalProperties } = useTotalProperties();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert('Please enter a property name');
      return;
    }

    if (parseFloat(formData.value) <= 0) {
      alert('Please enter a valid property value');
      return;
    }

    try {
      await createProperty(formData);
      setLastTxHash(writeData || null);
    } catch (error) {
      console.error('Failed to create property:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  React.useEffect(() => {
    if (writeData) {
      setLastTxHash(writeData);
    }
  }, [writeData]);

  React.useEffect(() => {
    if (isConfirmed) {
      // Reset form on successful confirmation
      setFormData({
        name: '',
        value: '1.0',
      });
    }
  }, [isConfirmed]);

  const isFormDisabled =
    !isConnected || !isOnSupportedChain || isWritePending || isConfirming;
  const explorerUrl =
    lastTxHash && chainId ? getExplorerUrl(chainId, lastTxHash) : null;

  return (
    <div className="create-property-section">
      <h3>Create Property</h3>

      {/* Contract Stats */}
      <div className="contract-stats">
        <div className="stat">
          <span className="label">Total Properties:</span>
          <span className="value">{totalProperties?.toString() || '0'}</span>
        </div>
        <div className="stat">
          <span className="label">Next Property ID:</span>
          <span className="value">{nextPropertyId?.toString() || '1'}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="create-form">
        <div className="form-group">
          <label htmlFor="name">Property Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            disabled={isFormDisabled}
            placeholder="Enter property name"
            maxLength={100}
          />
        </div>

        <div className="form-group">
          <label htmlFor="value">Property Value (ETH):</label>
          <input
            type="number"
            id="value"
            name="value"
            value={formData.value}
            onChange={handleInputChange}
            disabled={isFormDisabled}
            placeholder="1.0"
            min="0"
            step="0.001"
          />
        </div>

        <button
          type="submit"
          disabled={isFormDisabled}
          className="btn btn-primary"
        >
          {isWritePending
            ? 'Confirming in Wallet...'
            : isConfirming
            ? 'Processing Transaction...'
            : 'Create Property'}
        </button>
      </form>

      {/* Transaction Status */}
      {lastTxHash && (
        <div className="transaction-status">
          <div className={`status ${isConfirmed ? 'success' : 'pending'}`}>
            {isConfirmed
              ? '✅ Transaction Confirmed'
              : '⏳ Transaction Pending'}
          </div>
          {explorerUrl && (
            <a
              href={explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="explorer-link"
            >
              View on Explorer
            </a>
          )}
        </div>
      )}

      {/* Errors */}
      {writeError && (
        <div className="error-message">
          Transaction failed: {writeError.message}
        </div>
      )}
      {confirmError && (
        <div className="error-message">
          Confirmation failed: {confirmError.message}
        </div>
      )}

      {/* Instructions */}
      {!isConnected && (
        <div className="info-message">
          Please connect your wallet to create properties.
        </div>
      )}
      {isConnected && !isOnSupportedChain && (
        <div className="warning-message">
          Please switch to a supported network to create properties.
        </div>
      )}
    </div>
  );
};

export default CreateProperty;

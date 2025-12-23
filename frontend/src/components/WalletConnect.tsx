import React from 'react';
import { useBalance } from 'wagmi';
import { formatEther } from 'viem';
import { useWallet } from '@/hooks/useWallet';
import { useQueryClient } from '@tanstack/react-query';

const WalletConnect: React.FC = () => {
  const queryClient = useQueryClient();

  const {
    address,
    isConnected,
    isConnecting,
    connectWallet,
    disconnectWallet,
    connectError,
    chainId,
    currentNetwork,
    isOnSupportedChain,
  } = useWallet();

  // Get user's balance
  const {
    data: balance,
    isLoading: isBalanceLoading,
    isError: isBalanceError,
  } = useBalance({
    address: address,
    query: {
      enabled: Boolean(address && isConnected),
    },
  });

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatBalance = (balanceValue: bigint | undefined) => {
    if (!balanceValue) return '0.00';
    const etherValue = formatEther(balanceValue);
    return parseFloat(etherValue).toFixed(4);
  };

  const refreshBalance = async () => {
    if (address && isConnected) {
      await queryClient.invalidateQueries({
        queryKey: ['balance', { address, chainId }],
      });
    }
  };

  if (isConnected && address) {
    return (
      <div className="wallet-section">
        <div className="wallet-info">
          <div className="status-indicator connected"></div>
          <div className="wallet-details">
            <div className="address-line">
              <span className="label">Address:</span>
              <span className="address">{formatAddress(address)}</span>
            </div>
            <div className="balance-line">
              <span className="label">Balance:</span>
              <span className="balance">
                {isBalanceLoading ? (
                  'Loading...'
                ) : isBalanceError ? (
                  <span style={{ color: '#ef4444' }}>
                    Error loading balance
                    <button
                      onClick={refreshBalance}
                      style={{ marginLeft: '8px', fontSize: '12px' }}
                    >
                      ↻ Refresh
                    </button>
                  </span>
                ) : balance ? (
                  <>
                    {formatBalance(balance.value)} {balance.symbol}
                    <button
                      onClick={refreshBalance}
                      style={{ marginLeft: '8px', fontSize: '12px' }}
                    >
                      ↻
                    </button>
                  </>
                ) : (
                  '0.00 ETH'
                )}
              </span>
            </div>
            <div className="network-line">
              <span className="label">Network:</span>
              <span
                className={`network ${
                  isOnSupportedChain ? 'supported' : 'unsupported'
                }`}
              >
                {currentNetwork
                  ? currentNetwork.chain.name
                  : chainId
                  ? `Chain ${chainId}`
                  : 'Unknown'}
                {!isOnSupportedChain && chainId && (
                  <span style={{ color: '#ef4444', marginLeft: '8px' }}>
                    (Please switch to Sepolia)
                  </span>
                )}
              </span>
            </div>
          </div>
          <button onClick={disconnectWallet} className="btn btn-secondary">
            Disconnect
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wallet-section">
      <div className="wallet-info">
        <div className="status-indicator disconnected"></div>
        <span className="status-text">Wallet not connected</span>
        <button
          onClick={connectWallet}
          disabled={isConnecting}
          className="btn btn-primary"
        >
          {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
        </button>
      </div>
      {connectError && (
        <div className="error-message">
          Connection failed: {connectError.message}
        </div>
      )}
    </div>
  );
};

export default WalletConnect;

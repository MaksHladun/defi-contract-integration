import { useAccount, useConnect, useDisconnect, useChainId } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { isChainSupported, getNetworkConfig } from '@/config/networks';

export const useWallet = () => {
  const { address, isConnected, isConnecting } = useAccount();
  const {
    connect,
    error: connectError,
    isPending: isConnectPending,
  } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();

  const connectWallet = async () => {
    try {
      connect({ connector: injected({ target: 'metaMask' }) });
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    }
  };

  const disconnectWallet = () => {
    disconnect();
  };

  const currentNetwork = chainId ? getNetworkConfig(chainId) : undefined;
  const isOnSupportedChain = chainId ? isChainSupported(chainId) : false;

  return {
    // Connection state
    address,
    isConnected,
    isConnecting: isConnecting || isConnectPending,

    // Chain state
    chainId,
    currentNetwork,
    isOnSupportedChain,

    // Actions
    connectWallet,
    disconnectWallet,

    // Errors
    connectError,
  };
};

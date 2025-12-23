import React from 'react';
import { useWallet } from '@/hooks/useWallet';
import WalletConnect from '@/components/WalletConnect';
import CreateProperty from '@/components/CreateProperty';
import PropertyDetails from '@/components/PropertyDetails';
import EventHistory from '@/components/EventHistory';
import './App.css';

const App: React.FC = () => {
  const { isConnected, address, chainId } = useWallet();

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1>PropertyRegistry dApp</h1>
          <div className="header-subtitle">
            Web3 Property Management with wagmi & viem
          </div>
        </div>

        {/* Connection Status */}
        <div className="connection-info">
          {isConnected && address && (
            <div className="connection-status">
              <div className="status-indicator connected"></div>
              <div className="connection-details">
                <div className="connected-address">
                  {address.slice(0, 8)}...{address.slice(-6)}
                </div>
                {chainId && (
                  <div className="connected-chain">Chain ID: {chainId}</div>
                )}
              </div>
            </div>
          )}
          {!isConnected && (
            <div className="connection-status">
              <div className="status-indicator disconnected"></div>
              <div className="connection-details">
                <div className="disconnected-text">Not Connected</div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main">
        {/* Wallet Connection Section */}
        <section className="wallet-section">
          <div className="section-container">
            <WalletConnect />
          </div>
        </section>

        {/* Application Features */}
        {isConnected ? (
          <div className="features-grid">
            {/* Write Operations */}
            <section className="feature-section write-operations">
              <div className="section-header">
                <h2>📝 Write Operations</h2>
                <p>Direct wallet transactions for property creation</p>
              </div>
              <div className="section-container">
                <CreateProperty />
              </div>
            </section>

            {/* Read Operations */}
            <section className="feature-section read-operations">
              <div className="section-header">
                <h2>🔍 Read Operations</h2>
                <p>Query property data directly from blockchain</p>
              </div>
              <div className="section-container">
                <PropertyDetails />
              </div>
            </section>

            {/* Event History */}
            <section className="feature-section event-history">
              <div className="section-header">
                <h2>📈 Event History</h2>
                <p>Indexed blockchain events from backend service</p>
              </div>
              <div className="section-container">
                <EventHistory />
              </div>
            </section>
          </div>
        ) : (
          <section className="welcome-section">
            <div className="welcome-content">
              <div className="welcome-icon">🏠</div>
              <h2>Welcome to PropertyRegistry</h2>
              <p className="welcome-description">
                A production-ready Web3 application built with wagmi that
                demonstrates:
              </p>
              <ul className="feature-list">
                <li>🔗 Wallet-based smart contract interactions</li>
                <li>📊 Backend-powered event indexing</li>
                <li>🛡️ Clean Web3 architecture with proper separation</li>
              </ul>
              <div className="welcome-cta">
                <p>Connect your wallet to get started!</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;

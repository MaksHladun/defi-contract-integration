/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
  VITE_BACKEND_URL: string;
  VITE_CONTRACT_ADDRESS_SEPOLIA: string;
  VITE_RPC_URL_SEPOLIA: string;
  VITE_CONTRACT_ADDRESS_ARBITRUM_SEPOLIA: string;
  VITE_RPC_URL_ARBITRUM_SEPOLIA: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

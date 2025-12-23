import { SUPPORTED_CHAIN_IDS, getNetworkName } from '@/config/networks';

/**
 * Validates that a chain ID is supported by the backend
 */
export function validateChainId(chainId: unknown): number {
  // Type validation
  if (typeof chainId !== 'number' && typeof chainId !== 'string') {
    throw new Error('Chain ID must be a number or numeric string');
  }

  // Convert to number if string
  const numericChainId = typeof chainId === 'string' ? parseInt(chainId, 10) : chainId;

  // Check if valid number
  if (isNaN(numericChainId) || !isFinite(numericChainId)) {
    throw new Error('Invalid chain ID format');
  }

  // Check if positive integer
  if (numericChainId <= 0 || !Number.isInteger(numericChainId)) {
    throw new Error('Chain ID must be a positive integer');
  }

  // Check if supported
  if (!SUPPORTED_CHAIN_IDS.includes(numericChainId)) {
    throw new Error(
      `Unsupported chain ID: ${numericChainId}. ` +
      `Supported chains: ${SUPPORTED_CHAIN_IDS.map(id => `${getNetworkName(id)} (${id})`).join(', ')}`
    );
  }

  return numericChainId;
}

/**
 * Validates Ethereum address format
 */
export function validateEthereumAddress(address: string): string {
  if (typeof address !== 'string') {
    throw new Error('Address must be a string');
  }

  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw new Error('Invalid Ethereum address format');
  }

  return address.toLowerCase();
}

/**
 * Validates property ID format
 */
export function validatePropertyId(id: unknown): number {
  if (typeof id !== 'string' && typeof id !== 'number') {
    throw new Error('Property ID must be a number or numeric string');
  }

  const numericId = typeof id === 'string' ? parseInt(id, 10) : id;

  if (isNaN(numericId) || !isFinite(numericId)) {
    throw new Error('Invalid property ID format');
  }

  if (numericId <= 0 || !Number.isInteger(numericId)) {
    throw new Error('Property ID must be a positive integer');
  }

  return numericId;
}

/**
 * Validates property name
 */
export function validatePropertyName(name: unknown): string {
  if (typeof name !== 'string') {
    throw new Error('Property name must be a string');
  }

  if (name.trim().length === 0) {
    throw new Error('Property name cannot be empty');
  }

  if (name.length > 100) {
    throw new Error('Property name cannot exceed 100 characters');
  }

  return name.trim();
}

/**
 * Validates property value (in wei as string)
 */
export function validatePropertyValue(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Property value must be a string or number');
  }

  const valueStr = typeof value === 'number' ? value.toString() : value;

  if (!/^\d+$/.test(valueStr)) {
    throw new Error('Property value must be a positive integer (wei)');
  }

  const valueBigInt = BigInt(valueStr);
  if (valueBigInt <= 0) {
    throw new Error('Property value must be greater than 0');
  }

  return valueStr;
}
import { run, ethers } from 'hardhat';
import fs from 'fs';
import path from 'path';
import { PropertyRegistry } from '../typechain-types';

interface DeploymentInfo {
  contractAddress: string;
  ownerAddress: string;
  network: string;
  chainId: string;
  deploymentTimestamp: string;
  transactionHash: string;
}

async function main() {
  console.log('🔍 Starting contract verification process...');

  // Check if deployment info exists
  const deploymentInfoPath = path.join(process.cwd(), 'deployment-info.json');

  if (!fs.existsSync(deploymentInfoPath)) {
    console.error('❌ deployment-info.json not found!');
    console.log('💡 Please run deployment first: npm run deploy:sepolia');
    process.exit(1);
  }

  // Read deployment information
  const deploymentInfo: DeploymentInfo = JSON.parse(
    fs.readFileSync(deploymentInfoPath, 'utf8')
  );

  console.log('📋 Verification details:');
  console.log('├─ Contract Address:', deploymentInfo.contractAddress);
  console.log('├─ Owner Address:', deploymentInfo.ownerAddress);
  console.log('├─ Network:', deploymentInfo.network);
  console.log('├─ Chain ID:', deploymentInfo.chainId);
  console.log('└─ Deployed at:', deploymentInfo.deploymentTimestamp);

  // Verify network compatibility
  const currentNetwork = await ethers.provider.getNetwork();
  if (currentNetwork.chainId.toString() !== deploymentInfo.chainId) {
    console.error('❌ Network mismatch!');
    console.log(
      `Expected: ${deploymentInfo.network} (${deploymentInfo.chainId})`
    );
    console.log(`Current: ${currentNetwork.name} (${currentNetwork.chainId})`);
    process.exit(1);
  }

  try {
    console.log('\n🔍 Verifying PropertyRegistry contract...');

    // Verify the contract with constructor arguments
    await run('verify:verify', {
      address: deploymentInfo.contractAddress,
      constructorArguments: [deploymentInfo.ownerAddress],
      contract: 'contracts/PropertyRegistry.sol:PropertyRegistry',
    });

    console.log('✅ Contract verification completed successfully!');
    console.log(
      `🔗 View on Etherscan: https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}`
    );
  } catch (error: any) {
    if (error.message.includes('Already Verified')) {
      console.log('✅ Contract is already verified!');
      console.log(
        `🔗 View on Etherscan: https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}`
      );
    } else {
      console.error('❌ Verification failed:', error.message);

      // Provide helpful debugging information
      console.log('\n🔧 Troubleshooting tips:');
      console.log('1. Ensure ETHERSCAN_API_KEY is set in .env file');
      console.log('2. Wait a few minutes after deployment before verifying');
      console.log('3. Check that the contract address is correct');
      console.log('4. Ensure you are on the correct network');

      // Manual verification command
      console.log('\n📝 Manual verification command:');
      console.log(
        `npx hardhat verify --network sepolia "${deploymentInfo.contractAddress}" "${deploymentInfo.ownerAddress}"`
      );

      process.exit(1);
    }
  }

  // Additional verification checks
  try {
    console.log('\n🔍 Performing additional contract checks...');

    const PropertyRegistry =
      await ethers.getContractFactory('PropertyRegistry');
    const contract = PropertyRegistry.attach(
      deploymentInfo.contractAddress
    ) as PropertyRegistry;

    // Check if contract is accessible and owner matches
    const contractOwner = await contract.owner();
    const nextPropertyId = await contract.getNextPropertyId();
    const totalProperties = await contract.totalProperties();

    console.log('📊 Contract status:');
    console.log(
      '├─ Owner verified:',
      contractOwner === deploymentInfo.ownerAddress ? '✅' : '❌'
    );
    console.log('├─ Next Property ID:', nextPropertyId.toString());
    console.log('├─ Total Properties:', totalProperties.toString());
    console.log('└─ Contract accessible: ✅');

    if (contractOwner !== deploymentInfo.ownerAddress) {
      console.warn('⚠️  Warning: Contract owner mismatch detected!');
    }
  } catch (error) {
    console.warn(
      '⚠️  Warning: Could not perform additional contract checks:',
      error
    );
  }

  console.log('\n' + '='.repeat(60));
  console.log('🎉 VERIFICATION COMPLETED');
  console.log('='.repeat(60));
  console.log(`📍 Contract: ${deploymentInfo.contractAddress}`);
  console.log(`🌐 Network: ${deploymentInfo.network}`);
  console.log(
    `🔗 Etherscan: https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}`
  );
  console.log('='.repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Verification process failed:', error);
    process.exit(1);
  });

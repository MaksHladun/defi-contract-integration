import { ethers } from 'hardhat';

async function main() {
  console.log('🚀 Starting deployment process...');

  const [deployer] = await ethers.getSigners();

  console.log('📋 Deployment details:');
  console.log('├─ Deploying contracts with account:', deployer.address);
  console.log(
    '├─ Account balance:',
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    'ETH'
  );
  console.log('├─ Network:', (await ethers.provider.getNetwork()).name);
  console.log('└─ Chain ID:', (await ethers.provider.getNetwork()).chainId);

  // Deploy PropertyRegistry contract
  console.log('\n📦 Deploying PropertyRegistry contract...');

  const PropertyRegistry = await ethers.getContractFactory('PropertyRegistry');
  const propertyRegistry = await PropertyRegistry.deploy(deployer.address);

  await propertyRegistry.waitForDeployment();

  const contractAddress = await propertyRegistry.getAddress();

  console.log('✅ PropertyRegistry deployed successfully!');
  console.log('📍 Contract address:', contractAddress);
  console.log('👤 Contract owner:', deployer.address);

  // Verify deployment by calling a view function
  try {
    const nextId = await propertyRegistry.getNextPropertyId();
    const totalProperties = await propertyRegistry.totalProperties();

    console.log('\n🔍 Contract verification:');
    console.log('├─ Next Property ID:', nextId.toString());
    console.log('├─ Total Properties:', totalProperties.toString());
    console.log('└─ Contract owner:', await propertyRegistry.owner());

    console.log('\n🎉 Deployment completed successfully!');

    // Create a sample property for testing (optional)
    console.log('\n🏠 Creating a sample property...');
    const tx = await propertyRegistry.createProperty(
      'Sample Property',
      ethers.parseEther('1.5')
    );
    const receipt = await tx.wait();

    console.log('✅ Sample property created!');
    console.log('🔗 Transaction hash:', receipt?.hash);

    // Retrieve and display the created property
    const property = await propertyRegistry.getProperty(1);
    console.log('📊 Sample property details:');
    console.log('├─ ID:', property.id.toString());
    console.log('├─ Name:', property.name);
    console.log('├─ Value:', ethers.formatEther(property.value), 'ETH');
    console.log('├─ Active:', property.active);
    console.log('└─ Creator:', property.creator);
  } catch (error) {
    console.error('⚠️  Warning: Could not verify contract deployment:', error);
  }

  console.log('\n' + '='.repeat(60));
  console.log('🔗 IMPORTANT DEPLOYMENT INFORMATION');
  console.log('='.repeat(60));
  console.log(`📍 PropertyRegistry Contract: ${contractAddress}`);
  console.log(`👤 Owner Address: ${deployer.address}`);
  console.log(`🌐 Network: ${(await ethers.provider.getNetwork()).name}`);
  console.log(`🔗 Chain ID: ${(await ethers.provider.getNetwork()).chainId}`);
  console.log('='.repeat(60));

  // Save deployment info to a file
  const fs = require('fs');
  const deploymentTx = propertyRegistry.deploymentTransaction();
  const deploymentReceipt = deploymentTx
    ? await ethers.provider.getTransactionReceipt(deploymentTx.hash)
    : null;

  const deploymentInfo = {
    contractAddress: contractAddress,
    ownerAddress: deployer.address,
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    deploymentTimestamp: new Date().toISOString(),
    transactionHash: deploymentReceipt?.hash || deploymentTx?.hash || 'unknown',
  };

  fs.writeFileSync(
    './deployment-info.json',
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log('💾 Deployment information saved to deployment-info.json');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });

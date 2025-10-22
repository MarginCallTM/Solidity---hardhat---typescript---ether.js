import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with ✅ :", deployer.address);

  const CandyToken = await ethers.getContractFactory("CandyToken");
  const token = await CandyToken.deploy();
  await token.waitForDeployment();

  console.log("CandyToken deployed to 🍬✅ :", await token.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

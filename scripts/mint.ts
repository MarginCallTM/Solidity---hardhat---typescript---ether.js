import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners(); // Owner
  const tokenAddress = "0xC669e17a94430226A0bD60626Bf821B9f5471954"; // Ton adresse déployée

  const contract = await ethers.getContractAt("CandyToken", tokenAddress);

  const tx = await contract.mint(deployer.address, ethers.parseUnits("30", 18)); // Mint 30 tokens
  await tx.wait();

  console.log(`✅ 30 tokens mintés à l'adresse du owner: ${deployer.address}`);
}

main().catch((error) => {
  console.error("❌ Erreur :", error);
  process.exit(1);
});

import { run } from "hardhat";

async function main() {
  const contractAddress = "0xC669e17a94430226A0bD60626Bf821B9f5471954";

  try {
    await run("verify:verify", {
      address: contractAddress,
      constructorArguments: [], // ← vide car ton constructeur n’a pas de paramètres
    });
    console.log("✅ Verification successful!");
  } catch (err) {
    console.error("❌ Verification failed:", err);
  }
}

main();

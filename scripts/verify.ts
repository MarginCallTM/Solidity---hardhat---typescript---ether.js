import { run } from "hardhat";

async function main() {
  const contractAddress = "0x37bCCa4642f636a9206e09eaD7Dd3c40Da2bf8Ef";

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

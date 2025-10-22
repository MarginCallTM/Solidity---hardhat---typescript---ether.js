// scripts/generate-wallet.js

import { Wallet } from "ethers";

const wallet = Wallet.createRandom();

console.log("✅ Nouvelle adresse testnet générée !");
console.log("Adresse:", wallet.address);
console.log(
  "Clé privée (à mettre dans .env, sans le 0x):",
  wallet.privateKey.slice(2)
);

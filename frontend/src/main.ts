import { BrowserProvider, Contract } from "ethers";
import { ABI, getAddress } from "./contracts.ts";

const connectBtn = document.querySelector<HTMLButtonElement>(".connect_btn")!;
const infoDiv = document.querySelector<HTMLDivElement>("#info")!;
const claimBtn = document.querySelector<HTMLButtonElement>(".claim_btn");

const BSC_TESTNET_CHAIN_ID_HEX = "0x61";

let provider: BrowserProvider | null = null;
let signer: any = null;
let contract: Contract | null = null;
let connected = false; // ← État local pour savoir si le wallet est connecté

const ensureBscTestnet = async (ethereum: any) => {
  const currentChainId = await ethereum.request({ method: "eth_chainId" });
  if (currentChainId === BSC_TESTNET_CHAIN_ID_HEX) {
    return;
  }

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BSC_TESTNET_CHAIN_ID_HEX }],
    });
  } catch (switchError: any) {
    // 4902 = the chain is not added yet, so we add it and retry
    if (switchError?.code === 4902) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: BSC_TESTNET_CHAIN_ID_HEX,
            chainName: "BNB Smart Chain Testnet",
            rpcUrls: ["https://data-seed-prebsc-1-s1.binance.org:8545"],
            nativeCurrency: {
              name: "BNB",
              symbol: "tBNB",
              decimals: 18,
            },
            blockExplorerUrls: ["https://testnet.bscscan.com"],
          },
        ],
      });

      // Requêtes une nouvelle fois le switch pour être certain d’être sur la bonne chaîne.
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BSC_TESTNET_CHAIN_ID_HEX }],
      });

      return;
    }

    throw switchError;
  }
};

async function connect() {
  // Si on est déjà connecté → on "déconnecte"
  if (connected) {
    // Réinitialise toutes les références du front
    provider = null;
    signer = null;
    contract = null;
    connected = false;

    // Met à jour l'UI pour refléter la déconnexion
    connectBtn.textContent = "Connect Wallet";
    infoDiv.textContent = "❌ Wallet disconnected";
    return;
  }

  // Vérifie si MetaMask est disponible
  const { ethereum } = window as any;
  if (!ethereum || !ethereum.isMetaMask) {
    infoDiv.textContent =
      "⚠️ MetaMask non détecté ! Veuillez installer MetaMask.";
    return;
  }

  try {
    await ensureBscTestnet(ethereum);

    provider = new BrowserProvider(ethereum);
    await provider.send("eth_requestAccounts", []);
    signer = await provider.getSigner();
    const network = await provider.getNetwork();
    console.log("🔧 Détecté chainId :", network.chainId);
    const chainId = network.chainId;
    const chainIdLabel =
      typeof chainId === "bigint" ? chainId.toString() : String(chainId);
    const contractAddress = (() => {
      try {
        return getAddress(Number(chainId));
      } catch (error) {
        return null;
      }
    })();

    if (!contractAddress) {
      console.error(`Unsupported network, chainId ${chainIdLabel}`);
      infoDiv.textContent =
        "Réseau non supporté. Merci de passer sur BSC Testnet (chainId 97).";
      connectBtn.textContent = "Connect Wallet";
      connected = false;
      provider = null;
      signer = null;
      contract = null;
      return;
    }

    contract = new Contract(contractAddress, ABI, signer);

    // Stocke l’état comme connecté
    connected = true;

    // Met à jour l’interface
    const address = await signer.getAddress();
    connectBtn.textContent = "Disconnect Wallet";
    infoDiv.textContent = `✅ Wallet connecté : ${address}`;
  } catch (err: any) {
    console.error("❌ Erreur de connexion :", err);
    provider = null;
    signer = null;
    contract = null;
    connected = false;

    if (err?.code === 4001) {
      infoDiv.textContent = "⚠️ Changement de réseau annulé.";
      connectBtn.textContent = "Connect Wallet";
      return;
    }

    infoDiv.textContent = "Erreur lors de la connexion.";
    connectBtn.textContent = "Connect Wallet";
  }
}

console.log("ABI utilisée :", ABI);

async function claimToken() {
  if (!contract || !signer) {
    alert("Veuillez connecter votre wallet d'abord.");
    return;
  }

  try {
    const tx = await contract.claim();
    await tx.wait();
    alert("🎉 Vous avez réclamé 5 CNDY !");
  } catch (err: any) {
    console.error("Erreur lors du claim :", err);
    alert("❌ Échec du claim. Peut-être avez-vous déjà réclamé.");
  }
}

connectBtn.addEventListener("click", connect);
if (claimBtn) {
  claimBtn.addEventListener("click", claimToken);
}

import { BrowserProvider, Contract } from "ethers";
import { ABI, getAddress } from "./contracts";

const connectBtn = document.querySelector<HTMLButtonElement>(".connect_btn")!;
const infoDiv = document.querySelector<HTMLDivElement>("#info")!;
const claimBtn = document.querySelector<HTMLButtonElement>(".claim_btn");

// Ajoutez ces lignes à votre fichier main.ts

// Sélection des éléments DOM
const buyTokensBtn =
  document.querySelector<HTMLButtonElement>("#buy-tokens-btn");
const tokenAmountInput =
  document.querySelector<HTMLInputElement>("#token-amount");
const purchaseInfoDiv =
  document.querySelector<HTMLDivElement>("#purchase-info");

// Sélection des éléments DOM pour les statistiques
const maxSupplyElement = document.querySelector<HTMLDivElement>("#max-supply");
const totalSupplyElement =
  document.querySelector<HTMLDivElement>("#total-supply");
const burnedTokensElement =
  document.querySelector<HTMLDivElement>("#burned-tokens");
const burnedPercentageElement =
  document.querySelector<HTMLDivElement>("#burned-percentage");
const refreshStatsButton =
  document.querySelector<HTMLButtonElement>("#refresh-stats");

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

      // La chaîne est maintenant ajoutée, on suppose que le wallet est passé dessus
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

    // Après une connexion réussie, actualisez les statistiques
    await refreshTokenStats();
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

    // Après une réclamation réussie, actualisez les statistiques
    await refreshTokenStats();
  } catch (err: any) {
    console.error("Erreur lors du claim :", err);
    alert("❌ Échec du claim. Peut-être avez-vous déjà réclamé.");
  }
}

// Fonction pour acheter des tokens
async function buyTokens() {
  if (!contract || !signer) {
    alert("Veuillez connecter votre wallet d'abord.");
    return;
  }

  const amount = tokenAmountInput?.value;
  if (!amount || Number(amount) <= 0) {
    alert("Veuillez entrer un montant valide.");
    return;
  }

  try {
    // Convertir le montant en format utilisé par le contrat (avec les décimales appropriées)
    const tokenAmount = BigInt(Number(amount) * 10 ** 18); // Supposons 18 décimales pour le token

    // Obtenir l'adresse du wallet connecté
    const address = await signer.getAddress();

    // Appeler la fonction buyTokens du contrat
    const tx = await contract.buyTokens(address, tokenAmount);
    purchaseInfoDiv!.textContent = "Transaction en cours...";

    // Attendre la confirmation de la transaction
    await tx.wait();

    purchaseInfoDiv!.textContent = `🎉 Félicitations! Vous avez acheté ${amount} tokens!`;

    // Après un achat réussi, actualisez les statistiques
    await refreshTokenStats();
  } catch (err: any) {
    console.error("Erreur lors de l'achat de tokens :", err);
    purchaseInfoDiv!.textContent = `❌ Échec de l'achat: ${
      err.message || "Erreur inconnue"
    }`;
  }
}

// Fonction pour formater les nombres avec des décimales
function formatTokenAmount(amount: bigint, decimals: number = 18): string {
  const amountStr = amount.toString();
  if (amountStr.length <= decimals) {
    return "0." + "0".repeat(decimals - amountStr.length) + amountStr;
  }
  const wholePart = amountStr.slice(0, amountStr.length - decimals);
  const fractionalPart = amountStr.slice(amountStr.length - decimals);
  return wholePart + "." + fractionalPart;
}

// Fonction pour actualiser les statistiques du token
async function refreshTokenStats() {
  if (!contract) {
    console.log("Contract not initialized");
    return;
  }

  try {
    // Récupérer la supply maximale (MAX_SUPPLY)
    const maxSupply = await contract.MAX_SUPPLY();

    // Récupérer la supply totale actuelle
    const totalSupply = await contract.totalSupply();

    // Essayer d'obtenir mintable avec try/catch en cas d'absence de la fonction
    let mintable = BigInt(0);
    try {
      mintable = await contract.mintableAmount();
    } catch (e) {
      console.log(
        "Fonction mintableAmount non disponible dans le contrat, utilisation du calcul alternatif"
      );
      // Si mintableAmount n'est pas disponible, on la calcule nous-mêmes avec la formule définie
      mintable = maxSupply - totalSupply;
    }

    // Calcul des tokens brûlés
    const burnedTokens = totalSupply + mintable - maxSupply;

    // Calcul du pourcentage brûlé
    const burnedPercentage = Number((burnedTokens * BigInt(100)) / maxSupply);

    // Formatage des valeurs pour l'affichage (en supposant 18 décimales)
    const maxSupplyFormatted = formatTokenAmount(maxSupply);
    const totalSupplyFormatted = formatTokenAmount(totalSupply);
    const burnedTokensFormatted = formatTokenAmount(BigInt(burnedTokens));

    // Mise à jour des éléments HTML
    if (maxSupplyElement) maxSupplyElement.textContent = maxSupplyFormatted;
    if (totalSupplyElement)
      totalSupplyElement.textContent = totalSupplyFormatted;
    if (burnedTokensElement)
      burnedTokensElement.textContent = burnedTokensFormatted;
    if (burnedPercentageElement)
      burnedPercentageElement.textContent = burnedPercentage.toFixed(2) + "%";
  } catch (err) {
    console.error(
      "Erreur lors de la récupération des statistiques du token:",
      err
    );
  }
}

// Event listener pour le bouton de rafraîchissement
if (refreshStatsButton) {
  refreshStatsButton.addEventListener("click", refreshTokenStats);
}

// Rafraîchir les statistiques au chargement de la page si connecté
document.addEventListener("DOMContentLoaded", async () => {
  if (connected) {
    await refreshTokenStats();
  }
});

connectBtn.addEventListener("click", connect);
if (claimBtn) {
  claimBtn.addEventListener("click", claimToken);
}

// Ajout de l'écouteur d'événement au bouton d'achat
if (buyTokensBtn) {
  buyTokensBtn.addEventListener("click", buyTokens);
}

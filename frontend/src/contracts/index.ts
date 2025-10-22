import CandyTokenJson from "./CandyToken.json";
import addresses from "./addresses.json";

// Typage du fichier addresses.json
type Addresses = {
  [chainId: string]: {
    CandyToken: string;
  };
};

const typedAddresses = addresses as Addresses;

export const ABI = CandyTokenJson.abi;

// Récupère l'adresse selon le chainId
// Normalise l'identifiant de chaîne pour comparer avec nos clés JSON
const normalizeChainId = (chainId: number | string | bigint): string => {
  if (typeof chainId === "bigint") {
    return chainId.toString();
  }

  if (typeof chainId === "string") {
    const value = chainId.trim();
    const parsed = value.startsWith("0x")
      ? parseInt(value, 16)
      : Number(value);

    if (Number.isNaN(parsed)) {
      throw new Error(`Invalid chainId received: ${chainId}`);
    }

    return String(parsed);
  }

  return String(chainId);
};

export const getAddress = (chainId: number | string | bigint): string => {
  const normalizedChainId = normalizeChainId(chainId);
  const entry = typedAddresses[normalizedChainId];
  if (!entry)
    throw new Error(`No CandyToken address for chainId ${normalizedChainId}`);
  return entry.CandyToken;
};

import type { LignePanier, Produit, Tri } from "./types.ts";

const formateur = new Intl.NumberFormat("fr-SN", { style: "currency", currency: "XOF" });

export function formatPrix(montant: number): string {
  return formateur.format(montant);
}

export function trierProduits(produits: Produit[], tri: Tri): Produit[] {
  switch (tri) {
    case "prix-croissant":
      return produits.toSorted((a, b) => a.prix - b.prix);
    case "prix-decroissant":
      return produits.toSorted((a, b) => b.prix - a.prix);
    case "nom":
      return produits.toSorted((a, b) => a.nom.localeCompare(b.nom, "fr"));
    case "aucun":
      return produits;
  }
}

export function estTri(valeur: string): valeur is Tri {
  return (
    valeur === "aucun" ||
    valeur === "prix-croissant" ||
    valeur === "prix-decroissant" ||
    valeur === "nom"
  );
}

export const CLE_PANIER = "boutique-panier";
type LigneEnregistree = { id: number; quantite: number };
function estLigneEnregistree(valeur: unknown): valeur is LigneEnregistree {
  return (
    typeof valeur === "object" &&
    valeur !== null &&
    "id" in valeur &&
    "quantite" in valeur &&
    typeof valeur.id === "number" &&
    typeof valeur.quantite === "number" &&
    Number.isInteger(valeur.quantite)
  );
}
export function panierVersTexte(panier: LignePanier[]): string {
  const lignes: LigneEnregistree[] = panier.map((ligne) => ({
    id: ligne.produit.id,
    quantite: ligne.quantite,
  }));
  return JSON.stringify(lignes);
}
export function texteVersPanier(texte: string | null, catalogue: Produit[]): LignePanier[] {
  if (texte === null) {
    return [];
  }
  let donnees: unknown;
  try {
    donnees = JSON.parse(texte);
  } catch {
    return [];
  }
  if (!Array.isArray(donnees)) {
    return [];
  }

  const elements: unknown[] = donnees;
  const panier: LignePanier[] = [];

  for (const element of elements) {
    if (!estLigneEnregistree(element)) {
      continue;
    }
    const produit = catalogue.find((p) => p.id === element.id);
    if (produit === undefined || panier.some((ligne) => ligne.produit.id === produit.id)) {
      continue;
    }
    const quantite = Math.min(element.quantite, produit.stock);
    if (quantite >= 1) {
      panier.push({ produit, quantite });
    }
  }
  return panier;
}
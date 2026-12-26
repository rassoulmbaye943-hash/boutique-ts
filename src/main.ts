import "./style.css";
import { catalogue } from "./catalogue.ts";
import { estTri, formatPrix, trierProduits, panierVersTexte, texteVersPanier, CLE_PANIER } from "./outils.ts";
import { ajouterAuPanier, changerQuantite, nombreArticles, quantiteDans, retirerDuPanier, CODE_PROMO, POURCENTAGE_REMISE, codeValide, resumeCommande } from "./panier.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const listeTri = trouver<HTMLSelectElement>("#tri");
const formPromo = trouver<HTMLFormElement>("#form-promo");
const champCode = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLElement>("#sous-total");
const zoneRemise = trouver<HTMLElement>("#remise");
const zoneLivraison = trouver<HTMLElement>("#livraison");

let panier: LignePanier[] = texteVersPanier(lireSauvegarde(), catalogue);
let tri: Tri = "aucun";
let codePromo = "";

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";
  const titre = document.createElement("h3");
  titre.textContent = produit.nom;
  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);
  const reste = produit.stock - quantiteDans(panier, produit.id);
  const stock = document.createElement("p");
  stock.className = "stock";
  const bouton = document.createElement("button");
  bouton.type = "button";
  if (produit.stock === 0) {
    stock.textContent = "Rupture de stock";
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (reste === 0) {
    stock.textContent = "Tout le stock est dans votre panier";
    bouton.textContent = "Stock atteint";
    bouton.disabled = true;
  } else {
    stock.textContent = reste <= 3 ? `Plus que ${reste} disponible(s)` : `En stock : ${reste}`;
    bouton.textContent = "Ajouter au panier";
  }
  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });
  carte.append(titre, prix, stock, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const filtres = catalogue.filter(
    (produit) =>
      (categorie === "toutes" || categorie === produit.categorie) &&
      produit.nom.toLowerCase().includes(texte),
  );
  return trierProduits(filtres, tri);
}

function afficherCatalogue(): void {
  const produits = produitsAffiches();

  if (produits.length === 0) {
    const message = document.createElement("p");
    message.textContent = "Aucun produit ne correspond à votre recherche.";
    zoneCatalogue.replaceChildren(message);
    return;
  }

  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");
  const boutonMoins = document.createElement("button");
  boutonMoins.type = "button";
  boutonMoins.textContent = "-";
  boutonMoins.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, -1);
    afficherPanier();
  });
  const quantite = document.createElement("span");
  quantite.textContent = ` ${ligne.quantite} `;
  const boutonPlus = document.createElement("button");
  boutonPlus.type = "button";
  boutonPlus.textContent = "+";
  boutonPlus.disabled = ligne.quantite >= ligne.produit.stock;
  boutonPlus.addEventListener("click", () => {
    panier = changerQuantite(panier, ligne.produit.id, 1);
    afficherPanier();
  });
  const detail = document.createElement("span");
  detail.textContent = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;
  const boutonRetirer = document.createElement("button");
  boutonRetirer.type = "button";
  boutonRetirer.textContent = "Retirer";
  boutonRetirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    afficherPanier();
  });
  li.append(boutonMoins, quantite, boutonPlus, detail, boutonRetirer);
  return li;
}

function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  messageVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;
  const resume = resumeCommande(panier, codePromo);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));
  sauvegarder();
  afficherCatalogue();
}
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

boutonVider.addEventListener("click", () => {
  if (confirm("Voulez-vous vraiment vider le panier ?")) {
    panier = [];
    afficherPanier();
  }
});

listeTri.addEventListener("change", () => {
  if (estTri(listeTri.value)) {
    tri = listeTri.value;
    afficherCatalogue();
  }
});

formPromo.addEventListener("submit", (evenement) => {
  evenement.preventDefault();

  if (codeValide(champCode.value)) {
    codePromo = champCode.value;
    messagePromo.textContent = `Code ${CODE_PROMO} appliqué : ${POURCENTAGE_REMISE} % de remise.`;
  } else {
    codePromo = "";
    messagePromo.textContent = "Code inconnu.";
  }

  afficherPanier();
});

function lireSauvegarde(): string | null {
  try {
    return localStorage.getItem(CLE_PANIER);
  } catch {
    return null;
  }
}

function sauvegarder(): void {
  try {
    localStorage.setItem(CLE_PANIER, panierVersTexte(panier));
  } catch {
  }
}

afficherCatalogue();
afficherPanier();
# Utiliser le token

Toutes les commandes se lancent depuis le dossier `code`. Le déploiement lui-même est décrit dans [`deployment/README.md`](../deployment/README.md).

## Installation

```sh
cd code
npm install
```

Les commandes s'adressent toujours au devnet. Elles trouvent le token grâce à `deployment/deployed.json` et la clé du propriétaire dans `~/.config/solana/id.json`.

## Commandes

| Commande | Ce qu'elle fait | Nécessite la clé du propriétaire |
|---|---|---|
| `npm run create-token` | Crée le token, émet la quantité totale, révoque toutes les autorités | Oui |
| `npm run verify` | Vérifie la quantité totale, le nom et la révocation de chaque autorité | Non |
| `npm run balance -- [portefeuille]` | Affiche le solde d'un portefeuille (celui du propriétaire par défaut) | Non, si un portefeuille est indiqué |
| `npm run transfer -- <portefeuille> <montant>` | Envoie des tokens du propriétaire vers un portefeuille | Oui |
| `npm test` | Lance la suite de tests sur un validateur local | Non |

## Une démonstration minimale

```sh
npm run verify                              # chaque contrôle affiche PASS
npm run balance                             # le propriétaire détient toute la quantité
solana-keygen new --no-bip39-passphrase -o /tmp/friend.json   # un second portefeuille
npm run transfer -- "$(solana-keygen pubkey /tmp/friend.json)" 42
npm run balance -- "$(solana-keygen pubkey /tmp/friend.json)" # affiche 42 42EL
```

## Recevoir des tokens dans une application de portefeuille

Basculez le portefeuille (par exemple Phantom ou Solflare) sur le **devnet**, puis donnez votre adresse à l'expéditeur. Son transfert crée automatiquement votre compte de tokens.

## Vocabulaire pour les lecteurs venant d'Ethereum

| Ethereum / BNB Chain | Équivalent Solana ici |
|---|---|
| Standard ERC-20 / BEP-20 | Standard de token SPL |
| Adresse du contrat du token | Adresse du mint |
| Privilèges `owner` / `onlyOwner` | Autorités de mint, de gel et de mise à jour des métadonnées |
| Renoncer à la propriété | Supprimer ces autorités |
| Testnet | Devnet |
| Etherscan / BscScan | Solana Explorer / Solscan |

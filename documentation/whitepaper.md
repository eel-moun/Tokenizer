# Livre blanc de 42eel-moun

## Ce que c'est

42eel-moun (ticker `42EL`) est un token fongible sur la blockchain Solana. C'est une monnaie de démonstration : elle montre à quoi ressemble un token correct et sûr, et ne prétend à rien de plus. Elle n'a aucune valeur monétaire et vit sur le devnet, le réseau de test public de Solana.

## Propriétés

| Propriété | Valeur |
|---|---|
| Nom | 42eel-moun |
| Ticker | 42EL |
| Standard | Token SPL (programme Token-2022) |
| Décimales | 9 |
| Quantité totale | 42 000 000 42EL, fixe |
| Réseau | Solana devnet |

## Émission et distribution

La totalité des tokens est émise une seule fois, à la création, dans le portefeuille du propriétaire. Dans la même transaction, la capacité d'en émettre est détruite. Plus aucun 42EL ne pourra jamais être créé, par qui que ce soit.

À partir de là, le propriétaire distribue les tokens par de simples transferts. Il n'a aucun pouvoir particulier : il est simplement le premier détenteur.

## Ce sur quoi les détenteurs peuvent compter

- **Pas d'inflation.** L'autorité de mint est révoquée.
- **Pas de gel.** Le token a été créé sans autorité de gel : personne ne peut bloquer un compte.
- **Pas de changement de nom.** L'autorité de mise à jour des métadonnées est révoquée.
- **Pas de logique cachée.** Il n'y a aucun programme personnalisé. Le token est géré uniquement par le programme de tokens standard de Solana, qui est public et audité.

Chacun de ces points peut être vérifié par n'importe qui sur un explorateur de blockchain ou avec `npm run verify`.

## Ce qu'il permet

- Être détenu dans tout portefeuille Solana qui prend en charge Token-2022.
- Être transféré entre portefeuilles, jusqu'à 0,000000001 42EL.
- Être inspecté publiquement : la quantité totale, les détenteurs et chaque transfert sont visibles on-chain.

## Ce qu'il ne fait volontairement pas

- Pas de gouvernance, de staking, de frais ni de mécanisme de destruction (burn).
- Pas de contrôle multisignature (la partie bonus du projet n'a pas été réalisée).
- Pas de valeur : il ne doit être ni vendu ni présenté comme un investissement.

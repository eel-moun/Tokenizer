# Modèle de sécurité

## Principe

Le privilège le plus sûr est celui qui n'existe plus. Après le déploiement, personne, pas même le propriétaire, ne détient de pouvoir sur le token.

## Propriété et privilèges

Un token Solana peut comporter jusqu'à quatre rôles privilégiés. Voici ce que devient chacun d'eux.

| Privilège | Ce qu'il permettrait | État après le déploiement |
|---|---|---|
| Autorité de mint | Créer de nouveaux tokens | Révoquée |
| Autorité de gel (freeze) | Bloquer le compte de n'importe quel détenteur | Jamais définie |
| Autorité de mise à jour des métadonnées | Changer le nom, le ticker ou l'URI | Révoquée |
| Autorité du pointeur de métadonnées | Rediriger l'endroit où les métadonnées sont lues | Jamais définie |

La révocation est définitive : le programme de tokens n'offre aucun moyen de rétablir une autorité une fois qu'elle a été supprimée.

## Déploiement atomique

La création, le mint et la révocation forment une seule transaction. Solana applique une transaction entièrement ou pas du tout : le token n'est donc jamais observable dans un état où quelqu'un pourrait encore en créer.

## Aucun code on-chain personnalisé

Le projet ne déploie aucun programme qui lui soit propre. Le token est géré par le programme Token-2022 de Solana, qui est public et a été audité. Conséquences :

- Aucune logique personnalisée qui pourrait contenir un bug ou une porte dérobée.
- Aucune autorité de mise à jour de programme à protéger.
- Le code soumis à la revue est constitué des scripts off-chain du dossier `code/`, qui ne font que construire des instructions standard.

## Gestion des clés

- La paire de clés du propriétaire est stockée hors du dépôt (`~/.config/solana/id.json`) et le `.gitignore` bloque les fichiers de clés.
- La paire de clés du mint est générée en mémoire, utilisée une seule fois pour signer la création, puis abandonnée. Elle ne donne aucun pouvoir par la suite.
- Après le déploiement, la clé du propriétaire ne contrôle que les tokens qu'il détient encore, comme la clé de n'importe quel autre détenteur.

## Garde-fous dans les scripts

- **Devnet uniquement.** Les commandes se connectent au devnet et à rien d'autre : il est impossible de dépenser de l'argent réel par erreur. Les tests utilisent une chaîne locale.
- **Pas de redéploiement accidentel.** `create-token` s'arrête si `deployment/deployed.json` existe déjà.
- **Transferts vérifiés.** Chaque transfert précise le mint et le nombre de décimales, et le programme le rejette en cas d'incohérence.
- **Montants entiers.** Les montants sont manipulés comme des entiers, jamais comme des nombres à virgule flottante : rien n'est arrondi.

## Comment vérifier ces affirmations

- `npm run verify` lit la chaîne et contrôle chaque ligne du tableau ci-dessus, ainsi que la quantité totale et le nom.
- `npm test` crée un token sur un validateur local, puis tente d'en créer davantage, de geler un compte et de renommer le token. Chaque tentative doit être refusée.
- Un explorateur affiche les autorités de mint et de gel directement sur la page du token.

## Limites connues

- **Une seule clé propriétaire.** Il n'y a pas de multisig. Si la clé du propriétaire fuit, les tokens qu'il détient encore peuvent être volés. Les règles du token (quantité, nom, absence de gel) ne peuvent pas être modifiées.
- **Fichier de métadonnées off-chain.** L'URI est figée on-chain, mais le fichier JSON vers lequel elle pointe est hébergé dans le dépôt git et pourrait y être modifié. Le nom et le ticker inscrits on-chain ne le peuvent pas.
- **Compatibilité des portefeuilles.** Les tokens Token-2022 nécessitent un portefeuille ou un explorateur qui prend en charge ce programme.
- **Devnet.** Le devnet est un réseau de test que ses opérateurs peuvent réinitialiser ; il n'offre aucune garantie de permanence.

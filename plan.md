# MASIS carnet de dépenses — plan de réalisation

## Produit et principes comptables

Application privée, en français, pour suivre manuellement les revenus, dépenses/besoins et dettes d’un utilisateur authentifié par Manus OAuth. Le carnet est conservé en base et toutes les lectures/écritures sont filtrées par l’identifiant utilisateur authentifié.

Les montants sont saisis en unités monétaires avec deux décimales et conservés en centimes entiers. Le solde de trésorerie estimé est : revenus enregistrés moins dépenses payées (dont remboursements de dette). Une nouvelle dette augmente un passif et n’est pas une dépense ni un revenu. Lors d’un remboursement, le paiement est enregistré comme sortie, et il réduit le solde dû de la dette. Une dépense de besoin est enregistrée au moment où elle est payée ; aucun engagement non payé n’est inclus dans les sorties effectives.

Pour le mois courant, la limite des sorties avant le dernier jour du mois est 70 % des revenus enregistrés ce mois-ci. Le total des dépenses payées et des remboursements déduits du disponible doit demeurer dans cette limite. Les formulaires refusent tout paiement dépassant le plafond disponible. L’application indique le plafond, les sorties utilisées et le disponible restant. Le montant non dépensable au-delà du plafond agit comme réserve protégée jusqu’à la fin du mois. Cette règle est une consigne de budget, pas une garantie d’épargne ni un conseil professionnel. Le tableau de bord propose une répartition indicative de tout revenu nouveau : préserver l’espace de réserve au-delà de 70 %, régler d’abord les besoins proches et échéances prioritaires, puis utiliser le reliquat dans la limite disponible pour les besoins ou dettes.

Les rappels d’échéance sont des alertes internes visibles au tableau de bord : échéances dépassées, aujourd’hui et dans les sept prochains jours. Aucun envoi push, SMS, e-mail ou tâche en arrière-plan n’est prétendu.

## Architecture

- `drizzle/schema.ts` : tables additives `ledgerEntries` et `debts`, montants en centimes, dates calendrier, propriétaire par utilisateur.
- `drizzle/0001_masis_ledger.sql` : migration additive, sans changement/destruction de table existante.
- `server/routers.ts` : procédures tRPC protégées pour résumé/liste, ajout de revenu/dépense, ajout de dette et remboursement. Les opérations réservent leurs validations au serveur et imposent la propriété du carnet.
- `client/src/pages/Home.tsx` : état de connexion réel via le hook fourni, tableau de bord responsive, formulaires et propositions à partir des données serveur.
- `client/src/index.css` et `client/index.html` : identité visuelle éditoriale, mobile-first, métadonnées françaises.
- `public/manus-routes.json` : manifeste des routes web.

Le serveur existant Express/tRPC sert l’application React sur le port 3000. La base MySQL gérée persiste les données. L’authentification reste Manus OAuth de l’amorce ; session `webdev_app_session` et cookie compatible avec l’aperçu HTTPS intégré. Pas d’intégration bancaire ni de mots de passe locaux.

## Direction artistique

Styles possibles (probabilités faibles, tirées dans les queues de distribution) : **Carnet de bord éditorial** (0,08) ; **néobanque néon** (0,05) ; **bureau comptable monochrome** (0,04). Direction retenue : **Carnet de bord éditorial**, avec fond ivoire, encre bleu nuit et accent vert sauge.

- **Mouvement** : journal de compte contemporain inspiré des carnets papier et de l’édition financière soignée.
- **Principes** : chaque montant a une signification claire ; priorité à la lisibilité ; confidentialité et sobriété ; saisie rapide sur téléphone.
- **Couleurs** : ivoire chaleureux pour réduire la dureté d’un tableau bancaire ; encre profonde pour la confiance ; vert sauge pour les revenus et l’espace protégé ; ambre discret pour les alertes.
- **Mise en page** : une colonne de lecture avec résumé dominant, puis une bande horizontale de cartes de compte et une liste chronologique; navigation mobile compacte.
- **Signatures** : marque « M » dans un sceau arrondi ; jauge en anneau du plafond de 70 % ; ligne verticale de la chronologie.
- **Interactions** : les formulaires guident sans cacher les conséquences; toute proposition affiche son calcul et reste non-exécutoire tant que l’utilisateur ne saisit/confirme pas l’opération.
- **Animation** : transitions douces de 160–220 ms, barre de progression animée à l’arrivée, pas de mouvement continu ni de célébrations intrusives.
- **Typographie** : sans-serif système pour lecture et formulaires ; chiffres tabulaires pour les montants ; titres à fort contraste et hiérarchie généreuse.
- **Essence de marque** : le carnet personnel qui rend chaque entrée et chaque engagement compréhensible — calme, clair, prudent.
- **Voix** : précise, chaleureuse, sans jugement. « Voici ce qui est réellement disponible. » « Cette échéance approche : vérifiez le montant avant le paiement. »
- **Logo** : monogramme M construit comme deux colonnes de registre, dans un médaillon.
- **Couleur de marque** : vert sauge `#587764`.

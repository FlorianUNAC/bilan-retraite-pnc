# Bilan Retraite PNC · UNAC

Outil interne des délégués UNAC pour les entretiens « Bilan individualisé retraite » des PNC Air France : **florianunac.github.io/bilan-retraite-pnc/**

Le délégué dépose les documents de l'adhérent, vérifie sa situation, choisit une date de départ et lui remet un PDF : dates clés, frise des revenus, comparaison des âges de départ, calculs détaillés et démarches datées.

**Confidentialité.** Tout se passe dans le navigateur : aucun serveur, aucun envoi. Le numéro de sécurité sociale n'est pas relevé. La saisie reste dans l'onglet ouvert ; « Enregistrer le dossier » crée un fichier sur l'appareil. Ne jamais déposer de document ni de dossier d'adhérent dans ce dépôt public.

## Documents lus

| Document | Ce qui est repris |
|---|---|
| Relevé de carrière CRPN | Jours cotisés et gratuits, salaires, indices, salaire indicé, date de naissance |
| Notification de droits CRPN | Cumul des temps, salaire quotidien moyen, pension théorique ; droits déjà ouverts en temps alterné |
| Relevé Info Retraite | Trimestres requis et enregistrés, points Agirc-Arrco et Ircantec |
| Bulletins de paie Air France | Identité, emploi, classe, échelon, brut Sécurité sociale |
| Attestation employeur | Salaires mensuels servant au chômage |

PDF d'origine de préférence ; captures et photos reconnues par Tesseract, à relire.

## Règles de calcul (`js/regles.js`)

- **Pension CRPN** : notice CRPN « Calcul des pensions » (art. R. 6527-34 et suivants du code des transports). 1,85 % par annuité jusqu'à 4 plafonds, 1,40 % au-delà ; 25 meilleures annuités, les suivantes selon le taux de valorisation ; pension minimale ; décote de 5 % par annuité manquante avant 60 ans.
- **Majoration, bonification, mesures 2 et 3** : notice CRPN « Prestations 1 à 4 ».
- **Indemnité de départ** : barème du 1er avril 2026 (NA 26.03).
- **Chômage** : règles Unédic 2026 ; déduction de 50 % puis 75 % de la pension CRPN nette, hors majoration. Différé de 150 jours dès que l'indemnité dépasse 6 mois (règle du stage retraite), modifiable.
- **Retraite de base** : âge légal et trimestres après la LFSS 2026 ; 4 trimestres au plus par année civile. Le salaire annuel moyen est une estimation, remplaçable par un montant connu.

Montants en euros d'aujourd'hui. Barèmes à revoir dans `BAREMES` : janvier (indice CRPN, plafonds, chômage), avril (indemnité de départ), à chaque loi de financement de la Sécurité sociale.

## Tests

`npm test` : deux notifications CRPN réelles anonymisées, l'exemple de la fiche Air France, le cas pratique du stage retraite, la lecture des documents.

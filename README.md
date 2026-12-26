# Bilan Retraite PNC · UNAC

Outil interne des délégués UNAC pour les entretiens « Bilan individualisé retraite » des PNC Air France : **florianunac.github.io/bilan-retraite-pnc/**

Le délégué dépose les documents de l'adhérent, vérifie sa situation, compare trois dates de départ, sans en recommander une, puis remet un PDF : dates clés, comparaison des dates, frise des revenus, calculs détaillés et démarches datées.

**Confidentialité.** Tout se passe dans le navigateur : aucun serveur, aucun envoi. Le numéro de sécurité sociale n'est pas relevé. La saisie reste dans l'onglet ouvert ; « Enregistrer le dossier » crée un fichier sur l'appareil. Ne jamais déposer de document ni de dossier d'adhérent dans ce dépôt public.

## Parcours

Accueil, puis cinq étapes : cadre à signer, documents, situation (un sujet à la fois), dates, compte rendu. À l'étape Dates, `js/piste.js` affiche un curseur en forme d'avion, de 55 à 65 ans : les montants et les raisons suivent en direct (souris, doigt ou flèches du clavier).

## Documents lus

| Document | Ce qui est repris |
|---|---|
| Relevé de carrière CRPN | Jours cotisés et gratuits, salaires, indices, salaire indicé, date de naissance |
| Notification de droits CRPN | Cumul des temps, salaire quotidien moyen, pension théorique ; droits déjà ouverts en temps alterné |
| Relevé Info Retraite | Trimestres requis et enregistrés, points Agirc-Arrco et Ircantec |
| Bulletins de paie Air France | Identité, emploi, classe, échelon, brut Sécurité sociale |
| Attestation employeur | Salaires mensuels servant au chômage |
| Calculateurs Excel de l'entretien | Cases remplies : pension nette, ARE, taux plein CRPN, cumuls CNAV, indemnité de départ |

PDF d'origine de préférence ; captures et photos reconnues par Tesseract, à relire.

## Responsabilité

Le compte rendu informe, il ne recommande pas. Un cadre d'une page est signé avant l'entretien. Sans ce cadre et sans relecture des données, le compte rendu reste un projet, sans signatures. Il indique l'origine de chaque donnée, les hypothèses, les confirmations écrites à obtenir, et se termine par une page signée par l'adhérent et le délégué. Le texte est à faire valider par l'UNAC.

## Règles de calcul (`js/regles.js`)

- **Pension CRPN** : notice CRPN « Calcul des pensions » (art. R. 6527-34 et suivants du code des transports). 1,85 % par annuité jusqu'à 4 plafonds, 1,40 % au-delà ; 25 meilleures annuités, les suivantes selon le taux de valorisation ; pension minimale ; décote de 5 % par annuité manquante avant 60 ans.
- **Majoration, bonification, mesures 2 et 3** : notice CRPN « Prestations 1 à 4 ».
- **Indemnité de départ** : barème du 1er avril 2026 (NA 26.03) et tranches de l'estimateur Air France (le jour anniversaire reste dans la tranche précédente ; embauches depuis le 20/12/2022 à part).
- **Dates à comparer** : toutes les fins de mois de 55 à 65 ans sont calculées, à partir de 5 mois après l'entretien. Repère : total brut jusqu'à 85 ans (80 ou 90 au choix), hors salaires ou salaires bruts compris, en euros constants. À moins de 0,5 % d'écart, la date la plus proche l'emporte. Trois simulations : au plus tôt, la meilleure avant 60 ans, la meilleure à partir de 60 ans ; chaque mois reste modifiable.
- **Montants affichés en brut**, seuls comparables aux notifications des organismes. Les prélèvements ne servent qu'à calculer la pension nette déduite du chômage : CSG selon le revenu fiscal de référence, CRDS, CASA, et 1 % maladie sur la pension CRPN et la majoration.
- **Chômage** : règles Unédic 2026 ; déduction de 50 % puis 75 % de la pension CRPN nette, hors majoration, sur l'allocation brute ; puis 3 % de retraite complémentaire, CSG et CRDS au-delà de 61 € par jour. Différé de 150 jours dès que l'indemnité dépasse 6 mois (règle du stage retraite), modifiable.
- **Retraite de base** : âge légal et trimestres après la LFSS 2026 ; 4 trimestres au plus par année civile. Salaire annuel moyen sur les meilleures années, plafonnées et revalorisées ; les cumuls bruts Sécurité sociale saisis remplacent l'estimation.

Montants en euros d'aujourd'hui. Barèmes à revoir dans `BAREMES` : janvier (indice CRPN, plafonds, chômage), avril (indemnité de départ), à chaque loi de financement de la Sécurité sociale.

## Tests

`npm test` : deux notifications CRPN réelles anonymisées, l'exemple de la fiche Air France, le cas pratique du stage retraite, la lecture des documents.

**À chaque mise à jour**, augmenter le même numéro dans `index.html` (`?v=…`) et dans `sw.js` (`CACHE`), pour que chacun reçoive aussitôt la nouvelle version.

# Racha, APK de test

Ce dossier contient l'application Racha (la même que sur le lien de démo) empaquetée pour Android avec Capacitor.
L'APK se construit gratuitement sur GitHub, sans rien installer sur votre PC.

## Étapes
1. Créez un compte sur github.com si vous n'en avez pas, puis un dépôt **privé** nommé `racha-app`.
2. Envoyez tout le contenu de ce dossier dans le dépôt (bouton « Add file », « Upload files »). Le dossier caché `.github` doit être envoyé aussi.
3. Ouvrez l'onglet **Actions** du dépôt. Le travail « Construire l'APK de test » démarre seul (environ 5 à 10 minutes).
4. Quand il est vert, ouvrez-le et téléchargez **racha-apk-test** en bas de page. Décompressez le ZIP : vous obtenez `app-debug.apk`.
5. Copiez l'APK sur le téléphone et ouvrez-le. Android demande d'autoriser l'installation depuis cette source : c'est normal pour un APK de test.

## À savoir
- C'est un APK de **test** (mode debug), pas une version pour le Play Store. Il faudra une clé de signature pour publier.
- Les données restent dans le téléphone (démo). Les notifications sont locales à l'appareil.
- Il faut une connexion internet pour les polices.
- Ce flux de construction n'a pas pu être exécuté depuis l'espace de travail de Claude (accès aux serveurs Android bloqué) : au premier essai, une erreur est possible. Envoyez-moi le message d'erreur de l'onglet Actions et je corrige.

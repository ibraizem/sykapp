# QR code des cartes de remerciement

L’application expose le formulaire de création de compte client sur `/compte`.
Après le déploiement de l’application, configurez la page Carrd déjà liée au QR
pour rediriger vers `https://<domaine-public-de-l-application>/compte`. Le QR
imprimé n’a ainsi pas besoin d’être remplacé. La configuration Carrd se fait
dans Carrd et ne peut pas être publiée depuis ce dépôt.

Avant d’activer le parcours en production :

1. Appliquez la migration `20261206180000_create_customer_accounts_and_qr_analytics.sql`
   au projet Supabase hébergé.
2. Autorisez l’inscription par e-mail dans **Authentication → Settings**.
3. Ajoutez l’URL publique de l’application suivie de `/compte` aux URL de
   redirection autorisées dans **Authentication → URL Configuration**.
4. Configurez un fournisseur SMTP de production pour la livraison des liens
   d’accès par e-mail.

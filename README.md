# Formulaire de certification Kelo Social

Site public permettant de demander la certification d’un compte Kelo Social ou de proposer une candidature comme certificateur de confiance.

## Fonctionnement

- formulaire progressif adapté aux téléphones et aux ordinateurs ;
- validation dans le navigateur et sur le serveur ;
- protection anti-spam simple avec champ invisible et contrôle du temps d’envoi ;
- envoi des demandes par e-mail avec Resend ;
- aucune pièce d’identité demandée : la vérification humaine reste séparée dans Kelo ID.

## Déploiement sur Vercel

1. Importez ce dépôt dans Vercel.
2. Connectez Resend depuis le Marketplace Vercel ou créez une clé API Resend.
3. Ajoutez les variables d’environnement suivantes dans **Vercel → Settings → Environment Variables** :

```env
RESEND_API_KEY=re_votre_cle_resend
CERTIFICATION_TO_EMAIL=contact@kelosocial.eu
CERTIFICATION_FROM_EMAIL=Kelo Social <noreply@kelosocial.eu>
```

4. Vérifiez le domaine `kelosocial.eu` dans Resend afin d’autoriser l’adresse d’envoi `noreply@kelosocial.eu`.
5. Lancez le déploiement.

## Développement

```bash
npm install
npm run dev
```

Pour vérifier la version de production utilisée par Vercel :

```bash
npm run build
```

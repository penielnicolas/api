// Créer les catégories
const supportCategories = [
    { name: 'Paiements', slug: 'paiements', description: 'Tout sur les paiements, abonnements et remboursements' },
    { name: 'Annonces', slug: 'annonces', description: 'Créer, gérer et optimiser vos annonces' },
    { name: 'Compte', slug: 'compte', description: 'Gestion de votre compte, connexion, sécurité' },
    { name: 'Modération', slug: 'moderation', description: 'Règles de publication, rejets, alertes' },
    { name: 'Escrow', slug: 'escrow', description: 'Paiement sécurisé entre acheteur et vendeur' },
    { name: 'Forfaits', slug: 'forfaits', description: 'Forfaits gratuits et payants, boosts' },
    { name: 'Boutique', slug: 'boutique', description: 'Créer et gérer votre boutique professionnelle' }
];

// Articles d’exemple (FAQ)
const supportArticles = [
    {
        title: 'Comment créer une annonce ?',
        slug: 'comment-creer-une-annonce',
        summary: 'Guide étape par étape pour publier votre première annonce sur AdsCity.',
        content: `
# Créer une annonce sur AdsCity

1. **Connectez-vous** à votre compte.
2. Cliquez sur le bouton **"Créer une annonce"** en haut à droite.
3. Sélectionnez une **catégorie** et une **sous-catégorie**.
4. Remplissez les détails : titre, description, prix, photos, localisation.
5. Validez – votre annonce sera modérée avant publication.

> 💡 Astuce : Plus vos photos sont de qualité, plus vos chances de vente augmentent !
      `,
        categorySlug: 'annonces',
        tags: ['création', 'débutant', 'publication'],
    },
    {
        title: 'Quels sont les moyens de paiement acceptés ?',
        slug: 'moyens-de-paiement',
        summary: 'Paiement par carte, Mobile Money (Orange Money, MTN, Wave) et escrow.',
        content: `
# Moyens de paiement

AdsCity accepte plusieurs moyens de paiement pour vos abonnements et vos transactions sécurisées :

- **Carte bancaire** (Visa, Mastercard)
- **Orange Money** (Côte d’Ivoire)
- **MTN Mobile Money**
- **Wave**

Pour les transactions entre particuliers, nous proposons un système **escrow** qui bloque l’argent jusqu’à la livraison.
      `,
        categorySlug: 'paiements',
        tags: ['paiement', 'mobile money', 'carte', 'escrow'],
    },
    {
        title: 'Comment fonctionne l’escrow ?',
        slug: 'fonctionnement-escrow',
        summary: 'Paiement sécurisé : l’argent est bloqué jusqu’à confirmation de livraison.',
        content: `
# Paiement sécurisé (Escrow)

L’escrow est un service de tiers de confiance qui garantit que l’acheteur reçoit le produit avant que le vendeur ne soit payé.

1. **L’acheteur** paie le montant sur le compte séquestre d’AdsCity.
2. **Le vendeur** est notifié et livre le produit.
3. **L’acheteur** confirme la réception.
4. AdsCity libère les fonds au vendeur, après déduction de la commission (variable selon la catégorie).

🔒 Cette option est disponible pour les catégories **Premium** et **Business**.
      `,
        categorySlug: 'escrow',
        tags: ['escrow', 'sécurité', 'paiement sécurisé'],
    },
    {
        title: 'Pourquoi mon annonce a été rejetée ?',
        slug: 'annonce-rejetee',
        summary: 'Les raisons courantes de rejet et comment corriger votre annonce.',
        content: `
# Rejet d’annonce – causes fréquentes

- **Titre trop court ou trompeur** – soyez précis.
- **Description insuffisante** – donnez tous les détails utiles.
- **Photos non conformes** (floues, filigranes, contacts externes).
- **Catégorie inappropriée** – choisissez la bonne catégorie.
- **Prix aberrant** ou non renseigné.
- **Contact externe** (téléphone, email) dans la description ou les photos.

Si votre annonce est rejetée, vous pouvez la modifier et la soumettre à nouveau.
      `,
        categorySlug: 'moderation',
        tags: ['rejet', 'modération', 'erreur'],
    },
];

module.exports = { supportArticles, supportCategories };
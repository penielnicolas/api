/**
 * @swagger
 * components:
 *   schemas:
 *     Ad:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: "clk5w8fq80001u6k4q2q6v8w9"
 *         title:
 *           type: string
 *           example: "Vélo de course occasion"
 *         description:
 *           type: string
 *           example: "Vélo de course en excellent état, peu utilisé"
 *         price:
 *           type: number
 *           format: float
 *           example: 250.50
 *         currency:
 *           type: string
 *           example: "EUR"
 *         category:
 *           type: string
 *           example: "sports"
 *         location:
 *           type: string
 *           example: "Paris, France"
 *         images:
 *           type: array
 *           items:
 *             type: string
 *             format: uri
 *         status:
 *           type: string
 *           enum: [DRAFT, ACTIVE, SOLD, EXPIRED]
 *           example: "ACTIVE"
 *         userId:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time"
 * 
 *     AdCreateRequest:
 *       type: object
 *       required:
 *         - title
 *         - description
 *         - price
 *         - category
 *       properties:
 *         title:
 *           type: string
 *           minLength: 5
 *           maxLength: 100
 *         description:
 *           type: string
 *           minLength: 10
 *           maxLength: 1000
 *         price:
 *           type: number
 *           minimum: 0
 *         currency:
 *           type: string
 *           default: "EUR"
 *         category:
 *           type: string
 *         location:
 *           type: string
 *         images:
 *           type: array
 *           items:
 *             type: string
 *             format: uri
 */

/**
 * @swagger
 * /ads/listings:
 *   get:
 *     summary: Liste des annonces
 *     description: Récupère la liste paginée des annonces avec filtres
 *     tags: [Ads]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Numéro de page
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Nombre d'annonces par page
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filtre par catégorie
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *         description: Filtre par localisation
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Prix minimum
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Prix maximum
 *     responses:
 *       200:
 *         description: Liste des annonces récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Ad'
 *                     meta:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 */

/**
 * @swagger
 * /ads/listings:
 *   post:
 *     summary: Créer une annonce
 *     description: Crée une nouvelle annonce
 *     tags: [Ads]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdCreateRequest'
 *     responses:
 *       201:
 *         description: Annonce créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 */

/**
 * @swagger
 * /ads/listings/{id}:
 *   get:
 *     summary: Détails d'une annonce
 *     description: Récupère les détails d'une annonce spécifique
 *     tags: [Ads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID de l'annonce
 *     responses:
 *       200:
 *         description: Détails de l'annonce
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       404:
 *         description: Annonce non trouvée
 */

/**
 * @swagger
 * /ads/listings/{id}:
 *   put:
 *     summary: Modifier une annonce
 *     description: Met à jour une annonce existante
 *     tags: [Ads]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AdCreateRequest'
 *     responses:
 *       200:
 *         description: Annonce modifiée avec succès
 *       403:
 *         description: Non autorisé à modifier cette annonce
 *       404:
 *         description: Annonce non trouvée
 */

/**
 * @swagger
 * /ads/listings/{id}:
 *   delete:
 *     summary: Supprimer une annonce
 *     description: Supprime une annonce
 *     tags: [Ads]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Annonce supprimée avec succès
 *       403:
 *         description: Non autorisé à supprimer cette annonce
 *       404:
 *         description: Annonce non trouvée
 */
const { prisma } = require("../config/database");

class TeamAssigner {
    async assignToTeam(adData, algoResult) {
        try {
            console.log('🔍 Recherche équipe pour catégorie:', adData.category);

            // Déterminer l'équipe basée sur la catégorie et le risque
            let teamSlug = 'general';

            // Équipes spécialisées par catégorie
            const categoryTeams = {
                'vehicules': 'vehicles_team',
                'immobilier': 'real_estate_team',
                'emploi': 'jobs_team',
                'services': 'services_team'
            };

            if (categoryTeams[adData.category]) {
                teamSlug = categoryTeams[adData.category];
            }

            // Priorité haute → équipe expérimentée
            if (algoResult.priority === 'HIGH') {
                teamSlug = 'senior_moderators';
            }

            console.log('🎯 Équipe sélectionnée:', teamSlug);

            // Trouver l'équipe ou la créer si elle n'existe pas
            const team = await this.findOrCreateTeam(teamSlug);

            return {
                teamId: team.id,
                teamName: team.name,
                estimatedWaitTime: '1-24 heures'
            };
        } catch (error) {
            console.error('❌ Erreur assignation équipe:', error);
            // Retourner une équipe par défaut en cas d'erreur
            return {
                teamId: 'default-team',
                teamName: 'Équipe Générale',
                estimatedWaitTime: '1-24 heures'
            };
        }
    }

    async findOrCreateTeam(teamSlug) {
        // D'abord, chercher l'équipe
        let team = await prisma.moderationTeam.findFirst({
            where: {
                slug: teamSlug,
                isActive: true
            }
        });

        // Si l'équipe n'existe pas, la créer
        if (!team) {
            console.log('🆕 Création équipe:', teamSlug);
            team = await this.createDefaultTeam(teamSlug);
        }

        return team;
    }

    async createDefaultTeam(teamSlug) {
        const teamConfigs = {
            'general': {
                name: 'Équipe Générale',
                description: 'Équipe de modération générale',
                color: '#3B82F6'
            },
            'vehicles_team': {
                name: 'Équipe Véhicules',
                description: 'Spécialisée dans les annonces de véhicules',
                color: '#EF4444'
            },
            'real_estate_team': {
                name: 'Équipe Immobilier',
                description: 'Spécialisée dans les annonces immobilières',
                color: '#10B981'
            },
            'jobs_team': {
                name: 'Équipe Emploi',
                description: 'Spécialisée dans les offres d\'emploi',
                color: '#F59E0B'
            },
            'services_team': {
                name: 'Équipe Services',
                description: 'Spécialisée dans les annonces de services',
                color: '#8B5CF6'
            },
            'senior_moderators': {
                name: 'Équipe Sénior',
                description: 'Modérateurs expérimentés pour contenus sensibles',
                color: '#DC2626'
            }
        };

        const config = teamConfigs[teamSlug] || {
            name: `Équipe ${teamSlug}`,
            description: `Équipe de modération ${teamSlug}`,
            color: '#6B7280'
        };

        return await prisma.moderationTeam.create({
            data: {
                slug: teamSlug,
                name: config.name,
                description: config.description,
                color: config.color,
                isActive: true
            }
        });
    }

    async findAvailableTeam(teamSlug) {
        const team = await prisma.moderationTeam.findFirst({
            where: {
                slug: teamSlug,
                isActive: true
            },
            include: {
                _count: {
                    select: {
                        moderatedAds: true,
                    }
                }
            }
        });

        if (!team) {
            throw new Error(`Équipe ${teamSlug} non trouvée`);
        }

        return team;
    }
}

module.exports = TeamAssigner;
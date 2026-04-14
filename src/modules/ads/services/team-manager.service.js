const { prisma } = require("../../../config/database")

class TeamAssigner {
    // Mapping catégorie → équipe spécialisée
    static CATEGORY_TEAMS = {
        'immobilier': 'team-immo',
        'automobile': 'team-auto',
        'electronique': 'team-tech',
        'services': 'team-services',
        'emploi': 'team-emploi',
    }

    async assign(adData, algoResult) {
        // 1. Équipe par catégorie si elle existe
        const categoryTeam = TeamAssigner.CATEGORY_TEAMS[adData.category]

        // 2. File prioritaire si HIGH
        const teamId = algoResult.priority === 'HIGH'
            ? 'team-priority'           // file urgente — délai < 2h
            : categoryTeam ?? 'team-general'

        // 3. Logger l'assignation pour les stats de modération
        await prisma.moderationAssignment.create({
            data: {
                adId: adData.id ?? null,
                teamId,
                priority: algoResult.priority,
                riskScore: algoResult.riskScore,
            }
        }).catch(() => { })  // Non bloquant

        return { teamId, teamName: teamId }
    }
}

module.exports = new TeamAssigner();
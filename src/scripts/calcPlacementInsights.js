const { prisma } = require("../config/database")

const MIN_DAILY_VIEWS = 200
const MIN_CONTACT_RATE = 0.005

function computeTrafficScore(stat) {
    return (
        stat.pageViews * 0.2 +
        stat.searches * 0.4 +
        stat.contactClicks * 1.0
    )
}

async function runPlacementInsights() {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    yesterday.setHours(0, 0, 0, 0)

    const start = new Date(yesterday)
    const end = new Date(yesterday)
    end.setDate(end.getDate() + 1)

    console.log('📊 PlacementInsight:', start.toISOString())

    const stats = await prisma.trafficStat.findMany({
        where: {
            date: {
                gte: start,
                lt: end
            }
        }
    })

    if (!stats.length) {
        console.log('⚠️ Aucun TrafficStat')
        return
    }

    const insights = stats.map(stat => {
        const trafficScore = computeTrafficScore(stat)
        const contactRate =
            stat.pageViews > 0 ? stat.contactClicks / stat.pageViews : 0

        return {
            date: start,
            subdomain: stat.subdomain,
            pageType: stat.pageType,
            city: stat.city,
            category: stat.category,
            device: stat.device,

            trafficScore,
            contactRate,
            monetizable:
                stat.pageViews >= MIN_DAILY_VIEWS &&
                contactRate >= MIN_CONTACT_RATE
        }
    })

    await Promise.all(
        insights.map(insight =>
            prisma.placementInsight.upsert({
                where: {
                    date_subdomain_pageType_city_category_device: {
                        date: insight.date,
                        subdomain: insight.subdomain,
                        pageType: insight.pageType,
                        city: insight.city,
                        category: insight.category,
                        device: insight.device
                    }
                },
                update: insight,
                create: insight
            })
        )
    )

    console.log(`✅ ${insights.length} PlacementInsights calculés`)
}

module.exports = { runPlacementInsights }

const cron = require('node-cron')
const { runPlacementInsights } = require('../scripts/calcPlacementInsights')

exports.startPlacementInsightCron = () => {
    cron.schedule(
        '0 2 * * *', // tous les jours à 02:00
        async () => {
            console.log('⏱️ Cron PlacementInsight START')
            try {
                await runPlacementInsights()
            } catch (err) {
                console.error('❌ Cron PlacementInsight ERROR', err)
            }
        },
        {
            timezone: "UTC"
        }
    )
}

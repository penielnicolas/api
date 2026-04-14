const path = require('path');
const fs = require('fs').promises;

class LocationsService {
    async getCounties() {
        const locationsPath = path.join(__dirname, `../data/json/locations.json`);
        const locationsData = await fs.readFile(locationsPath, 'utf8');
        const parsed = JSON.parse(locationsData);
        if (parsed) {
            return parsed;
        } else {
            return null;
        }
    };

    async getCitiesByCountry(countryCode) {
        const citiesPath = path.join(__dirname, `../data/json/${countryCode}.cities.json`);
        const citiesData = await fs.readFile(citiesPath, 'utf8');
        const parsed = JSON.parse(citiesData);
        if (parsed) {
            return parsed;
        } else {
            return null;
        }
    };

    async getCities() {
        const citiesPath = path.join(__dirname, `../data/json/ci.json`);
        const citiesData = await fs.readFile(citiesPath, 'utf8');
        const parsed = JSON.parse(citiesData);
        if (parsed) {
            return parsed;
        } else {
            return null;
        }
    };

    async getDistricts(cityName) {
        const citiesPath = path.join(__dirname, `../data/json/ci.json`);
        const citiesData = await fs.readFile(citiesPath, 'utf8');
        const parsed = JSON.parse(citiesData);

        return parsed.filter(city =>
            city.admin_name === cityName &&
            city.capital === '' &&
            city.city.toLowerCase() !== cityName.toLowerCase()
        );
    }
};

module.exports = new LocationsService();
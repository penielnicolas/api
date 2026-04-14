class BrandsService{
    async getAll() {
        const response = await fetch('http://localhost:8000/v1/brands');
        if (!response.ok) {
            throw new Error("Failed to load brands");
        }

        return await response.json();
    };
};

module.exports = new BrandsService();
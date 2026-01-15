const axios = require('axios');

async function testTixApi() {
    try {
        // 1. Get Token
        console.log("Fetching Token...");
        const tokenRes = await axios.post('https://api.tix.id/v1/token', {}, {
            headers: { 'Client-Secret': '123456' }
        });
        
        if (!tokenRes.data.success) {
            console.error("Failed to get token:", tokenRes.data);
            return;
        }

        const token = tokenRes.data.results.token;
        console.log("Token received:", token.substring(0, 20) + "...");

        // 2. Get Cities
        console.log("\nFetching Cities...");
        const citiesRes = await axios.get('https://api.tix.id/v1/cities', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        // DEBUG: Print structure
        console.log("Cities Response Keys:", Object.keys(citiesRes.data));
        if (citiesRes.data.results) {
             console.log("Results Keys:", Object.keys(citiesRes.data.results));
        } else {
             console.log("Full Data:", JSON.stringify(citiesRes.data).substring(0, 500));
        }

        // Try to find the array
        let cities = citiesRes.data.results ? (citiesRes.data.results.cities || citiesRes.data.results) : [];
        if (!Array.isArray(cities)) cities = [];

        console.log(`Found ${cities.length} cities.`);
        
        // Filter West Java samples
        const jabarSamples = cities.filter(c => ['BANDUNG', 'BOGOR', 'BEKASI', 'DEPOK'].includes(c.name.toUpperCase()));
        console.log("Jabar Samples:", jabarSamples.map(c => `${c.name} (${c.id})`));

        if (jabarSamples.length > 0) {
            const cityId = jabarSamples[0].id;
            
            // 3. Get Movies for first city
            console.log(`\nFetching Movies for ${jabarSamples[0].name}...`);
            const moviesRes = await axios.get(`https://api.tix.id/v1/movies/now_playing?city_id=${cityId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            console.log(`Found ${moviesRes.data.results.length} movies.`);

            // 4. Get Theaters for first city
            console.log(`\nFetching Theaters for ${jabarSamples[0].name}...`);
            const theatersRes = await axios.get(`https://api.tix.id/v1/theaters?city_id=${cityId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            console.log(`Found ${theatersRes.data.results.length} theaters.`);
            console.log("Sample Theater:", JSON.stringify(theatersRes.data.results[0], null, 2));
        }

    } catch (error) {
        console.error("API Error:", error.message);
        if (error.response) {
            console.error("Status:", error.response.status);
            console.error("Data:", error.response.data);
        }
    }
}

testTixApi();

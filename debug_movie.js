const axios = require('axios');

async function debugMovieStructure() {
    try {
        // 1. Auth
        const tokenRes = await axios.post('https://api.tix.id/v1/token', {}, { headers: { 'Client-Secret': '123456' } });
        const token = tokenRes.data.results.token;
        
        // 2. Get Movies from Bandung (ID from previous test: 973818511275069440)
        const cityId = '973818511275069440'; 
        const moviesRes = await axios.get(`https://api.tix.id/v1/movies/now_playing?city_id=${cityId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        // 3. Print first movie
        if (moviesRes.data.results.length > 0) {
            console.log("Movie Object Sample:", JSON.stringify(moviesRes.data.results[0], null, 2));
        }

    } catch (err) {
        console.error(err);
    }
}

debugMovieStructure();

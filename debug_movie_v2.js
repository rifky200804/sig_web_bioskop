const axios = require('axios');

async function debugMovieKeys() {
    try {
        const tokenRes = await axios.post('https://api.tix.id/v1/token', {}, { headers: { 'Client-Secret': '123456' } });
        const token = tokenRes.data.results.token;
        const cityId = '973818511275069440'; 
        const moviesRes = await axios.get(`https://api.tix.id/v1/movies/now_playing?city_id=${cityId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (moviesRes.data.results.length > 0) {
            const m = moviesRes.data.results[0];
            console.log("Movie Keys:", Object.keys(m));
            console.log("Movie Title Check:", `name='${m.name}', title='${m.title}'`);
            console.log("Movie Genesis Check:", JSON.stringify(m.genres));
        }

    } catch (err) {
        console.error(err);
    }
}

debugMovieKeys();

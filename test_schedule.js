const axios = require('axios');

async function testSchedules() {
    try {
        const tokenRes = await axios.post('https://api.tix.id/v1/token', {}, { headers: { 'Client-Secret': '123456' } });
        const token = tokenRes.data.results.token;
        const cityId = '973818511275069440'; // Bandung
        const movieId = '973822160919330816'; // ID from previous output sample (just guessing, actually I didn't see the ID in the snippet above, let me check the snippet)
        // Wait, the snippet showed ID "1523" inside genre, but the movie ID is likely different.
        // I need to fetch movies again to get a real ID.
        
        const mRes = await axios.get(`https://api.tix.id/v1/movies/now_playing?city_id=${cityId}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const realMovieId = mRes.data.results[0].id;
        console.log("Testing with Movie ID:", realMovieId);

        // Guess 1: Movie Schedules
        try {
            const url = `https://api.tix.id/v1/movies/${realMovieId}/schedules?city_id=${cityId}&date=${new Date().toISOString().split('T')[0]}`;
            // console.log("Trying:", url);
            // const sRes = await axios.get(url, { headers: { 'Authorization': `Bearer ${token}` } });
            // console.log("Success! Keys:", Object.keys(sRes.data));
        } catch (e) { }

        // Guess 2: Theater ID based schedule (reverse)
        // Need a theater ID first.
        const tRes = await axios.get(`https://api.tix.id/v1/theaters?city_id=${cityId}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const theaterId = tRes.data.results[0].id;
        console.log("Testing with Theater ID:", theaterId);

        try {
            const url = `https://api.tix.id/v1/theaters/${theaterId}/schedules?date=${new Date().toISOString().split('T')[0]}`;
            console.log("Trying:", url);
            const sRes = await axios.get(url, { headers: { 'Authorization': `Bearer ${token}` } });
            console.log("Success Guess 2! Keys:", Object.keys(sRes.data));
        } catch (e) { console.log("Failed guess 2:", e.response ? e.response.status : e.message); }

    } catch (err) { console.error(err); }
}
testSchedules();

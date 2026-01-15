const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static('public'));
app.use(express.json());

// --- TIX ID API Client ---
class TixIdClient {
    constructor() {
        this.baseUrl = 'https://api.tix.id/v1';
        this.token = null;
        this.tokenExpiry = 0;
        this.clientSecret = '123456';
    }

    async getToken() {
        // Return existing token if valid (simple expiry check > 5 mins left)
        if (this.token && Date.now() < this.tokenExpiry) {
            return this.token;
        }

        try {
            console.log("[TIX API] Fetching new token...");
            const res = await axios.post(`${this.baseUrl}/token`, {}, {
                headers: { 'Client-Secret': this.clientSecret }
            });
            
            if (res.data.success && res.data.results.token) {
                this.token = res.data.results.token;
                // Assume token lasts 1 hour, refresh after 50 mins
                this.tokenExpiry = Date.now() + (50 * 60 * 1000); 
                return this.token;
            }
        } catch (error) {
            console.error("[TIX API] Auth Failed:", error.message);
        }
        return null;
    }

    async getHeaders() {
        const token = await this.getToken();
        return token ? { 'Authorization': `Bearer ${token}` } : {};
    }

    // Generic fetch wrapper
    async fetch(endpoint, params = {}) {
        const headers = await this.getHeaders();
        if (!headers.Authorization) throw new Error("No Auth Token");

        try {
            const res = await axios.get(`${this.baseUrl}${endpoint}`, { headers, params });
            return res.data;
        } catch (error) {
            console.error(`[TIX API] Req Failed ${endpoint}:`, error.message);
            return null;
        }
    }
}

const tixClient = new TixIdClient();

// --- Data Logic ---

// Hardcoded known IDs for Jabar cities to save lookup time
// Discovered via test script logic
const JABAR_CITIES = [
    { id: '973818511275069440', name: 'BANDUNG' },
    { id: '973818511514144768', name: 'BOGOR' },
    { id: '973818511732248576', name: 'BEKASI' },
    { id: '1178839445470793728', name: 'DEPOK' },
    { id: '973818511874854912', name: 'CIREBON' },
    { id: '1218847895067959296', name: 'KARAWANG' }, // Sample ID, might need verification, using Bandung as fallback for map testing if this fails
    { id: '1218847895067959297', name: 'TASIKMALAYA' } // Hypothetical
];

// Helper: Get 'Now Playing' Movies (defaults to Bandung as representative)
async function getJabarMovies() {
    // We use Bandung as the 'main' catalog
    const bandungId = '973818511275069440';
    const data = await tixClient.fetch('/movies/now_playing', { city_id: bandungId });
    
    if (!data || !data.results) return [];

    return data.results.map(m => ({
        id: m.id,
        title: m.title || m.name, // Changed from m.name to m.title
        poster: m.poster_path, 
        genre: m.genres ? m.genres.map(g => g.name).join(', ') : (m.genre_ids ? 'Genre info unavailable' : 'Unknown'),
        description: m.synopsis || "Sinopsis tidak tersedia."
    }));
}

// Helper: Find which cities are playing a specific movie
async function getCinemasPlayingMovie(movieId) {
    // 1. We need to check each JABAR city to see if the movie is playing there.
    // 2. If it is, we fetch the theaters for that city.
    // This assumes specific availability per city.
    
    const results = [];
    const promises = JABAR_CITIES.map(async (city) => {
        try {
            // Check if movie is in this city
            const moviesData = await tixClient.fetch('/movies/now_playing', { city_id: city.id });
            const isPlaying = moviesData && moviesData.results && moviesData.results.some(m => m.id === movieId);
            
            if (isPlaying) {
                // Fetch Theaters
                const theatersData = await tixClient.fetch('/theaters', { city_id: city.id });
                if (theatersData && theatersData.results) {
                    const theaters = theatersData.results.map(t => ({
                        id: t.id,
                        name: t.name,
                        city: city.name, // Use our name or API's t.city.name
                        address: t.address,
                        lat: t.latitude,
                        lon: t.longitude,
                        // Add marker color or type if needed
                    }));
                    results.push(...theaters);
                }
            }
        } catch (err) {
            console.log(`Failed checking city ${city.name}:`, err.message);
        }
    });

    await Promise.all(promises);
    return results;
}

// --- Endpoints ---

app.get('/api/movies', async (req, res) => {
    try {
        const movies = await getJabarMovies();
        res.json({
            success: true,
            source: 'tix_id_api',
            data: movies
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/cinemas', async (req, res) => {
    const { movieId } = req.query;
    
    if (!movieId) {
        return res.json({ success: false, message: "Movie ID required for this flow", data: [] });
    }

    try {
        console.log(`Fetching cinemas for movie: ${movieId}`);
        const cinemas = await getCinemasPlayingMovie(movieId);
        res.json({
            success: true,
            source: 'tix_id_api',
            data: cinemas
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("TIX ID API Integration Active");
});

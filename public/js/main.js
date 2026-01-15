document.addEventListener('DOMContentLoaded', () => {
    // Theme Management
    const themeToggle = document.getElementById('themeToggle');
    const htmlElement = document.documentElement;

    // Check saved theme or system preference
    const savedTheme = localStorage.getItem('theme');
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    
    // Default to dark if no preference (as per original design)
    const initialTheme = savedTheme || 'dark'; // We default to dark to match original look
    
    if (initialTheme === 'dark') {
        htmlElement.classList.add('dark');
    } else {
        htmlElement.classList.remove('dark');
    }

    // Map Configuration
    const map = L.map('map').setView([-6.9175, 107.6191], 9);
    
    // Tile Layers
    const lightTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    });

    const darkTiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    });

    // Set initial tile layer
    if (initialTheme === 'dark') {
        darkTiles.addTo(map);
    } else {
        lightTiles.addTo(map);
    }

    // Toggle Handler
    themeToggle.addEventListener('click', () => {
        if (htmlElement.classList.contains('dark')) {
            htmlElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
            map.removeLayer(darkTiles);
            lightTiles.addTo(map);
        } else {
            htmlElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
            map.removeLayer(lightTiles);
            darkTiles.addTo(map);
        }
    });

    const cinemaIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // State
    let state = {
        movies: [],
        cinemas: [],
        selectedMovie: null,
        markers: [],
        userLocation: null // { lat, lon }
    };

    // DOM Elements
    const views = {
        movie: document.getElementById('movieView'),
        cinema: document.getElementById('cinemaView')
    };
    
    const elements = {
        movieList: document.getElementById('movieList'),
        cinemaList: document.getElementById('cinemaList'),
        movieSearch: document.getElementById('movieSearch'),
        backBtn: document.getElementById('backToMovies'),
        selectedMovieInfo: document.getElementById('selectedMovieInfo'),
        cinemaCount: document.getElementById('cinemaCount'),
        loadingMap: document.getElementById('loadingMap')
    };

    // --- Logic ---

    async function init() {
        // Try to get user location first
        try {
            const position = await getCurrentPosition();
            state.userLocation = {
                lat: position.coords.latitude,
                lon: position.coords.longitude
            };
            console.log("User Location:", state.userLocation);
            
            // Add user marker
            L.circleMarker([state.userLocation.lat, state.userLocation.lon], {
                radius: 8,
                fillColor: "#3388ff",
                color: "#fff",
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            }).addTo(map).bindPopup("Lokasi Anda");
            
            map.setView([state.userLocation.lat, state.userLocation.lon], 12);

        } catch (error) {
            console.warn("User location denied or unavailable:", error);
        }

        await fetchMovies();
    }

    function getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error("Geolocation not supported"));
            } else {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            }
        });
    }

    function calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Radius of the earth in km
        const dLat = deg2rad(lat2 - lat1);
        const dLon = deg2rad(lon2 - lon1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2); 
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
        const d = R * c; // Distance in km
        return d;
    }

    function deg2rad(deg) {
        return deg * (Math.PI/180);
    }

    async function fetchMovies() {
        try {
            const res = await fetch('/api/movies');
            const result = await res.json();
            if (result.success) {
                state.movies = result.data;
                renderMovies(state.movies);
            }
        } catch (err) {
            console.error(err);
        }
    }

    function renderMovies(movies) {
        elements.movieList.innerHTML = '';
        if (movies.length === 0) {
            elements.movieList.innerHTML = `<div class="text-center text-gray-500 mt-10">Tidak ada film ditemukan</div>`;
            return;
        }

        movies.forEach(movie => {
            const card = document.createElement('div');
            card.className = 'flex space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition group border border-transparent hover:border-gray-200 dark:hover:border-gray-700';
            card.innerHTML = `
                <img src="${movie.poster}" alt="${movie.title}" class="w-20 h-28 object-cover rounded-md shadow-lg group-hover:scale-105 transition-transform duration-300">
                <div class="flex-1">
                    <h3 class="font-bold text-gray-900 dark:text-white group-hover:text-tix-red transition">${movie.title}</h3>
                    <p class="text-xs text-gray-600 dark:text-gray-400 mt-1">${movie.genre}</p>
                    <p class="text-xs text-gray-500 dark:text-gray-500 mt-2 line-clamp-2">${movie.description}</p>
                    <button class="mt-2 text-xs bg-tix-red text-white px-3 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                        Lihat Lokasi
                    </button>
                </div>
            `;
            card.addEventListener('click', () => selectMovie(movie));
            elements.movieList.appendChild(card);
        });
    }

    async function selectMovie(movie) {
        state.selectedMovie = movie;
        
        // Update UI
        views.movie.classList.add('hidden');
        views.cinema.classList.remove('hidden');
        views.cinema.classList.add('flex');

        elements.selectedMovieInfo.innerHTML = `
            <img src="${movie.poster}" class="w-12 h-16 object-cover rounded shadow-sm">
            <div>
                <h3 class="font-bold text-sm text-gray-900 dark:text-white">${movie.title}</h3>
                <p class="text-xs text-gray-600 dark:text-gray-400">${movie.genre}</p>
            </div>
        `;

        // Fetch Cinemas for this movie
        await fetchCinemasForMovie(movie.id);
    }

    async function fetchCinemasForMovie(movieId) {
        elements.loadingMap.classList.remove('hidden');
        elements.cinemaList.innerHTML = '<div class="text-center text-gray-500 py-4">Memuat bioskop...</div>';
        
        try {
            const res = await fetch(`/api/cinemas?movieId=${movieId}`);
            const result = await res.json();
            
            if (result.success) {
                let cinemasData = result.data;
                
                // Calculate distances and sort
                if (state.userLocation) {
                    cinemasData = cinemasData.map(c => {
                        const dist = calculateDistance(state.userLocation.lat, state.userLocation.lon, c.lat, c.lon);
                        return { ...c, distance: dist };
                    });
                    
                    // Sort by distance ASC
                    cinemasData.sort((a, b) => a.distance - b.distance);
                }
                
                state.cinemas = cinemasData;
                renderCinemas(state.cinemas);
            }
        } catch (err) {
            console.error(err);
            elements.cinemaList.innerHTML = '<div class="text-center text-red-500 py-4">Gagal memuat data.</div>';
        } finally {
            elements.loadingMap.classList.add('hidden');
        }
    }

    function renderCinemas(cinemas) {
        // Clear Markers
        state.markers.forEach(m => map.removeLayer(m));
        state.markers = [];
        
        elements.cinemaList.innerHTML = '';
        elements.cinemaCount.textContent = `${cinemas.length} Bioskop menayangkan film ini`;

        if (cinemas.length === 0) {
            elements.cinemaList.innerHTML = `<div class="text-center text-gray-500 py-8">Tidak ada bioskop menayangkan film ini.</div>`;
            return;
        }

        const bounds = L.latLngBounds();

        cinemas.forEach(cinema => {
            // Distance badge string
            const distStr = cinema.distance ? `<span class="bg-green-600 text-white text-[10px] px-1.5 py-0.5 rounded ml-2">${cinema.distance.toFixed(1)} km</span>` : '';

            // Marker
            const marker = L.marker([cinema.lat, cinema.lon], { icon: cinemaIcon })
                .bindPopup(`
                    <div class="font-sans text-gray-800">
                        <div class="flex items-center mb-1">
                            <h3 class="font-bold text-base mr-2">${cinema.name}</h3>
                            ${distStr ? `<span class="text-xs font-bold text-green-700">${cinema.distance.toFixed(1)} km</span>` : ''}
                        </div>
                        <p class="text-xs mb-2 text-gray-600">${cinema.address}</p>
                        <a href="https://www.google.com/maps/dir/?api=1&destination=${cinema.lat},${cinema.lon}" target="_blank" class="block text-center bg-red-600 text-white text-xs px-2 py-1 rounded hover:bg-red-700 transition">
                            Petunjuk Arah
                        </a>
                    </div>
                `);
            marker.addTo(map);
            state.markers.push(marker);
            bounds.extend([cinema.lat, cinema.lon]);

            // List Item
            const item = document.createElement('div');
            item.className = 'card-cinema cursor-pointer group p-3 mb-2 hover:bg-gray-50 dark:hover:bg-gray-900'; 
            item.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="flex items-center">
                         <h3 class="font-bold text-sm text-gray-900 dark:text-white group-hover:text-tix-red transition mr-2">${cinema.name}</h3>
                         ${distStr}
                    </div>
                    <span class="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-800 text-[10px] px-1.5 py-0.5 rounded border">${cinema.city}</span>
                </div>
                <p class="text-gray-600 dark:text-gray-400 text-xs mt-1 line-clamp-2">${cinema.address}</p>
            `;
            
            item.addEventListener('click', () => {
                map.flyTo([cinema.lat, cinema.lon], 16, { duration: 1.5 });
                marker.openPopup();
                document.querySelectorAll('.card-cinema').forEach(el => el.classList.remove('border-tix-red'));
                item.classList.add('border-tix-red');
            });
            
            elements.cinemaList.appendChild(item);
        });

        // Fit bounds only if no user location, or include user location in bounds?
        // Better to focus on cinemas if possible, but if user location is there, show path context.
        if (state.markers.length > 0) {
            // map.fitBounds(bounds, { padding: [50, 50] });
            // If we have user location, make sure it's visible along with nearest cinema
            if (state.userLocation && state.markers[0]) {
                 const nearbyBounds = L.latLngBounds([
                     [state.userLocation.lat, state.userLocation.lon],
                     state.markers[0].getLatLng()
                 ]);
                 map.fitBounds(nearbyBounds, { padding: [50, 50], maxZoom: 14 });
            } else {
                 map.fitBounds(bounds, { padding: [50, 50] });
            }
        }
    }

    // Event Listeners
    elements.backBtn.addEventListener('click', () => {
        views.cinema.classList.add('hidden');
        views.cinema.classList.remove('flex');
        views.movie.classList.remove('hidden');
        
        // Reset map logic if needed, or keep markers?
        // User might want to keep seeing them, but cleaner to maybe reset or zoom out
        // Let's keep markers but zoom out to whole Jabar
        map.setView([-6.9175, 107.6191], 9);
        state.markers.forEach(m => map.removeLayer(m));
        state.markers = [];
    });

    elements.movieSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = state.movies.filter(m => m.title.toLowerCase().includes(query));
        renderMovies(filtered);
    });

    // Start
    init();
});

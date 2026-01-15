const axios = require('axios');

async function checkApi() {
  try {
    console.log('Testing TIX ID API...');
    // Common endpoints for cinema APIs
    const endpoints = [
      'https://api.tix.id/v1/cities',
      'https://api.tix.id/v1/location/cities',
      'https://api.tix.id/v1/cinemas',
      'https://api.tix.id/v1/movies'
    ];

    for (const url of endpoints) {
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36'
          }
        });
        console.log(`Success: ${url}`);
        console.log('Data sample:', JSON.stringify(response.data).substring(0, 200));
      } catch (error) {
        console.log(`Failed: ${url} - ${error.message} - ${error.response ? error.response.status : ''}`);
      }
    }
  } catch (err) {
    console.error(err);
  }
}

checkApi();

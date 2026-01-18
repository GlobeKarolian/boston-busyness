// Cloudflare Worker - API Proxy for BestTime.app
// This keeps the API key secure on the server side

export default {
  async fetch(request, env) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Only handle /api/venues endpoint
    if (!path.startsWith('/api/venues')) {
      return new Response('Not Found', { status: 404 });
    }

    const query = url.searchParams.get('q');
    
    if (!query) {
      return jsonResponse({ error: 'Missing search query parameter "q"' }, 400);
    }

    try {
      // Step 1: Search for venues using BestTime Venue Search
      const searchUrl = new URL('https://besttime.app/api/v1/venues/search');
      searchUrl.searchParams.set('api_key_private', env.BESTTIME_API_KEY);
      searchUrl.searchParams.set('q', query);
      searchUrl.searchParams.set('num', '10');
      searchUrl.searchParams.set('fast', 'false'); // Use normal speed to save credits

      const searchResponse = await fetch(searchUrl.toString(), {
        method: 'POST',
      });

      if (!searchResponse.ok) {
        const errorText = await searchResponse.text();
        console.error('BestTime search error:', errorText);
        return jsonResponse({ error: 'Failed to search venues' }, 500);
      }

      const searchData = await searchResponse.json();
      
      if (searchData.status !== 'OK') {
        return jsonResponse({ error: searchData.message || 'Search failed' }, 500);
      }

      // Step 2: Poll for search results (venue search runs in background)
      const jobId = searchData.job_id;
      const collectionId = searchData.collection_id;
      
      let venues = [];
      let attempts = 0;
      const maxAttempts = 30; // 30 seconds max wait

      while (attempts < maxAttempts) {
        await sleep(1000); // Wait 1 second between polls
        
        const progressUrl = new URL('https://besttime.app/api/v1/venues/progress');
        progressUrl.searchParams.set('api_key_private', env.BESTTIME_API_KEY);
        progressUrl.searchParams.set('job_id', jobId);
        progressUrl.searchParams.set('collection_id', collectionId);

        const progressResponse = await fetch(progressUrl.toString());
        
        if (!progressResponse.ok) {
          attempts++;
          continue;
        }

        const progressData = await progressResponse.json();
        
        if (progressData.job_finished) {
          venues = progressData.venues || [];
          break;
        }
        
        attempts++;
      }

      if (venues.length === 0) {
        // Try to get venues from the venue filter as fallback
        const filterUrl = new URL('https://besttime.app/api/v1/venues/filter');
        filterUrl.searchParams.set('api_key_private', env.BESTTIME_API_KEY);
        filterUrl.searchParams.set('collection_id', collectionId);
        filterUrl.searchParams.set('limit', '10');

        const filterResponse = await fetch(filterUrl.toString());
        
        if (filterResponse.ok) {
          const filterData = await filterResponse.json();
          venues = filterData.venues || [];
        }
      }

      // Format and return venues
      const formattedVenues = venues.map(v => ({
        venue_id: v.venue_id,
        venue_name: v.venue_name,
        venue_address: v.venue_address,
        venue_type: v.venue_types?.[0] || v.venue_type || null,
        day_info: v.day_info || null,
        forecast: v.analysis || null,
        rating: v.rating,
        reviews: v.reviews,
      }));

      return jsonResponse({
        venues: formattedVenues,
        count: formattedVenues.length,
        query: query,
      });

    } catch (error) {
      console.error('Worker error:', error);
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  },
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

# Boston Busyness 🏛️

A web app that helps Bostonians find how busy places are right now and discover better times to visit for smaller crowds.

![Boston Busyness](https://img.shields.io/badge/Built%20for-Boston-0A4D3C)
![Powered by BestTime](https://img.shields.io/badge/Powered%20by-BestTime.app-C9A227)

## Features

- 🔍 **Search any venue** - Coffee shops, restaurants, bars, gyms, museums, and more
- 📊 **Real-time busyness** - See how busy a place is right now
- 📈 **Hourly forecasts** - View busyness patterns throughout the day
- ⏰ **Best time suggestions** - Get recommendations for quieter visit times
- 🗺️ **Filter by neighborhood** - Back Bay, Cambridge, Seaport, and more

## Architecture

- **Frontend**: Static HTML/CSS/JS hosted on GitHub Pages
- **Backend**: Cloudflare Worker (serverless) that proxies BestTime.app API calls
- **Data**: [BestTime.app](https://besttime.app) foot traffic API

```
┌─────────────────┐     ┌─────────────────────┐     ┌─────────────────┐
│  GitHub Pages   │────▶│  Cloudflare Worker  │────▶│  BestTime API   │
│  (Frontend)     │     │  (API Proxy)        │     │  (Data Source)  │
└─────────────────┘     └─────────────────────┘     └─────────────────┘
```

## Setup Instructions

### Prerequisites

1. A [BestTime.app](https://besttime.app) account with API access
2. A [Cloudflare](https://cloudflare.com) account (free tier works)
3. A GitHub account

### Step 1: Fork or Clone This Repository

```bash
git clone https://github.com/YOUR_USERNAME/boston-busyness.git
cd boston-busyness
```

### Step 2: Set Up Cloudflare Worker

1. **Install Wrangler CLI**:
   ```bash
   npm install -g wrangler
   wrangler login
   ```

2. **Deploy the Worker**:
   ```bash
   cd worker
   wrangler deploy
   ```

3. **Add the API Key as a Secret**:
   ```bash
   wrangler secret put BESTTIME_API_KEY
   # When prompted, enter: pri_97c561c5381845cab496fdad0f4ecd11
   ```

4. **Note your Worker URL** (e.g., `https://boston-busyness-api.YOUR_SUBDOMAIN.workers.dev`)

### Step 3: Update Frontend API URL

Edit `index.html` and update the `API_BASE` constant to point to your Cloudflare Worker:

```javascript
const API_BASE = 'https://boston-busyness-api.YOUR_SUBDOMAIN.workers.dev/api/venues';
```

### Step 4: Enable GitHub Pages

1. Go to your repository Settings → Pages
2. Under "Source", select "GitHub Actions"
3. The site will deploy automatically on push to `main`

### Step 5: Set Up GitHub Secrets (for automated deployments)

Go to Settings → Secrets and variables → Actions, and add:

| Secret Name | Value |
|-------------|-------|
| `BESTTIME_API_KEY` | `pri_97c561c5381845cab496fdad0f4ecd11` |
| `CLOUDFLARE_API_TOKEN` | Your Cloudflare API token (with Workers permissions) |

To create a Cloudflare API token:
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/profile/api-tokens)
2. Create Token → Use "Edit Cloudflare Workers" template
3. Copy the token value

## Local Development

### Frontend Only

Simply open `index.html` in a browser. Note: API calls won't work without the Worker running.

### With Worker

```bash
cd worker
wrangler dev
```

This runs the worker locally at `http://localhost:8787`. Update `API_BASE` in the HTML to test locally.

## API Endpoints

### `GET /api/venues?q={search_query}`

Search for venues and get their busyness data.

**Parameters:**
- `q` (required): Search query, e.g., "coffee shops in Back Bay, Boston"

**Response:**
```json
{
  "venues": [
    {
      "venue_id": "ven_xxx",
      "venue_name": "Tatte Bakery",
      "venue_address": "123 Main St, Boston, MA",
      "venue_type": "CAFE",
      "day_info": {
        "day_raw": [0, 0, 0, 0, 0, 0, 15, 25, 45, 60, 75, 80, ...]
      }
    }
  ],
  "count": 10,
  "query": "coffee shops in Back Bay, Boston"
}
```

## BestTime API Credits

The BestTime.app API uses a credit system:
- **Venue Search**: Uses credits to find and forecast venues
- **Caching**: Results are cached to minimize credit usage
- Check [BestTime Pricing](https://besttime.app/api/v1/pricing) for current rates

## Contributing

Contributions welcome! Please open an issue first to discuss proposed changes.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [BestTime.app](https://besttime.app) for the foot traffic data API
- Built with ❤️ for Boston

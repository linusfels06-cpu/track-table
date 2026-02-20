import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Database, CheckCircle, XCircle, Loader2, Utensils, Dumbbell } from 'lucide-react';
import { motion } from 'framer-motion';

// ─── Restaurant brands to query from Nutritionix ────────────────────────────
const NYC_RESTAURANT_BRANDS = [
  { query: 'Shake Shack',       cuisine: 'American Burgers',   neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Sweetgreen',        cuisine: 'Healthy / Salads',   neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'The Halal Guys',    cuisine: 'Middle Eastern',     neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Just Salad',        cuisine: 'Healthy / Salads',   neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Dig Inn',           cuisine: 'American / Healthy', neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Chopt',             cuisine: 'Healthy / Salads',   neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Pret A Manger',     cuisine: 'Sandwiches / Café',  neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Joe and the Juice', cuisine: 'Juices / Café',      neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Chipotle',          cuisine: 'Mexican',            neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'McDonalds',         cuisine: 'American Fast Food', neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Burger King',       cuisine: 'American Fast Food', neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: "Wendy's",           cuisine: 'American Fast Food', neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Five Guys',         cuisine: 'American Burgers',   neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'KFC',               cuisine: 'Fried Chicken',      neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: "Popeyes",           cuisine: 'Fried Chicken',      neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Subway',            cuisine: 'Sandwiches',         neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: "Jersey Mike's",     cuisine: 'Sandwiches',         neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Taco Bell',         cuisine: 'Mexican Fast Food',  neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Starbucks',         cuisine: 'Coffee / Café',      neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: "Dunkin'",           cuisine: 'Coffee / Donuts',    neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Panera Bread',      cuisine: 'Bakery / Café',      neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Pizza Hut',         cuisine: 'Pizza',              neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: "Domino's",          cuisine: 'Pizza',              neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Sbarro',            cuisine: 'Pizza',              neighborhood: 'Multiple NYC Locations', price_range: '$'   },
  { query: 'Dallas BBQ',        cuisine: 'BBQ / American',     neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Olive Garden',      cuisine: 'Italian',            neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Outback Steakhouse',cuisine: 'Steakhouse',         neighborhood: 'Multiple NYC Locations', price_range: '$$$' },
  { query: "Applebee's",        cuisine: 'American',           neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Cheesecake Factory',cuisine: 'American',           neighborhood: 'Multiple NYC Locations', price_range: '$$$' },
  { query: 'IHOP',              cuisine: 'Breakfast',          neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: "Denny's",           cuisine: 'Breakfast / Diner',  neighborhood: 'Multiple NYC Locations', price_range: '$$'  },
  { query: 'Red Lobster',       cuisine: 'Seafood',            neighborhood: 'Multiple NYC Locations', price_range: '$$$' },
  { query: 'Nobu',              cuisine: 'Japanese / Sushi',   neighborhood: 'Tribeca / Midtown',      price_range: '$$$$'},
  { query: "Joe's Pizza",       cuisine: 'Pizza',              neighborhood: 'Greenwich Village',      price_range: '$'   },
  { query: 'Levain Bakery',     cuisine: 'Bakery',             neighborhood: 'Upper West Side',        price_range: '$$'  },
  { query: "Katz's Delicatessen",cuisine: 'Deli',              neighborhood: 'Lower East Side',        price_range: '$$'  },
  { query: 'Peter Luger',       cuisine: 'Steakhouse',         neighborhood: 'Williamsburg',           price_range: '$$$$'},
  { query: 'Carmine\'s',        cuisine: 'Italian',            neighborhood: 'Upper West Side',        price_range: '$$$' },
  { query: "Grimaldi's",        cuisine: 'Pizza',              neighborhood: 'Brooklyn / Multiple',    price_range: '$$'  },
  { query: 'Junior\'s',         cuisine: 'Deli / Diner',       neighborhood: 'Brooklyn / Midtown',     price_range: '$$'  },
];

// ─── NYC Gyms (hardcoded with real addresses) ────────────────────────────────
const NYC_GYMS = [
  // Equinox
  { name: 'Equinox Midtown East',        address: '250 E 54th St, New York, NY 10022',          phone: '(212) 750-4900', website: 'https://www.equinox.com', latitude: 40.7567, longitude: -73.9672 },
  { name: 'Equinox Flatiron',            address: '895 Broadway, New York, NY 10003',            phone: '(212) 780-9300', website: 'https://www.equinox.com', latitude: 40.7394, longitude: -73.9904 },
  { name: 'Equinox Tribeca',             address: '54 Murray St, New York, NY 10007',            phone: '(212) 566-6555', website: 'https://www.equinox.com', latitude: 40.7141, longitude: -74.0086 },
  { name: 'Equinox Upper West Side',     address: '2465 Broadway, New York, NY 10025',           phone: '(212) 721-4200', website: 'https://www.equinox.com', latitude: 40.7915, longitude: -73.9796 },
  { name: 'Equinox Columbus Circle',     address: '10 Columbus Circle, New York, NY 10019',      phone: '(212) 871-0425', website: 'https://www.equinox.com', latitude: 40.7682, longitude: -73.9830 },
  { name: 'Equinox Midtown West',        address: '1633 Broadway, New York, NY 10019',           phone: '(212) 977-8600', website: 'https://www.equinox.com', latitude: 40.7613, longitude: -73.9838 },
  { name: 'Equinox 6th Ave',             address: '1271 6th Ave, New York, NY 10020',            phone: '(212) 397-8000', website: 'https://www.equinox.com', latitude: 40.7597, longitude: -73.9803 },
  { name: 'Equinox East 85th St',        address: '344 Amsterdam Ave, New York, NY 10024',       phone: '(212) 721-4200', website: 'https://www.equinox.com', latitude: 40.7834, longitude: -73.9802 },
  // Planet Fitness
  { name: 'Planet Fitness Union Square', address: '51 E 14th St, New York, NY 10003',            phone: '(212) 460-9400', website: 'https://www.planetfitness.com', latitude: 40.7355, longitude: -73.9906 },
  { name: 'Planet Fitness Washington Hts',address: '4060 Broadway, New York, NY 10032',          phone: '(212) 567-3580', website: 'https://www.planetfitness.com', latitude: 40.8468, longitude: -73.9402 },
  { name: 'Planet Fitness Harlem',        address: '2773 Broadway, New York, NY 10025',          phone: '(212) 222-2640', website: 'https://www.planetfitness.com', latitude: 40.8010, longitude: -73.9682 },
  { name: 'Planet Fitness Bronx',         address: '1400 Eastchester Rd, Bronx, NY 10461',       phone: '(718) 684-7800', website: 'https://www.planetfitness.com', latitude: 40.8456, longitude: -73.8396 },
  // Crunch Fitness
  { name: 'Crunch Fitness Financial Dist',address: '25 Water St, New York, NY 10004',            phone: '(212) 425-5100', website: 'https://www.crunch.com', latitude: 40.7046, longitude: -74.0117 },
  { name: 'Crunch Fitness Noho',          address: '404 Lafayette St, New York, NY 10003',       phone: '(212) 614-0120', website: 'https://www.crunch.com', latitude: 40.7267, longitude: -73.9940 },
  { name: 'Crunch Fitness Midtown',       address: '144 W 38th St, New York, NY 10018',          phone: '(212) 869-7788', website: 'https://www.crunch.com', latitude: 40.7527, longitude: -73.9892 },
  { name: 'Crunch Fitness Upper East Side',address: '1109 2nd Ave, New York, NY 10022',          phone: '(212) 758-3434', website: 'https://www.crunch.com', latitude: 40.7577, longitude: -73.9641 },
  // New York Sports Club (NYSC)
  { name: 'NYSC Park Ave South',          address: '303 Park Ave S, New York, NY 10010',         phone: '(212) 995-9555', website: 'https://www.nysc.com', latitude: 40.7394, longitude: -73.9838 },
  { name: 'NYSC Upper East Side',         address: '151 E 86th St, New York, NY 10028',          phone: '(212) 860-8630', website: 'https://www.nysc.com', latitude: 40.7793, longitude: -73.9548 },
  { name: 'NYSC Upper West Side',         address: '270 Columbus Ave, New York, NY 10023',       phone: '(212) 496-9292', website: 'https://www.nysc.com', latitude: 40.7767, longitude: -73.9814 },
  { name: 'NYSC Lincoln Square',          address: '61 W 62nd St, New York, NY 10023',           phone: '(212) 956-1300', website: 'https://www.nysc.com', latitude: 40.7697, longitude: -73.9834 },
  { name: 'NYSC Midtown West',            address: '566 10th Ave, New York, NY 10036',           phone: '(212) 967-7200', website: 'https://www.nysc.com', latitude: 40.7600, longitude: -73.9968 },
  // LA Fitness
  { name: 'LA Fitness Midtown',           address: '625 8th Ave, New York, NY 10018',            phone: '(212) 629-0102', website: 'https://www.lafitness.com', latitude: 40.7561, longitude: -73.9949 },
  { name: 'LA Fitness Forest Hills',      address: '10818 Queens Blvd, Forest Hills, NY 11375',  phone: '(718) 544-5900', website: 'https://www.lafitness.com', latitude: 40.7222, longitude: -73.8472 },
  // Orangetheory Fitness
  { name: 'Orangetheory Midtown',         address: '16 E 34th St, New York, NY 10016',           phone: '(646) 863-1610', website: 'https://www.orangetheory.com', latitude: 40.7489, longitude: -73.9862 },
  { name: 'Orangetheory Chelsea',         address: '140 8th Ave, New York, NY 10011',            phone: '(646) 863-7150', website: 'https://www.orangetheory.com', latitude: 40.7434, longitude: -74.0002 },
  { name: 'Orangetheory UES',             address: '1540 2nd Ave, New York, NY 10028',           phone: '(646) 930-5680', website: 'https://www.orangetheory.com', latitude: 40.7755, longitude: -73.9550 },
  { name: 'Orangetheory UWS',             address: '2432 Broadway, New York, NY 10024',          phone: '(646) 863-7010', website: 'https://www.orangetheory.com', latitude: 40.7907, longitude: -73.9805 },
  // Barry's Bootcamp
  { name: "Barry's Noho",                 address: '1 Astor Pl, New York, NY 10003',             phone: '(212) 228-1803', website: 'https://www.barrys.com', latitude: 40.7295, longitude: -73.9924 },
  { name: "Barry's Chelsea",              address: '83 11th Ave, New York, NY 10011',            phone: '(646) 449-2990', website: 'https://www.barrys.com', latitude: 40.7478, longitude: -74.0066 },
  { name: "Barry's Flatiron",             address: '167 Madison Ave, New York, NY 10016',        phone: '(212) 696-2227', website: 'https://www.barrys.com', latitude: 40.7454, longitude: -73.9866 },
  // SoulCycle
  { name: 'SoulCycle Midtown West',       address: '450 W 54th St, New York, NY 10019',          phone: '(212) 399-7685', website: 'https://www.soul-cycle.com', latitude: 40.7662, longitude: -73.9926 },
  { name: 'SoulCycle Tribeca',            address: '103 Warren St, New York, NY 10007',          phone: '(212) 619-0400', website: 'https://www.soul-cycle.com', latitude: 40.7148, longitude: -74.0106 },
  { name: 'SoulCycle Upper East Side',    address: '1265 Lexington Ave, New York, NY 10028',     phone: '(212) 289-0800', website: 'https://www.soul-cycle.com', latitude: 40.7774, longitude: -73.9563 },
  { name: 'SoulCycle Flatiron',           address: '31 W 19th St, New York, NY 10011',           phone: '(212) 675-1600', website: 'https://www.soul-cycle.com', latitude: 40.7402, longitude: -73.9943 },
  // Chelsea Piers
  { name: 'Chelsea Piers Fitness',        address: 'Pier 60, W 23rd St, New York, NY 10011',     phone: '(212) 336-6000', website: 'https://www.chelseapiers.com/fitness', latitude: 40.7477, longitude: -74.0098 },
  // YMCA
  { name: 'West Side YMCA',               address: '5 W 63rd St, New York, NY 10023',            phone: '(212) 875-4100', website: 'https://www.ymcanyc.org', latitude: 40.7712, longitude: -73.9828 },
  { name: 'Midtown YMCA',                 address: '333 E 47th St, New York, NY 10017',          phone: '(212) 756-9600', website: 'https://www.ymcanyc.org', latitude: 40.7530, longitude: -73.9704 },
  { name: 'Harlem YMCA',                  address: '180 W 135th St, New York, NY 10030',         phone: '(212) 281-4100', website: 'https://www.ymcanyc.org', latitude: 40.8155, longitude: -73.9408 },
  { name: 'Brooklyn YMCA',                address: '30 3rd Ave, Brooklyn, NY 11217',             phone: '(718) 875-1190', website: 'https://www.ymcanyc.org', latitude: 40.6851, longitude: -73.9882 },
  // Blink Fitness
  { name: 'Blink Fitness Chelsea',        address: '134 W 18th St, New York, NY 10011',          phone: '(212) 967-4700', website: 'https://www.blinkfitness.com', latitude: 40.7408, longitude: -73.9972 },
  { name: 'Blink Fitness Midtown',        address: '30 W 45th St, New York, NY 10036',           phone: '(212) 852-4640', website: 'https://www.blinkfitness.com', latitude: 40.7559, longitude: -73.9792 },
  { name: 'Blink Fitness Harlem',         address: '300 W 145th St, New York, NY 10039',         phone: '(212) 690-3010', website: 'https://www.blinkfitness.com', latitude: 40.8240, longitude: -73.9423 },
  { name: 'Blink Fitness Jackson Heights', address: '74-02 Roosevelt Ave, Jackson Heights, NY 11372', phone: '(718) 505-5205', website: 'https://www.blinkfitness.com', latitude: 40.7484, longitude: -73.8909 },
  // Lifetime Fitness
  { name: 'Life Time Hudson Yards',       address: '35 Hudson Yards, New York, NY 10001',        phone: '(646) 979-6000', website: 'https://www.lifetime.life', latitude: 40.7533, longitude: -74.0018 },
];

// ─── Nutritionix fetch helpers ────────────────────────────────────────────────

async function fetchNutritionixBrand(query, appId, appKey) {
  const url = `https://trackapi.nutritionix.com/v2/search/instant?query=${encodeURIComponent(query)}&branded=true&detailed=true&brand_type=1`;
  const res = await fetch(url, {
    headers: {
      'x-app-id': appId,
      'x-app-key': appKey,
      'x-remote-user-id': '0',
    },
  });
  if (!res.ok) throw new Error(`Nutritionix ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.branded || [];
}

function buildRestaurantEntity(brand, items) {
  const popular_dishes = items.slice(0, 25).map(item => ({
    name: item.food_name,
    calories: Math.round(item.nf_calories || 0),
    protein: Math.round(item.nf_protein || 0),
    carbs: Math.round(item.nf_total_carbohydrate || 0),
    fat: Math.round(item.nf_total_fat || 0),
    price: 0,
  }));

  return {
    name: items[0]?.brand_name || brand.query,
    cuisine_type: brand.cuisine,
    neighborhood: brand.neighborhood,
    address: 'Multiple NYC Locations',
    price_range: brand.price_range,
    rating: 4.0,
    popular_dishes,
    is_custom: false,
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminSeed() {
  const [appId, setAppId] = useState('');
  const [appKey, setAppKey] = useState('');
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [phase, setPhase] = useState(null); // 'restaurants' | 'gyms' | 'done'

  const addLog = (type, message) => {
    setLog(prev => [...prev, { type, message, ts: Date.now() }]);
  };

  const seedRestaurants = async () => {
    const total = NYC_RESTAURANT_BRANDS.length;
    setProgress({ done: 0, total });
    let seeded = 0;
    let skipped = 0;

    for (let i = 0; i < NYC_RESTAURANT_BRANDS.length; i++) {
      const brand = NYC_RESTAURANT_BRANDS[i];
      try {
        const items = await fetchNutritionixBrand(brand.query, appId, appKey);
        if (items.length === 0) {
          addLog('warn', `${brand.query} — no items found in Nutritionix, skipped`);
          skipped++;
        } else {
          const entity = buildRestaurantEntity(brand, items);
          await base44.entities.Restaurant.create(entity);
          addLog('ok', `${entity.name} — ${entity.popular_dishes.length} menu items added`);
          seeded++;
        }
      } catch (err) {
        addLog('error', `${brand.query} — ${err.message}`);
        skipped++;
      }
      setProgress({ done: i + 1, total });
      // Respect Nutritionix rate limit (~30 req/min)
      await new Promise(r => setTimeout(r, 1200));
    }
    addLog('info', `Restaurants done: ${seeded} seeded, ${skipped} skipped.`);
  };

  const seedGyms = async () => {
    setProgress({ done: 0, total: NYC_GYMS.length });
    let seeded = 0;

    for (let i = 0; i < NYC_GYMS.length; i++) {
      try {
        await base44.entities.Gym.create(NYC_GYMS[i]);
        addLog('ok', `${NYC_GYMS[i].name} added`);
        seeded++;
      } catch (err) {
        addLog('error', `${NYC_GYMS[i].name} — ${err.message}`);
      }
      setProgress({ done: i + 1, total: NYC_GYMS.length });
    }
    addLog('info', `Gyms done: ${seeded} / ${NYC_GYMS.length} seeded.`);
  };

  const handleSeedAll = async () => {
    if (!appId.trim() || !appKey.trim()) {
      alert('Enter your Nutritionix App ID and API Key first.');
      return;
    }
    setLog([]);
    setRunning(true);

    addLog('info', `Starting: ${NYC_RESTAURANT_BRANDS.length} restaurant brands + ${NYC_GYMS.length} gyms`);

    setPhase('restaurants');
    await seedRestaurants();

    setPhase('gyms');
    addLog('info', 'Seeding NYC gyms…');
    await seedGyms();

    setPhase('done');
    setRunning(false);
  };

  const handleSeedGymsOnly = async () => {
    setLog([]);
    setRunning(true);
    setPhase('gyms');
    addLog('info', `Seeding ${NYC_GYMS.length} NYC gyms…`);
    await seedGyms();
    setPhase('done');
    setRunning(false);
  };

  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Database className="w-8 h-8 text-blue-600" />
            NYC Data Seeder
          </h1>
          <p className="text-gray-600 mt-1">
            Populates {NYC_RESTAURANT_BRANDS.length} NYC restaurant chains (via Nutritionix) and {NYC_GYMS.length} NYC gyms.
          </p>
        </div>

        {/* Credentials */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Nutritionix Credentials</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Get a free API key at{' '}
              <a href="https://www.nutritionix.com/api" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                nutritionix.com/api
              </a>
              . The free tier covers up to 2 active users.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>App ID</Label>
                <Input
                  className="mt-1 font-mono"
                  placeholder="e.g. a1b2c3d4"
                  value={appId}
                  onChange={e => setAppId(e.target.value)}
                  disabled={running}
                />
              </div>
              <div>
                <Label>API Key</Label>
                <Input
                  className="mt-1 font-mono"
                  placeholder="e.g. 1234abcd…"
                  value={appKey}
                  onChange={e => setAppKey(e.target.value)}
                  disabled={running}
                  type="password"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={handleSeedAll}
            disabled={running}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            {running && phase === 'restaurants' ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Seeding Restaurants…</>
            ) : (
              <><Utensils className="w-4 h-4 mr-2" />Seed Restaurants + Gyms</>
            )}
          </Button>
          <Button
            onClick={handleSeedGymsOnly}
            disabled={running}
            variant="outline"
          >
            {running && phase === 'gyms' ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Seeding Gyms…</>
            ) : (
              <><Dumbbell className="w-4 h-4 mr-2" />Seed Gyms Only</>
            )}
          </Button>
        </div>

        {/* Progress bar */}
        {running && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>{phase === 'restaurants' ? 'Fetching restaurants…' : 'Creating gyms…'}</span>
              <span>{progress.done} / {progress.total} ({pct}%)</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {/* Log */}
        {log.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {phase === 'done' ? 'Completed' : 'Progress Log'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-96 overflow-y-auto font-mono text-sm">
                {log.map((entry, i) => (
                  <div key={i} className={`flex items-start gap-2 ${
                    entry.type === 'ok'    ? 'text-green-700' :
                    entry.type === 'error' ? 'text-red-600'   :
                    entry.type === 'warn'  ? 'text-amber-600' :
                    'text-gray-600'
                  }`}>
                    {entry.type === 'ok'    && <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                    {entry.type === 'error' && <XCircle     className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                    {entry.type === 'warn'  && <span className="w-4 h-4 mt-0.5 flex-shrink-0">⚠</span>}
                    {entry.type === 'info'  && <span className="w-4 h-4 mt-0.5 flex-shrink-0">ℹ</span>}
                    <span>{entry.message}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {phase === 'done' && (
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-6 text-center">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-green-900">All done!</h3>
            <p className="text-green-700 mt-1">
              NYC restaurants and gyms are now available in your app.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

"""Builds data.json for the design from the live Alonovo API and best sellers read from brands' own stores.

usage: python3 build.py bestsellers.jsonl
Overall grades follow the rules in the README: average inside a group, average the groups, at least 2 groups,
running detention or deportation for ICE is an F overall, then a curve inside the company's own category where the best gets an A.
The live Alonovo site does not do this yet, so grades here can differ from it.
"""
import collections, json, pathlib, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

API = 'https://alonovo.cooperation.org/api/'
HERE = pathlib.Path(__file__).parent

def get(path):
    with urllib.request.urlopen(path if path.startswith('http') else API + path, timeout=30) as r:
        return json.load(r)

def every(path):
    out, url = [], path
    while url:
        d = get(url)
        if isinstance(d, list):
            return d
        out += d['results']
        url = d.get('next')
        if not url and d.get('page', 0) < d.get('pages', 0):
            url = f"{path}?page={d['page'] + 1}"
    return out

def letter(score):
    e = score + 1e-9
    for low, step, name in ((.8, 2/30, 'A'), (.3, 1/6, 'B'), (-.1, 2/15, 'C'), (-.5, 2/15, 'D')):
        if e >= low:
            return name + ('+' if e >= low + 2*step else '' if e >= low + step else '-')
    return 'F'

def groups(company, values):
    found = collections.OrderedDict()
    for s in company['value_snapshots']:
        v = values.get(s['value_slug'])
        if v:
            found.setdefault(GROUP.get(s['value_slug']) or v['display_group'] or v['name'], []).append((s, v))
    out = []
    for name, pairs in found.items():
        fail = name == 'ICE Collaboration' and ICE.get(company['name'], {}).get('kind') == 'direct'
        score = -1 if fail else sum(s['score'] for s, _ in pairs) / len(pairs)
        out.append({'n': name, 's': round(score, 3), 'g': 'F' if fail else letter(score), 'x': fail,
                    'i': [{'n': s['value_name'], 'g': s['grade'], 't': s['display_text'], 'u': s['claim_uris']} for s, _ in pairs]})
    return out

def raw(gs):
    if any(g['x'] for g in gs):
        return 'F'
    return sum(g['s'] for g in gs) / len(gs) if len(gs) >= ISSUES else None

def curve(score, ranked):
    if score is None or score == 'F':
        return score
    below = sum(1 for n in ranked if n < score - 1e-9)
    same = sum(1 for n in ranked if abs(n - score) <= 1e-9)
    place, start = 1 - (below + same/2) / len(ranked), 0
    for name, share in (('A', .1), ('B', .25), ('C', .35), ('D', .2)):
        if place < start + share:
            part = (place - start) / share
            return name + ('+' if part < 1/3 else '' if part < 2/3 else '-')
        start += share
    return 'F'

# ice.json: federal contracts, from ice.py. ice_news.json: news reports, quoted, collected by hand
ICE = json.loads((HERE / 'ice.json').read_text()) | json.loads((HERE / 'ice_news.json').read_text())   # direct work is an automatic F, the rest is averaged in
D_TO_F = {'Tobacco', 'Private prisons'}       # never better than D+, and no curve, so better and worse still differ
ISSUES = 2                                    # issues checked before a company gets an overall grade
GROUP = {'low_wage_100': 'Worker Rights'}     # measures that belong to a group they are not in yet on Alonovo

# Draft categories, by name first, then by Alonovo's own sector label.
CATEGORY = {
    'Big stores and groceries': ['Costco', 'Walmart', 'Target', 'Kroger', 'Amazon', 'Dollar General', 'Dollar Tree',
        'Walgreens Boots Alliance', 'CVS Health', 'Marks & Spencer', 'Tesco', "Casey's"],
    'Specialty stores': ['Home Depot', "Lowe's Cos.", 'Best Buy Co. Inc.', 'AutoZone Inc', "O'Reilly Automotive", 'Genuine Parts',
        'Tractor Supply Company', 'Ulta Beauty', 'Williams-Sonoma, Inc.', "Dick's Sporting Goods", 'REI Co-op', 'Advance Auto Parts'],
    'Clothes and shoes': ['Nike, Inc.', 'Gap Inc.', 'Ross Stores', 'TJX Companies Inc.', 'Deckers Brands', 'PVH Corp.',
        'Ralph Lauren Corporation', 'Lululemon Athletica', 'Tapestry, Inc.', 'VF Corporation', 'L Brands Inc.', 'Hanesbrands Inc', 'Under Armour (Class A)'],
    'Food and drink': ['General Mills', 'McCormick & Company', 'Mondelez International', 'Sysco Corp.', 'Archer-Daniels-Midland Co',
        'Cabot Creamery', 'Campbell Soup', 'Conagra Brands', 'Constellation Brands', 'Monster Beverage', 'Hormel Foods', 'J.M. Smucker', 'Keurig Dr Pepper'],
    'Household and beauty': ['Church & Dwight', 'Estée Lauder', 'Procter & Gamble', 'Unilever', 'Bath & Body Works', 'Clorox',
        'Colgate-Palmolive', "L'Oréal", 'Seventh Generation', "Tom's of Maine", 'Newell Brands', 'Whirlpool Corp.', 'Mohawk Industries',
        'Henkel', 'Kimberly-Clark', 'S.C. Johnson'],
    'Restaurants': ['Yum! Brands', 'Darden Restaurants'],
    'Travel': ['Hilton Worldwide Holdings Inc', 'Royal Caribbean Group', 'Carnival Corporation', 'Las Vegas Sands', 'MGM Resorts',
        'Norwegian Cruise Line Holdings', 'Wynn Resorts', 'Expedia', 'American Airlines Group'],
    'Cars': ['Ford Motor Company', 'Aptiv PLC', 'Carmax Inc', 'Carvana'],
    'Technology': ['Garmin Ltd.', 'DoorDash', 'EPAM Systems'],
    'Toys and games': ['Hasbro Inc.'],
    'Tobacco': ['Altria Group Inc', 'Philip Morris International'],
}
SECTOR = {'Apparel': 'Clothes and shoes', 'Food Manufacturing': 'Food and drink', 'Beverages': 'Food and drink', 'Restaurants': 'Restaurants',
          'Technology': 'Technology', 'Information Technology': 'Technology', 'Banking': 'Banks and finance', 'Financials': 'Banks and finance',
          'Conglomerate': 'Banks and finance', 'Automotive': 'Cars', 'Airlines': 'Travel', 'Hospitality': 'Travel',
          'Telecommunications': 'Phone, TV and media', 'Telecommunications/Media': 'Phone, TV and media',
          'Communication Services': 'Phone, TV and media', 'Entertainment': 'Phone, TV and media', 'Logistics': 'Industrials',
          'Manufacturing': 'Industrials', 'Industrials': 'Industrials', 'Services': 'Industrials', 'Defense': 'Industrials', 'Chemicals': 'Materials', 'Materials': 'Materials',
          'Energy': 'Oil and gas', 'Oil & Gas': 'Oil and gas', 'Utilities': 'Utilities', 'Health Care': 'Health care', 'Real Estate': 'Real estate',
          'Private Prisons': 'Private prisons'}

def category(company):
    return next((k for k, names in CATEGORY.items() if company['name'] in names), None) or SECTOR.get(company['sector'])

KINDS = [  # words in the title or the store's own type -> kind, aisle
    (r'shampoo', 'shampoo', 'Hair'), (r'conditioner|detangle|scalp', 'hair care', 'Hair'),
    (r'deodorant', 'deodorant', 'Body'), (r'toothpaste', 'toothpaste', 'Body'), (r'body wash', 'body wash', 'Body'),
    (r'travel pack|daypack|tote', 'bags', 'Bags'), (r'mist|fragrance|glossier you', 'fragrance', 'Fragrance'),
    (r'baby|babe|bathtime', 'baby gifts', 'Baby'), (r'mascara', 'mascara', 'Makeup'),
    (r'conceal|undereye', 'concealer', 'Makeup'),
    (r'brow|blush|bronz|palette|powder|primer|foundation|tint|sponge|brush|lip |makeup|lifter|luminizer', 'makeup', 'Makeup'),
    (r'serum|essence|peel|repair\b.*serum|drying', 'serum', 'Skin'), (r'cleans|rice wash', 'face wash', 'Skin'),
    (r'scrub|exfoli|pads', 'face scrub', 'Skin'), (r'mask', 'face mask', 'Skin'),
    (r'room freshener', 'air freshener', 'Cleaning'), (r'kitchen basics|features collection', 'dish soap', 'Cleaning'),
    (r'earring', 'earrings', 'Jewelry'), (r'beanie|cap\b|hat\b', 'hats', 'Clothes'),
    (r't-shirt|shirt|jacket|hoodie|onesie', 'clothes', 'Clothes'), (r'\brug\b', 'rugs', 'Home'), (r'soap', 'soap', 'Body'),
    (r'candle', 'candles', 'Home'), (r'treats', 'dog treats', 'Pets'), (r'popcorn|munch', 'snacks', 'Snacks'),
    (r'cream|moistur|butter|balm|lotion|\boil\b|resilience|protector', 'moisturizer', 'Skin'),
]
CART = {'Beverages': ('drink mixes', 'Drinks'), 'Jewelry': ('jewelry', 'Jewelry'), 'Apparel': ('clothes', 'Clothes'),
        'Accessories': ('accessories', 'Clothes'), 'Home Décor': ('home', 'Home'), 'Beauty': ('bath', 'Body'),
        'Grocery & Gourmet Food': ('snacks', 'Snacks'), 'Pet Supplies': ('dog treats', 'Pets')}
AISLE = {'snacks': 'Snacks', 'beverages': 'Drinks', 'personal_care': 'Body', 'canned': 'Pantry', 'cleaning': 'Cleaning',
         'frozen': 'Frozen', 'condiments': 'Pantry', 'dairy': 'Dairy', 'meat': 'Meat', 'cereal': 'Pantry', 'toys': 'Toys',
         'paper': 'Cleaning', 'bread': 'Pantry', 'alcohol': 'Drinks', 'pet': 'Pets', 'headphones': 'Tech', 'wearables': 'Tech',
         'kitchen': 'Kitchen', 'tvs': 'Tech', 'streaming': 'Tech', 'gaming': 'Tech', 'phones': 'Tech', 'laptops': 'Tech',
         'footwear': 'Shoes', 'smart_home': 'Tech', 'apparel': 'Clothes', 'speakers': 'Tech', 'spreads': 'Pantry',
         'drinkware': 'Kitchen', 'cameras': 'Tech', 'computer_accessories': 'Tech', 'tablets': 'Tech',
         'home_appliances': 'Home', 'baby': 'Baby', 'batteries': 'Home', 'outdoor': 'Outdoor', 'computers': 'Tech'}
NOT_ALLOWED = {'green_america_certified'}   # terms forbid copying the directory without written permission (read 2026-12-30)
NAMES = {'footwear': 'shoes', 'apparel': 'clothes'}

def kind(text, default):
    for pattern, name, aisle in KINDS:
        if re.search(pattern, text.lower()):
            return name, aisle
    return default

def credit(p):
    """Who took the photo and its license. A photo with neither is left out."""
    c, url = p['image_credit'], p['image_url'] or ''
    if c:
        return {'by': c['author'], 'li': c['license'], 'lu': c['license_url'], 'pg': c['page']}
    host = re.search(r'images\.(open\w+facts\.org)', url)
    if host:
        return {'by': 'Open Food Facts contributors', 'li': 'CC BY-SA 3.0', 'lu': 'https://creativecommons.org/licenses/by-sa/3.0/',
                'pg': f'https://world.{host[1]}/product/{p["barcode"]}' if p['barcode'] else f'https://world.{host[1]}'}

def money(x):
    try:
        return float(x) or None
    except (TypeError, ValueError):
        return None

def main(bestsellers):
    values = {v['slug']: v for v in every('values/') if v['slug'] not in NOT_ALLOWED}
    companies = every('companies/?include_empty=true')  # one with no grade left still has its ICE contracts
    gs = {c['id']: groups(c, values) for c in companies}
    where = {c['id']: category(c) for c in companies}
    by_name = {c['name']: c['id'] for c in companies}
    peers = collections.defaultdict(list)
    for i, g in gs.items():
        if raw(g) is not None:
            if not where[i]:
                raise SystemExit(f"no category for {next(c['name'] for c in companies if c['id'] == i)}")
            peers[where[i]].append(raw(g))
    missing = set(ICE) - set(by_name)
    if missing:
        raise SystemExit(f'in ice.json but not a company: {missing}')
    grade, plain = {}, {}
    for i, g in gs.items():
        score, ranked = raw(g), sorted(s for s in peers[where[i]] if s != 'F')
        if where[i] in D_TO_F and isinstance(score, float):
            grade[i] = plain[i] = letter(min(score, -.2))
            continue
        grade[i] = curve(score, ranked)
        if isinstance(score, float) and score == ranked[-1] and grade[i][0] != 'A':
            grade[i] = 'A-'                                      # someone in every category has an A
        plain[i] = letter(score) if isinstance(score, float) else score
    brands = {b['brand_name']: by_name[b['company_name']] for b in every('brands/') if b['company_name'] in by_name}

    items = []
    for line in open(bestsellers):
        p = json.loads(line)
        price = max(money(p['price']) or 0, money(p['compare_at_price']) or 0) or None   # regular price, not a past sale
        if not p['available'] or not price or 'Build Your Own' in p['title'] or p['company'] not in by_name:
            continue
        if p['store'] == 'www.thebodyshop.com':     # store's currency not confirmed
            continue
        k = kind(f"{p['title']} {p['product_type']}", ('gifts', 'Gifts'))
        items.append({'t': p['title'], 'b': p['company'], 'c': by_name[p['company']], 'k': k[0], 'a': k[1], 'p': price,
                      'm': p['image_url'], 'u': p['url'], 'at': p['read_at'][:10], 'r': p['rank'], 'src': 'best'})
    cats = [c['category'] for c in get('products/categories/')]
    with ThreadPoolExecutor(3) as pool:
        rows = [x for r in pool.map(lambda c: every('products/?category=' + urllib.parse.quote(c)), cats) for x in r]
    for p in {x['id']: x for x in rows}.values():
        cat = p['category']
        items.append({'t': p['name'], 'b': p['brand_name'], 'c': p['company_id'],
                      'k': p['product_type'] or NAMES.get(cat, cat.replace('_', ' ')), 'a': AISLE.get(cat, 'Home'),
                      'p': money(p['typical_price']), 'm': p['image_url'] if credit(p) else None, 'cr': credit(p), 'r': 5, 'src': 'db'})
    seen = set()
    for d in every('deals/'):
        if d['title'] in seen:
            continue
        seen.add(d['title'])
        k = kind(d['title'], CART.get(d['category'], ('home', 'Home')))
        items.append({'t': d['title'], 'b': d['brand_name'], 'c': None, 'k': k[0], 'a': k[1], 'p': money(d['price']),
                      'm': d['image_url'], 'u': d['affiliate_url'] or d['url'], 'at': d['last_seen_at'][:10], 'r': 4,
                      'l': [x for x in d['labels'] if 'Magnet' not in x], 'src': 'maker'})
    for i, p in enumerate(items):
        p['id'] = i
    issues = collections.OrderedDict()
    for v in values.values():
        g = issues.setdefault(GROUP.get(v['slug']) or v['display_group'] or v['name'], [])
        g.append({'n': v['name'], 'd': v['description']})
    out = {'companies': {c['id']: {'n': c['name'], 'k': c['ticker'] or c['id'], 'g': grade[c['id']], 'p': plain[c['id']],
                              'c': where[c['id']], 'n2': len(peers[where[c['id']]]), 'v': gs[c['id']],
                              **({'ice': ICE[c['name']]} if c['name'] in ICE else {})} for c in companies},
           'brands': brands, 'items': items, 'issues': issues}
    (HERE / 'data.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(len(companies), 'companies', len(brands), 'brands', len(items), 'items', collections.Counter(i['a'] for i in items))

main(sys.argv[1])

"""Who works for ICE and what for, in the government's own words. Public federal spending record, no key needed.

usage: python3 ice.py      writes ice.json, one company at a time; companies already in it are skipped (delete it to refresh)
direct   = runs detention or carries out deportation (an automatic F)
indirect = sells ICE something else (averaged into the grade)
"""
import json, pathlib, urllib.request

API, OUT = 'https://api.usaspending.gov/api/v2/search/', pathlib.Path(__file__).parent / 'ice.json'
SINCE = '2024-10-01'
BASE = {'agencies': [{'type': 'awarding', 'tier': 'subtier', 'name': 'U.S. Immigration and Customs Enforcement', 'toptier_name': 'Department of Homeland Security'}],
        'time_period': [{'start_date': SINCE, 'end_date': '2027-12-31'}], 'award_type_codes': ['A', 'B', 'C', 'D']}
# our company name: (kind, name to search, how the recipient's name must start)
WHO = {
    'CoreCivic': ('direct', 'CORECIVIC', ('CORECIVIC',)), 'GEO Group': ('direct', 'GEO GROUP', ('THE GEO GROUP', 'GEO ', 'B.I. INC')),
    'SOSi': ('direct', 'SOS INTERNATIONAL', ('SOS INTERNATIONAL',)), 'Government Support Services': ('direct', 'GOVERNMENT SUPPORT SERVICES', ('GSS - GOVERNMENT',)),
    'Gravitas Investigations': ('direct', 'GRAVITAS', ('GRAVITAS',)), 'Palantir': ('direct', 'PALANTIR', ('PALANTIR',)),
    'L3Harris': ('indirect', 'L3HARRIS', ('L3HARRIS',)), 'Dell': ('indirect', 'DELL', ('DELL ',)), 'Motorola Solutions': ('indirect', 'MOTOROLA', ('MOTOROLA',)),
    'Comcast': ('indirect', 'COMCAST', ('COMCAST',)), 'Ecolab': ('indirect', 'ECOLAB', ('ECOLAB',)), 'UPS': ('indirect', 'UNITED PARCEL SERVICE', ('UNITED PARCEL',)),
    'AT&T': ('indirect', 'AT&T', ('AT&T',)), 'Accenture': ('indirect', 'ACCENTURE', ('ACCENTURE',)), 'Amazon': ('indirect', 'AMAZON', ('AMAZON',)),
    'McKesson Corp.': ('indirect', 'MCKESSON', ('MCKESSON',)), 'General Dynamics': ('indirect', 'GENERAL DYNAMICS', ('GENERAL DYNAMICS',)),
    'Henry Schein': ('indirect', 'HENRY SCHEIN', ('HENRY SCHEIN',)), 'United Rentals, Inc.': ('indirect', 'UNITED RENTALS', ('UNITED RENTALS',)),
    'Agilent Technologies': ('indirect', 'AGILENT', ('AGILENT',)), 'Marriott': ('indirect', 'MARRIOTT INTERNATIONAL', ('MARRIOTT',)), 'Mettler Toledo': ('indirect', 'METTLER', ('METTLER',)),
}

def post(path, body):
    req = urllib.request.Request(API + path, json.dumps(body).encode(), {'content-type': 'application/json'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)

saved = json.loads(OUT.read_text()) if OUT.exists() else {}
for name, (kind, search, starts) in WHO.items():
    if name in saved:
        continue
    f = {**BASE, 'recipient_search_text': [search]}
    mine = lambda who: (who or '').upper().startswith(starts)
    awards = post('spending_by_award/', {'filters': f, 'limit': 50, 'sort': 'Award Amount', 'order': 'desc',
        'fields': ['Award ID', 'Recipient Name', 'Award Amount', 'Description', 'Start Date', 'End Date', 'generated_internal_id']})['results']
    paid = post('spending_by_category/recipient/', {'filters': f, 'limit': 50, 'page': 1})['results']
    awards = [a for a in awards if mine(a['Recipient Name'])]
    if not awards:
        raise SystemExit(f'no award found for {name}')
    saved[name] = {'kind': kind, 'since': SINCE, 'paid': round(sum(p['amount'] for p in paid if mine(p['name']))), 'count': len(awards),
        'awards': [{'to': a['Recipient Name'], 'usd': round(a['Award Amount'] or 0), 'what': a['Description'], 'from': a['Start Date'], 'until': a['End Date'],
                    'url': 'https://www.usaspending.gov/award/' + a['generated_internal_id']} for a in awards[:6]]}
    OUT.write_text(json.dumps(saved, ensure_ascii=False, indent=1))
    print(name, kind, saved[name]['count'], 'awards', saved[name]['paid'], flush=True)

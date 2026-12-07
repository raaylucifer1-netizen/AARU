import urllib.request
import re

url = 'https://originkit.dev/components/spin-carousel'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
with urllib.request.urlopen(req) as resp:
    html = resp.read().decode('utf-8')

with open('originkit_page.html', 'w', encoding='utf-8') as out:
    out.write(html)

print("Saved originkit_page.html, length:", len(html))
# Let's search for keywords in the page
for kw in ['rotateY', 'translateZ', 'carousel', 'radius', 'wheel', 'drag', 'momentum', 'inertia']:
    print(f"'{kw}' count: {html.lower().count(kw)}")

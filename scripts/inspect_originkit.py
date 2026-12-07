with open('originkit_page.html', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = re.findall(r'(\{[^{}]*?"name"\s*:\s*"spin-carousel"[^{}]*?\})', text)
print("Name matches:", len(matches))
for m in matches[:5]:
    print(m)

# Find any JSON blocks
scripts = re.findall(r'<script[^>]*>(.*?)</script>', text, re.DOTALL)
print(f"Inline scripts: {len(scripts)}")
for i, s in enumerate(scripts):
    if 'spin-carousel' in s or 'momentum' in s:
        print(f"Script {i} matches! len: {len(s)}")
        with open(f'script_{i}.js', 'w', encoding='utf-8') as sf:
            sf.write(s)

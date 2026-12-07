import json
import os

with open('script_38.js', 'r', encoding='utf-8') as f:
    text = f.read()

marker = 'RadialCardCarousel'
pos = text.find(marker)
print(f"Marker found at {pos}")

# The string start quote before marker
start_quote = text.rfind('"', 0, pos)
print(f"Start quote at {start_quote}")

# Find ending quote
idx = start_quote + 1
while idx < len(text):
    ch = text[idx]
    if ch == '"':
        # count preceding backslashes
        bs = 0
        p = idx - 1
        while p >= start_quote and text[p] == '\\':
            bs += 1
            p -= 1
        if bs % 2 == 0:
            end_quote = idx
            break
    idx += 1

print(f"End quote at {end_quote}")

raw_json = text[start_quote:end_quote+1]
try:
    code = json.loads(raw_json)
    print(f"Successfully JSON decoded! Length: {len(code)}")
    os.makedirs('components/originkit', exist_ok=True)
    with open('components/originkit/spin-carousel.tsx', 'w', encoding='utf-8') as out:
        out.write(code)
    print("Wrote components/originkit/spin-carousel.tsx")
except Exception as e:
    print(f"Decode error: {e}")

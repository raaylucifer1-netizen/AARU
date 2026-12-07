with open('script_38.js', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = [m.start() for m in re.finditer(r'carousel|wheel|spin|momentum', text, re.I)]
print(f"Total keyword matches: {len(matches)}")
for idx in matches[:10]:
    print("--- SNIPPET ---")
    print(text[max(0, idx - 80):min(len(text), idx + 180)])

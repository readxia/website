"""Draws the mascots: for now, a stick figure in a different color for each one.

python tools/draw-mascots.py
Colors are up to you. The ids have to match the ones in assets/js/pizza-settings.js.
They stand still. The dancing is .is-dancing in styles.css, which is much quicker than a picture that moves by itself.
"""
import os

COLORS = {
    'margherita': '#ff4d4d', 'truffle': '#a77bff', 'basil': '#43c46b',
    'diavola': '#ff8c3a', 'quattro': '#ffd23f', 'burrata': '#8fe3ff', 'napoli': '#4a8dff',
    'calzone': '#1fc7b6', 'honey': '#f4f1ea', 'prosciutta': '#ff8fc7',
}

PICTURE = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 460">
<g fill="none" stroke="{color}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round">
<circle cx="150" cy="100" r="46"/>
<path d="M150 146V292M150 292L100 420M150 292L200 420"/>
<path d="M150 190L72 262"/>
<path d="M150 190L228 262"/>
</g>
</svg>
'''

folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'pizza', 'mascots')
os.makedirs(folder, exist_ok=True)
for name, color in COLORS.items():
    with open(os.path.join(folder, name + '.svg'), 'w', newline='\n') as f:
        f.write(PICTURE.format(color=color))

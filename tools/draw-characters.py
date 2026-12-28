"""Draws every treasury character into assets/pizza/characters/<id>.svg

Run it from the website folder:  python tools/draw-characters.py
Each character is one line in CAST at the bottom: change a hairstyle, outfit or colour and
run it again. They dance by themselves. Adding #still to a picture's address stops the dance.
Everyone here is an adult.
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'pizza', 'characters')
GOLD = '#f2c14e'


def mix(a, b, t):
    a, b = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def dark(c, t=.4): return mix(c, '#1d1026', t)
def light(c, t=.4): return mix(c, '#ffffff', t)
def p(d, fill, line=None, w=1.3, more=''):
    if line is None: line = dark(fill, .5)
    stroke = '' if line == '' else f' stroke="{line}" stroke-width="{w}"'
    return f'<path d="{d}" fill="{fill}"{stroke} {more}/>'
def l(d, c, w=1.2, more=''): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" {more}/>'
def o(x, y, rx, fill, ry=None, line=None, w=1.2):
    if line is None: line = dark(fill, .5)
    stroke = '' if line == '' else f' stroke="{line}" stroke-width="{w}"'
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry or rx}" fill="{fill}"{stroke}/>'
def both(s): return s + f'<g transform="scale(-1 1)">{s}</g>'
def star(x, y, r, c): return f'<path d="M{x} {y-r}Q{x} {y} {x+r} {y}Q{x} {y} {x} {y+r}Q{x} {y} {x-r} {y}Q{x} {y} {x} {y-r}Z" fill="{c}"/>'


# ------------------------------------------------------------------ body
SIDE_F = 'C-28 160 -29.5 166 -27 173 C-23 183 -17.5 188 -17.5 201'
SIDE_F_R = 'L17.5 201 C17.5 188 23 183 27 173 C29.5 166 28 160 29 152'
SIDE_M = 'C-36 172 -29 186 -27 205'
SIDE_M_R = 'L27 205 C29 186 36 172 39 156'
LEG = 'M-30 226 C-31 262 -26 290 -23.5 312 C-26 336 -21 366 -18.5 394 L-9 394 C-6.5 366 -5.5 336 -7.5 312 C-4 290 -1 262 0 234Z'

def torso(c):
    s = c['skin']
    if c['m']:
        d = f'M-9 106 L-9 120 C-14 129 -30 130 -39 137 C-44 142 -42 150 -39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 14 129 9 120 L9 106Z'
    else:
        d = f'M-6.5 106 L-6.5 121 C-9 128 -20 130 -28 134 C-34 137 -33 146 -29 152 {SIDE_F} {SIDE_F_R} C33 146 34 137 28 134 C20 130 9 128 6.5 121 L6.5 106Z'
    shade = p('M-7 112 C-4 119 4 121 7 112 L7 120 C3 128 -4 128 -7 120Z', dark(s, .22), '')
    return p(d, s, dark(s, .42)) + shade + l('M-5 133 C-10 132 -16 133 -21 136 M5 133 C10 132 16 133 21 136', dark(s, .25), 1)

def limb(a, b, n, fill, line=None):
    # the outline leaves the top open, so the arm runs into the shoulder without a seam
    return p(f'M{-a} 0 C{-a} {-a*1.2} {a} {-a*1.2} {a} 0 L{b} {n} C{b} {n+b} {-b} {n+b} {-b} {n}Z', fill, '') + \
        l(f'M{-a} {-a*.3} L{-b} {n} C{-b} {n+b} {b} {n+b} {b} {n} L{a*.8+b*.2} {n*.2}', line or dark(fill, .5), 1.3)

def hand(fill, m):
    k = 1.25 if m else 1
    return f'<g transform="translate(0 41) scale({k})">' + p('M-3.6 0 C-6 4 -5.5 9 -3.5 13 C-2 16 2 16.5 3.2 13 C5 9 5 4 3.6 0Z', fill, dark(fill, .42)) + \
        p('M3.4 2.5 C7 3.5 8 8 6.2 10.5 C4.5 11 4 8 3.4 6Z', fill, dark(fill, .42)) + l('M-1.6 9.5 L-1.5 14 M1 9.5 L1.2 14', dark(fill, .3), .8) + '</g>'

POSES = {   # shoulder and elbow angles, then how far each swings. Left arm, right arm
    'hip':   ((128, 34, 13, 18), (40, -108, 4, 5)),
    'wave':  ((134, 26, 14, 20), (134, 26, -14, -20)),
    'swing': ((34, -34, 17, 24), (34, -34, -17, -24)),
    'sass':  ((40, -108, 5, 6), (40, -108, -5, -6)),
    'grace': ((116, 44, 12, 16), (14, -136, 5, 8)),
    'open':  ((66, 28, 13, 22), (66, 28, -13, -22)),
}

def arm(c, side):
    m, s = c['m'], c['skin']
    a = (9.2, 7.4, 6) if m else (6.4, 5.2, 3.8)
    x, y = (-37, 145) if m else (-28, 141)
    up, low = c['fit']['ua'](a), c['fit']['fa'](a)
    held = c.get('prop', '') if side == 'L' else ''
    glove = c['fit'].get('glove') or s
    out = f'<g transform="translate({x} {y})"><g class="u{side}">' + limb(a[0], a[1], 45, s, dark(s, .42)) + \
        f'<g transform="translate(0 45)"><g class="f{side}">' + (PROPS[held](c) if held else '') + limb(a[1], a[2], 42, s, dark(s, .42)) + hand(glove, m) + low + '</g></g>' + up + '</g></g>'
    return out if side == 'L' else f'<g transform="scale(-1 1)">{out}</g>'

def none(a): return ''
def bangle(col=GOLD): return lambda a: p(f'M{-a[2]-1.6} 33 L{a[2]+1.6} 33 L{a[2]+1.4} 38 L{-a[2]-1.4} 38Z', col)
def long_ua(col): return lambda a: limb(a[0]+2, a[1]+2, 45, col)
def long_fa(col, cuff): return lambda a: limb(a[1]+2, a[2]+2.2, 36, col) + p(f'M{-a[2]-3.4} 33 L{a[2]+3.4} 33 L{a[2]+3} 41 L{-a[2]-3} 41Z', cuff)
def rolled(col): return lambda a: p(f'M{-a[1]-2} -4 L{a[1]+2} -4 L{a[1]+2.6} 12 L{-a[1]-2.6} 12Z', light(col, .2))
def short(col, n=20): return lambda a: p(f'M{-a[0]-2} 0 C{-a[0]-2} -11 {a[0]+2} -11 {a[0]+2} 0 L{a[0]+3} {n} L{-a[0]-3} {n}Z', col)
def puff(col): return lambda a: p('M-9 -5 C-19 2 -17 17 -8 20 L7 20 C15 15 15 0 7 -7 C2 -11 -5 -10 -9 -5Z', col) + p('M-8 18 L8 18 L7 23 L-7 23Z', light(col, .35)) + l('M-9 3 C-8 9 -6 13 -4 17 M2 0 C3 8 2 13 1 17', dark(col, .3), 1)
def off(col): return lambda a: p('M-11 9 C-7 5 7 5 10 9 L12 21 C6 25 -8 25 -13 21Z', col) + l('M-6 9 L-7 22 M1 8 L0 23 M6 9 L7 21', dark(col, .28), 1)
def glove_ua(col): return lambda a: p(f'M{-a[1]-1.8} 32 L{a[1]+1.8} 32 L{a[1]+1} 49 L{-a[1]-1} 49Z', col)
def glove_fa(col): return lambda a: limb(a[1]+.8, a[2]+.8, 41, col)
def wide_ua(col): return lambda a: limb(a[0]+3, a[1]+4, 44, col)
def wide_fa(col, trim): return lambda a: p('M-9 -3 C-4 -8 5 -8 9 -3 L18 33 C8 40 -8 41 -17 35Z', col) + p('M18 33 C8 40 -8 41 -17 35 L-15.6 29 C-6 35 8 34 16.6 27.5Z', trim)


# ------------------------------------------------------------------ legs, skirts, shoes
def legs(c, over=None):
    """over draws clothes on one leg. The right leg steps out a little."""
    s = c['skin']
    one = p(LEG, s, dark(s, .42)) + l('M-19 309 C-17 313 -13 313 -11 309', dark(s, .25), 1) + (over or '')
    hips = p('M-17.5 196 C-18 208 -29 213 -31 230 C-20 241 20 241 31 230 C29 213 18 208 17.5 196Z', s, dark(s, .42))
    return one + f'<g transform="scale(-1 1) rotate(3 -15 230)">{one}</g>' + hips

def heels(col): return p('M-20 389 C-15 393 -12 393 -8 389 C-5 398 -6 408 -10 414 C-13 417 -18 417 -20 413 C-23 406 -22 396 -20 389Z', col) + p('M-17.5 391 C-15 397 -12 397 -10.5 391 L-12 402 C-13 404 -15 404 -16 402Z', light(col, .45), '')
def boots(col, top=318, trim=None):
    return p(f'M-26 {top} C-27 342 -23 370 -20.5 392 C-24 405 -22 416 -14 416 C-6 416 -5.5 405 -7.5 392 C-5 370 -4 342 -6 {top} C-12 {top+4} -20 {top+4} -26 {top}Z', col) + \
        p(f'M-27 {top-3} C-20 {top+2} -12 {top+2} -5 {top-3} L-5.4 {top+7} C-12 {top+11} -20 {top+11} -26.6 {top+7}Z', trim or light(col, .3)) + l(f'M-20 {top+16} C-20 352 -18 376 -16 396', light(col, .35), 1.6, 'opacity=".7"')
def sneaks(col): return p('M-22 392 C-16 396 -11 396 -5 392 C-3 402 -3 409 -4 413 L-24 413 C-25 407 -24 399 -22 392Z', col) + p('M-25 410 L-3 410 L-3 416 L-25 416Z', '#f7f3ee') + l('M-18 399 L-10 399 M-18 403 L-10 403', '#ffffff', 1.4)
def stocking(col, top=284): return p(f'M-26.5 {top} C-25 300 -24.5 306 -23.5 312 C-26 336 -21 366 -18.5 394 L-9 394 C-6.5 366 -5.5 336 -7.5 312 C-6.5 302 -5 292 -4 {top}Z', col) + p(f'M-27 {top-3} L-3.6 {top-3} L-4 {top+4} L-26.6 {top+4}Z', light(col, .3))
def trouser(col, m=False):
    d = 'M-31 214 C-34 262 -31 300 -29 335 L-27 401 L-5 401 L-3 335 C-2 296 0 262 1 232Z' if m else 'M-31 216 C-34 258 -29 296 -27 330 L-26 401 L-5 401 L-3 330 C-2 292 -1 262 1 232Z'
    return p(d, col) + l('M-17 262 C-17 310 -16 360 -16 398', dark(col, .25), 1.1)
def trousers(c, col, shoe, m=False):
    one = shoe + trouser(col, m)
    top = p('M-26 200 C-28 208 -31 214 -32 230 C-18 244 18 244 32 230 C31 214 28 208 26 200Z' if m else 'M-18 198 C-19 208 -30 212 -32 230 C-18 244 18 244 32 230 C30 212 19 208 18 198Z', col, '') 
    return one + f'<g transform="scale(-1 1) rotate(3 -15 230)">{one}</g>' + top + l('M0 226 L0 240', dark(col, .4), 1.2)
def belt(col, y=199, w=18.5, h=7): return p(f'M{-w} {y} C{-w/2} {y+3} {w/2} {y+3} {w} {y} L{w+1.5} {y+h} C{w/2} {y+h+3} {-w/2} {y+h+3} {-w-1.5} {y+h}Z', col)

def gown_back(col): return p('M4 220 L30 220 C38 280 46 340 58 402 C38 413 8 412 -6 404Z', dark(col, .28))
def gown(col, trim):
    d = 'M-17.5 198 C-19 210 -30 214 -32 232 C-37 285 -46 345 -60 402 C-38 414 -10 414 6 406 C2 350 3 302 15 262 C23 252 32 244 32 232 C30 214 19 210 17.5 198 C8 202 -8 202 -17.5 198Z'
    return p(d, 'url(#cloth)', dark(col, .5)) + l('M-60 402 C-38 414 -10 414 6 406 C2 350 3 302 15 262 C23 252 32 244 32 232', trim, 3) + \
        l('M-20 240 C-26 290 -34 350 -42 402 M-6 246 C-10 300 -16 350 -20 406 M8 250 C-2 290 -4 350 -4 404', dark(col, .25), 1.2)
def flare(col, trim, n=284):
    d = f'M-17.5 198 C-22 214 -46 246 -57 {n-6} C-50 {n+3} -44 {n} -38 {n+2} C-31 {n+8} -24 {n+2} -19 {n+4} C-12 {n+9} -6 {n+3} 0 {n+5} C6 {n+3} 12 {n+9} 19 {n+4} C24 {n+2} 31 {n+8} 38 {n+2} C44 {n} 50 {n+3} 57 {n-6} C46 246 22 214 17.5 198 C8 202 -8 202 -17.5 198Z'
    under = p(d, light(col, .55), '', more='transform="translate(0 6)"')
    return under + p(d, 'url(#cloth)', dark(col, .5)) + l(f'M-57 {n-6} C-50 {n+3} -44 {n} -38 {n+2} C-31 {n+8} -24 {n+2} -19 {n+4} C-12 {n+9} -6 {n+3} 0 {n+5} C6 {n+3} 12 {n+9} 19 {n+4} C24 {n+2} 31 {n+8} 38 {n+2} C44 {n} 50 {n+3} 57 {n-6}', trim, 2.4) + \
        l(f'M-14 208 C-20 232 -32 256 -38 {n} M-6 210 C-8 236 -15 262 -19 {n+2} M0 212 L0 {n+3} M6 210 C8 236 15 262 19 {n+2} M14 208 C20 232 32 256 38 {n}', dark(col, .28), 1.1)
def pencil(col, trim, n=292):
    return p(f'M-17.5 198 C-19 210 -31 214 -32.5 232 C-34 256 -31 276 -28 {n} L10 {n} L14 {n-26} L18 {n} L34 {n-2} C34 270 35 250 32.5 232 C31 214 19 210 17.5 198 C8 202 -8 202 -17.5 198Z', 'url(#cloth)', dark(col, .5)) + l(f'M-28 {n} L10 {n} L14 {n-26} L18 {n} L34 {n-2}', trim, 2.2)
def robe_low(col, trim):
    return p('M-19 198 C-24 212 -33 220 -34 240 C-36 290 -36 340 -38 392 C-20 400 20 401 40 392 C38 340 37 290 34 240 C33 220 24 212 19 198Z', 'url(#cloth)', dark(col, .5)) + \
        p('M4 204 C8 262 14 330 24 397 L40 392 L38 386 L31 388 C22 330 14 262 10 204Z', trim) + both(p('M-30 300 q5 -7 10 0 q5 7 -5 10 q-9 -2 -5 -10Z', light(col, .5), '')) + both(o(-22, 352, 5, light(col, .5), line='') + o(-22, 352, 2, trim, line=''))


# ------------------------------------------------------------------ outfits: each returns its layers
def bodice(neck, col, end=''):
    top = {
        'heart': 'C22 145 9 144 0 154 C-9 144 -22 145 -29 152',
        'halter': 'C21 146 12 134 7 121 L-7 121 C-12 134 -21 146 -29 152',
        'vee': 'C33 146 34 137 28 133.5 C22 131 15 129 10 127 L0 160 L-10 127 C-15 129 -22 131 -28 133.5 C-34 137 -33 146 -29 152',
        'high': 'C33 146 34 137 28 133.5 C20 130 10 128 7.5 117 C3 120 -3 120 -7.5 117 C-10 128 -20 130 -28 133.5 C-34 137 -33 146 -29 152',
        'square': 'L25 147 L17 131 L12 130 L11 147 L-11 147 L-12 130 L-17 131 L-25 147 L-29 152',
    }[neck]
    return p(f'M-29 152 {SIDE_F} {SIDE_F_R} {top}Z', 'url(#cloth)', dark(col, .5)) + l('M-22 171 C-16 176 -7 176 -2 170 M22 171 C16 176 7 176 2 170', dark(col, .3), 1.1)

def fit(c):
    a, b, t = c['col'][:3]           # main colour, second colour, trim
    k = c['fit_name']
    f = dict(back='', low='', top='', ua=none, fa=none)
    if k == 'gown':
        f.update(back=gown_back(a), low=legs(c, heels(t)) + gown(a, t), top=bodice('heart', a) + l('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', t, 2.4) + belt(t), ua=off(b), fa=bangle(t))
    elif k == 'opera':
        f.update(back=gown_back(a), low=legs(c, heels(b)) + gown(a, t), top=bodice('halter', a) + l('M0 124 L0 196', t, 1.4) + o(0, 126, 3.4, t) + belt(b) + o(0, 204, 4.5, t), ua=glove_ua(b), fa=glove_fa(b), glove=b)
    elif k == 'cocktail':
        f.update(low=legs(c, heels(b)) + flare(a, t), top=bodice('heart', a) + l('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', t, 2.4) + belt(b) + p('M0 200 L-11 195 L-11 209Z M0 200 L11 195 L11 209Z', b) + o(0, 202, 3, t), ua=puff(b), fa=bangle(t))
    elif k == 'qipao':
        f.update(back=gown_back(a), low=legs(c, heels(t)) + gown(a, t), top=bodice('high', a) + l('M7 121 C4 132 14 140 28 146', t, 2.2) + o(9, 134, 2, t) + o(18, 141, 2, t) + p('M-8 116 C-3 120 3 120 8 116 L8 124 C3 127 -3 127 -8 124Z', t) + star(-13, 158, 9, t) + star(-6, 181, 6, light(a, .5)) + belt(t, h=4), ua=short(a, 9), fa=bangle(t))
    elif k == 'idol':
        f.update(low=legs(c, stocking(b) + boots(a, 330, t)) + flare(a, t, 272), top=bodice('square', b) + p('M-29 152 C-33 146 -34 137 -28 133.5 L-14 130 C-17 150 -15 166 -13 182 L-23 184 C-29 176 -29 160 -29 152Z M29 152 C33 146 34 137 28 133.5 L14 130 C17 150 15 166 13 182 L23 184 C29 176 29 160 29 152Z', a) + p('M0 150 L-10 144 L-10 157Z M0 150 L10 144 L10 157Z', t) + o(0, 150, 3, light(t, .4)) + belt(t), ua=puff(a), fa=long_fa(b, t))
    elif k == 'chef':
        f.update(low=legs(c, stocking(dark(b, .15), 300) + heels(a)) + pencil(b, t), top=bodice('high', a) + p('M-7 127 L-13 201 L13 201 L7 127Z', light(a, .5), dark(a, .4)) + ''.join(o(x, y, 2, t) for x in (-7, 7) for y in (145, 160, 175, 190)) + p('M-9 119 L0 127 L9 119 L13 131 L0 139 L-13 131Z', b) + belt(b), ua=long_ua(a), fa=long_fa(a, b))
    elif k == 'blazer':
        f.update(low=trousers(c, a, heels(t)), top=bodice('square', b) + p('M-29 152 C-33 146 -34 137 -28 133.5 L-10 128 L-2 178 L-4 212 L-28 214 C-26 200 -20 194 -21 186 C-28 176 -28 160 -29 152Z M29 152 C33 146 34 137 28 133.5 L10 128 L2 178 L4 212 L28 214 C26 200 20 194 21 186 C28 176 28 160 29 152Z', 'url(#cloth)', dark(a, .5)) + both(p('M-11 128 L-20 134 L-19 146 L-14 146 L-2 178Z', light(a, .16), dark(a, .5))) + o(0, 184, 2.2, t) + p('M-24 156 l7 -3 l1 5 l-7 3Z', t), ua=long_ua(a), fa=long_fa(a, t))
    elif k == 'street':
        f.update(low=trousers(c, a, sneaks(t)) + both(p('M-33 268 L-20 270 L-20 290 L-32 288Z', dark(a, .12))), top=p('M-29 152 C-28 160 -29.5 166 -27 173 L-25 179 C-10 184 10 184 25 179 L27 173 C29.5 166 28 160 29 152 C24 147 19 140 17 131 L12 130 C11 146 -11 146 -12 130 L-17 131 C-19 140 -24 147 -29 152Z', b) + belt(t, 200, 19, 5) + both(p('M-28 133.5 C-34 137 -34 146 -30 152 C-32 170 -30 184 -31 194 L-20 196 C-19 176 -21 150 -16 130Z', c['col'][3] if len(c['col']) > 3 else light(a, .25))), ua=long_ua(c['col'][3] if len(c['col']) > 3 else light(a, .25)), fa=long_fa(c['col'][3] if len(c['col']) > 3 else light(a, .25), t))
    elif k == 'kimono':
        f.update(low=legs(c, heels(t)) + robe_low(a, b), top=p(f'M-29 152 {SIDE_F} {SIDE_F_R} C33 146 34 137 28 133.5 C20 130 12 128 9 122 L-1 152 L-10 122 C-12 128 -20 130 -28 133.5 C-34 137 -33 146 -29 152Z', 'url(#cloth)', dark(a, .5)) + p('M9 120 L15 124 L-10 180 L-16 172Z', b) + p('M-10 120 L-15 124 L0 156 L4 148Z', b) + belt(t, 183, 21, 22) + belt(b, 191, 21, 5) + p('M0 194 L-12 186 L-12 203Z M0 194 L12 186 L12 203Z', light(t, .25)), ua=wide_ua(a), fa=wide_fa(a, b))
    elif k == 'captain':
        f.update(low=legs(c, boots(b, 300, t)) + flare(a, t, 266), top=bodice('high', a) + p('M-9 127 L-15 200 L15 200 L9 127Z', b) + ''.join(l(f'M-12 {y} C-5 {y+3} 5 {y+3} 12 {y}', t, 1.8) + o(-12, y, 2, t) + o(12, y, 2, t) for y in (142, 156, 170, 184)) + belt(b) + p('M-5 200 h10 v9 h-10Z', t), ua=lambda q: long_ua(a)(q) + p('M-13 -5 C-9 -13 9 -13 12 -5 L13 1 C6 5 -8 5 -14 1Z', t) + l('M-11 2 v6 M-6 4 v6 M0 4 v6 M6 4 v6 M11 1 v6', t, 1.8), fa=long_fa(a, b))
    elif k == 'gothic':
        f.update(low=legs(c, stocking(dark(b, .2), 292) + boots(b, 344, t)) + flare(b, t, 288) + p('M-15 202 C-26 226 -44 250 -52 262 C-36 268 -20 252 0 236 C20 252 36 268 52 262 C44 250 26 226 15 202Z', a), top=bodice('heart', a) + ''.join(l(f'M-7 {y} L7 {y+6} M7 {y} L-7 {y+6}', t, 1.3) for y in (164, 174, 184)) + l('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', t, 2.4) + belt(b), ua=off(a), fa=lambda q: wide_fa(b, t)(q))
    # ---- men
    elif k == 'suit':
        f.update(low=trousers(c, a, SHOE(dark(a, .5)), True), top=shirt(b) + jacket(a, t) + p('M-3.5 126 L3.5 126 L2.6 133 L5 170 L0 178 L-5 170 L-2.6 133Z', t) + p('M-27 158 l9 -3 l1 5 l-9 3Z', b), ua=long_ua(a), fa=long_fa(a, b))
    elif k == 'open':
        f.update(low=trousers(c, a, SHOE(dark(a, .4)), True), top=p(f'M-39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 17 129 11 121 L2 168 L-11 121 C-17 129 -30 130 -39 137 C-44 142 -42 150 -39 156Z', 'url(#cloth)', dark(b, .5)) + both(p('M-11 119 L-20 128 L-11 142 L-4 146Z', light(b, .3), dark(b, .4))) + l('M2 168 L2 204', dark(b, .35), 1.2) + ''.join(o(5, y, 1.6, t) for y in (176, 188)) + belt(dark(a, .4), 200, 27, 7) + p('M-5 201 h10 v8 h-10Z', t), ua=long_ua(b), fa=rolled(b))
    elif k == 'royal':
        f.update(back=p('M-36 150 C-58 230 -66 320 -62 396 C-30 408 30 408 62 396 C66 320 58 230 36 150Z', dark(a, .3)), low=trousers(c, b, SHOE(dark(a, .55)), True), top=shirt(light(b, .7)) + both(p('M-39 156 C-42 150 -44 142 -39 137 C-30 130 -15 129 -9 124 L-3 172 L-6 206 L-24 300 L-46 296 C-40 260 -34 230 -28 204 C-29 186 -37 172 -39 156Z', 'url(#cloth)', dark(a, .5)) + l('M-9 126 L-3 172 L-6 206 L-24 300 L-46 296', t, 2.4) + p('M-52 141 C-50 131 -34 128 -27 134 L-29 143 C-36 141 -44 143 -51 148Z', t) + o(-14, 168, 2.2, t) + o(-14, 182, 2.2, t)) + p('M-9 122 C-4 127 4 127 9 122 L6 146 L0 156 L-6 146Z', light(b, .85)) + o(0, 130, 4, t) + belt(dark(a, .4), 200, 27, 6), ua=long_ua(a), fa=long_fa(a, t))
    elif k == 'mchef':
        f.update(low=trousers(c, b, SHOE(dark(b, .4)), True) + p('M-28 208 C-30 240 -28 272 -26 290 C-10 297 12 297 28 290 C31 270 30 240 28 208Z', t), top=p(f'M-39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 14 129 10 118 L-10 118 C-14 129 -30 130 -39 137 C-44 142 -42 150 -39 156Z', 'url(#cloth)', dark(a, .5)) + l('M-13 130 L-16 204', dark(a, .3), 1.2) + ''.join(o(x, y, 2.2, t) for x in (-10, 8) for y in (148, 163, 178)) + p('M-10 117 L0 126 L10 117 L15 129 L0 140 L-15 129Z', t) + belt(dark(t, .2), 200, 27, 7), ua=long_ua(a), fa=rolled(a))
    elif k == 'mstreet':
        j = c['col'][3] if len(c['col']) > 3 else light(a, .25)
        f.update(low=trousers(c, a, sneaks(t), True), top=p(f'M-36 154 {SIDE_M} {SIDE_M_R} C38 146 26 134 18 130 C10 142 -10 142 -18 130 C-26 134 -38 146 -39 156Z', b) + both(p('M-39 156 C-43 150 -44 142 -39 137 C-31 130 -20 129 -14 124 C-18 150 -16 180 -17 210 L-31 211 C-29 190 -37 172 -39 156Z', j) + l('M-31 205 L-17 204', t, 3)) + l('M-8 134 C-6 146 6 146 8 134', GOLD, 1.8) + o(0, 145, 2.8, GOLD), ua=long_ua(j), fa=long_fa(j, t))
    elif k == 'yukata':
        f.update(low=trousers(c, dark(a, .3), SHOE(dark(a, .5)), True) + p('M-27 202 C-36 250 -38 320 -40 384 C-20 392 20 393 42 384 C40 320 37 250 27 202Z', 'url(#cloth)', dark(a, .5)) + p('M2 206 C8 262 14 330 22 390 L33 388 C22 330 14 262 11 206Z', b), top=p(f'M-39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 18 129 12 119 L0 166 L-13 119 C-18 129 -30 130 -39 137 C-44 142 -42 150 -39 156Z', 'url(#cloth)', dark(a, .5)) + p('M12 117 L19 122 L-10 194 L-17 184Z', b) + p('M-13 117 L-19 122 L0 174 L5 163Z', b) + belt(t, 192, 29, 13), ua=wide_ua(a), fa=wide_fa(a, b))
    return f

def SHOE(col): return p('M-24 397 L-7 397 C-5 403 -4 409 -5 415 L-26 415 C-27 409 -26 402 -24 397Z', col)
def shirt(col): return p(f'M-20 130 L-10 120 L0 134 L10 120 L20 130 L24 204 L-24 204Z', col) + both(p('M-9.5 117 L-15 126 L-6 138 L0 130Z', light(col, .4), dark(col, .35)))
def jacket(col, t):
    return both(p('M-39 156 C-43 150 -44 142 -39 137 C-31 130 -20 129 -13 124 L-1 184 L-4 220 L-31 222 C-28 208 -26 196 -28 190 C-30 178 -37 170 -39 156Z', 'url(#cloth)', dark(col, .5)) + p('M-13 123 L-24 131 L-22 146 L-16 147 L-1 184Z', light(col, .18), dark(col, .5))) + o(0, 192, 2.4, t)


# ------------------------------------------------------------------ head
def face(c):
    m, s = c['m'], c['skin']
    d = 'M-29.5 70 C-31 90 -25 102 -9 114 C-3 118 3 118 9 114 C25 102 31 90 29.5 70 C30 47 18 37 0 37 C-18 37 -30 47 -29.5 70Z' if m else 'M-30 72 C-31 91 -21 104 -6 113.5 C-2 116 2 116 6 113.5 C21 104 31 91 30 72 C30 48 18 37 0 37 C-18 37 -30 48 -30 72Z'
    ear = both(p('M-29 78 C-36 74 -37 86 -29 93Z', s, dark(s, .42)))
    blush = both(o(-19, 99, 6, '#ff6f6f', 3, '').replace('/>', ' opacity=".28"/>'))
    nose = l('M-.6 97 C.6 99 1.8 99 2.4 98', dark(s, .4), 1.2, 'stroke-linecap="round"')
    lip = c.get('lip', mix(s, '#c8324a', .6 if not m else .25))
    mouth = c.get('mouth', 'smile')
    if m: mo = l('M-7 105 C-3 109 5 109 8 104', dark(s, .6), 1.7, 'stroke-linecap="round"')
    elif mouth == 'open': mo = p('M-6.5 103 C-3 104.5 3 104.5 6.5 103 C5 111 -5 111 -6.5 103Z', '#8c2234', dark(lip, .3)) + p('M-3.6 108 C-1.5 106.6 1.5 106.6 3.6 108 C2 110 -2 110 -3.6 108Z', '#ff8b8b', '')
    else: mo = p('M-6.5 104 C-4 101.8 -1.4 102 0 103 C1.4 102 4 101.8 6.5 104 C4 108.6 -4 108.6 -6.5 104Z', lip, '') + l('M-7 103.8 C-3 105.4 3 105.4 7 103.8', dark(lip, .5), 1, 'stroke-linecap="round"') + o(1.4, 106, 1.6, light(lip, .55), .7, '')
    return ear + p(d, s, dark(s, .42)) + blush + nose + mo + (o(12, 105, .9, dark(s, .7), line='') if c.get('mole') else '')

def eyes(c):
    m, col = c['m'], c['eye']
    ink = dark(c['hair'], .72)
    if m:
        white = 'M-9 1 C-7 -6 4 -7 9 -2 C9 4 5 7 0 7 C-5 7 -9 5 -9 1Z'
        lash = p('M-11.5 1.5 C-9 -8 4 -9.5 10 -3 C4 -6 -5 -5.5 -9 .5Z', ink, '')
        iris = (5.4, 6.6)
    else:
        white = 'M-9.5 1 C-8 -9 4 -11 9.5 -3 C9.5 5 5 9.5 0 9.5 C-5 9.5 -9.5 6.5 -9.5 1Z'
        lash = p('M-15 -3 C-13 -3 -11 -4 -10 -6 C-6 -14 6 -14 10.5 -4 C5 -9.5 -5 -8.5 -9 1 C-10.5 1.5 -12.5 .5 -15 -3Z', ink, '') + l('M-8 -12.4 C-3 -16 4 -15 8 -11', dark(c['skin'], .4), 1)
        iris = (6.4, 8.4)
    out = ''
    for side in (-1, 1):
        flip = f'scale({-side} 1)'
        if c.get('wink') and side == 1:
            out += f'<g transform="translate({side*14.6} 87) {flip}">' + l('M-10 0 C-5 6 5 6 9 0', ink, 3, 'stroke-linecap="round"') + l('M-10 0 L-14 -2 M-8 2.5 L-12 3', ink, 1.6, 'stroke-linecap="round"') + '</g>'
            continue
        i = 'a' if side < 0 else 'b'
        out += f'<g transform="translate({side*14.6} 87)"><clipPath id="e{i}"><path transform="{flip}" d="{white}"/></clipPath><path transform="{flip}" d="{white}" fill="#fff"/>' + \
            f'<g clip-path="url(#e{i})"><ellipse cx=".4" cy="0" rx="{iris[0]}" ry="{iris[1]}" fill="url(#eye)" stroke="{dark(col,.7)}" stroke-width="1.2"/><ellipse cx=".4" cy="-.6" rx="2.6" ry="3.6" fill="{dark(col,.85)}"/>' + \
            f'<path d="M-9 -9 H9 V-4 C3 -7 -3 -7 -9 -3Z" fill="#33203f" opacity=".28"/></g><circle cx="-2" cy="-3.6" r="2.3" fill="#fff"/><circle cx="2.8" cy="3.4" r="1.2" fill="#fff" opacity=".9"/><g transform="{flip}">{lash}' + l('M-8 6 C-5 9.4 2 10.4 6 7.6' if not m else 'M-6 6.6 C-3 8 2 8 5 6.4', ink, .9, 'opacity=".6"') + '</g></g>'
    return f'<g class="blink">{out}</g>'

def brows(c):
    col = dark(c['hair'], .45)
    return both(l('M-24 73 C-19 68.5 -12 69 -7 72.5' if c['m'] else 'M-23 70 C-18 66 -12 66 -8 68.5', col, 2.9 if c['m'] else 1.8, 'stroke-linecap="round"'))

BANGS = {
    'sweep': 'C32 70 26 57 14 48 C7 62 -9 72 -24 73 C-28 77 -30 83 -32 90Z',
    'full': 'C31 82 29 75 26.5 70 C24 75 21 77 17 78 C18 74 17.5 70 16 66 C12 73 7 77 1.5 78 C3 73 3 70 2 66 C-2 73 -8 77 -13.5 78 C-12 73 -12 70 -13 66 C-17 72 -21 75 -26 76 C-29 80 -31 84 -32 90Z',
    'part': 'C31 74 22 55 4 44 C-13 55 -29 71 -32 90Z',
    'mess': 'C31 80 28 72 24 64 C23 70 21 74 18 78 C18 70 15 63 12 58 C10 66 7 72 2 77 C3 69 1 62 -2 57 C-5 66 -9 72 -15 78 C-13 71 -13 66 -14 62 C-17 70 -21 76 -26 80 C-29 82 -31 86 -32 90Z',
    'slick': 'C32 74 26 55 8 49 C-8 45 -25 53 -29 69 C-30 76 -31 82 -32 90Z',
    'side': 'C32 74 30 62 22 52 C20 66 8 80 -10 84 C-6 79 -4 75 -3 71 C-10 77 -19 80 -28 80 C-30 83 -31 86 -32 90Z',
}
def H(d, c): return p(d, 'url(#hair)', dark(c['hair'], .55))
def strands(d, c, w=1.1): return l(d, dark(c['hair'], .32), w, 'stroke-linecap="round"')

def hair_front(c):
    s = H('M-32 90 C-43 48 -27 25 0 25 C27 25 43 48 32 90 ' + BANGS[c['bangs']], c)
    s += strands('M-31 62 C-26 46 -14 36 0 34 M30 60 C25 46 16 38 6 35 M-22 66 C-18 54 -8 44 4 40', c)
    s += f'<path d="M-27 50 C-19 38 -4 34 8 36 C-3 38 -15 44 -22 55Z" fill="#fff" opacity=".32"/>'
    if c.get('locks', not c['m']):
        s += both(H('M-32 74 C-41 98 -38 122 -31 142 C-30 126 -24 112 -27 86Z', c)) + both(strands('M-33 92 C-35 108 -33 120 -31 130', c))
    if c['back'] == 'braid':
        y, x = 112, 27
        s += ''.join(H(f'M{x+i*.9-9+i*.3:.1f} {y+i*14} C{x+i*.9-8:.1f} {y+i*14+16} {x+i*.9:.1f} {y+i*14+20} {x+i*.9:.1f} {y+i*14+20} C{x+i*.9:.1f} {y+i*14+20} {x+i*.9+9:.1f} {y+i*14+15} {x+i*.9+9-i*.3:.1f} {y+i*14} C{x+i*.9+4:.1f} {y+i*14-6} {x+i*.9-4:.1f} {y+i*14-6} {x+i*.9-9+i*.3:.1f} {y+i*14}Z', c) for i in range(7)) + p(f'M{x} {y+100} h11 v7 h-11Z', c['col'][2]) + H(f'M{x} {y+107} C{x-4} {y+122} {x+3} {y+128} {x+5} {y+134} C{x+14} {y+126} {x+15} {y+116} {x+11} {y+107}Z', c)
    return s

def hair_back(c):
    k = c['back']
    long_ = 'M-33 56 C-50 104 -47 168 -47 226 C-40 236 -38 238 -34 246 C-31 238 -26 236 -22 232 C-18 240 -12 246 -8 254 C-4 246 2 242 6 236 C10 244 16 246 20 250 C23 240 28 238 31 234 C35 240 39 240 47 226 C47 168 50 104 33 56Z'
    wavy = 'M-32 52 C-52 74 -42 100 -51 122 C-60 146 -45 162 -54 186 C-60 208 -48 222 -52 244 C-36 238 -30 246 -16 238 C-6 244 6 244 16 238 C30 246 36 238 52 244 C48 222 60 208 54 186 C45 162 60 146 51 122 C42 100 52 74 32 52Z'
    if k == 'long': return H(long_, c) + strands('M-36 110 C-40 150 -38 190 -36 224 M36 110 C40 150 38 190 36 224', c)
    if k == 'wavy': return H(wavy, c) + strands('M-40 110 C-48 136 -36 160 -44 186 C-48 206 -40 220 -42 236 M40 110 C48 136 36 160 44 186 C48 206 40 220 42 236', c)
    if k == 'pony': return H('M2 34 C44 4 82 46 72 104 C66 142 80 168 58 212 C58 184 46 168 46 136 C46 96 40 62 4 48Z', c) + strands('M34 32 C60 48 62 92 58 124 C56 150 66 170 60 196', c) + H('M-32 60 C-40 90 -36 108 -26 116 L26 116 C36 108 40 90 32 60Z', c)
    if k == 'twin': return H('M-32 60 C-40 90 -36 108 -26 116 L26 116 C36 108 40 90 32 60Z', c) + both(H('M-28 48 C-66 34 -80 84 -68 128 C-62 158 -76 178 -64 216 C-48 194 -48 166 -50 134 C-52 104 -48 78 -26 64Z', c) + strands('M-44 52 C-64 72 -62 108 -58 134 C-54 158 -64 178 -62 198', c) + o(-31, 54, 6, c['col'][2]))
    if k == 'bob': return H('M-33 52 C-49 78 -48 108 -42 126 C-30 132 -20 126 -12 126 L12 126 C20 126 30 132 42 126 C48 108 49 78 33 52Z', c)
    if k == 'bun': return H('M-32 60 C-40 90 -36 108 -24 114 L24 114 C36 108 40 90 32 60Z', c) + H('M-19 24 C-24 2 24 2 19 24 C18 38 -18 38 -19 24Z', c) + strands('M-11 24 C-10 12 6 10 12 18', c)
    if k == 'buns': return H('M-32 60 C-40 90 -36 108 -24 114 L24 114 C36 108 40 90 32 60Z', c) + both(o(-27, 32, 14, c['hair']) + strands('M-35 32 C-32 24 -22 24 -20 32', c))
    if k == 'braid': return H('M-32 60 C-42 90 -38 110 -26 118 L34 122 C38 108 40 90 32 60Z', c)
    if k == 'mlong': return H('M-32 56 C-46 100 -44 140 -40 184 C-26 178 -20 186 0 182 C20 186 26 178 40 184 C44 140 46 100 32 56Z', c)
    if k == 'tail': return H('M-30 60 C-36 84 -32 104 -20 112 L20 112 C32 104 36 84 30 60Z', c) + H('M10 100 C34 108 44 136 38 176 C28 164 20 140 6 122Z', c)
    return H('M-32 58 C-39 80 -35 100 -24 110 C-14 106 14 106 24 110 C35 100 39 80 32 58Z', c)      # short


# ------------------------------------------------------------------ things they wear and hold
def flower(x, y, r, col, mid=GOLD):
    return ''.join(f'<ellipse cx="{x}" cy="{y-r*.7}" rx="{r*.55}" ry="{r*.75}" fill="{col}" stroke="{dark(col,.4)}" stroke-width="1" transform="rotate({i*72} {x} {y})"/>' for i in range(5)) + o(x, y, r*.42, mid)
def earrings(col): return both(o(-33, 98, 2.2, col) + p('M-33 100 L-35.5 109 L-33 113 L-30.5 109Z', col))
WEAR = {
    'crown': lambda c: p('M-22 33 L-27 8 L-14 20 L0 1 L14 20 L27 8 L22 33 C10 27 -10 27 -22 33Z', GOLD) + o(0, 21, 3.8, '#e0261b') + both(o(-14, 25, 2.4, '#5ff5e4')) + o(0, 1, 2.6, GOLD) + both(o(-27, 8, 2.4, GOLD)) + earrings(GOLD),
    'tiara': lambda c: p('M-25 42 C-14 28 14 28 25 42 C18 34 9 31 5 30 L0 15 L-5 30 C-9 31 -18 34 -25 42Z', GOLD) + p('M0 20 L4 28 L0 35 L-4 28Z', c['eye']) + earrings(c['eye']),
    'flower': lambda c: flower(-26, 45, 11, c['col'][2]) + flower(-34, 59, 7, light(c['col'][2], .4)) + earrings(GOLD),
    'rose': lambda c: o(26, 44, 10, '#c81e3a') + l('M20 44 C22 37 31 38 31 45 C31 50 24 50 24 45 C24 42 28 42 28 45', '#7d0f22', 1.4) + p('M17 52 C10 52 8 58 9 62 C15 62 19 58 17 52Z', '#3e7d3a') + earrings('#c81e3a'),
    'bow': lambda c: p('M0 27 C-8 10 -28 8 -26 24 C-26 36 -10 36 0 27Z M0 27 C8 10 28 8 26 24 C26 36 10 36 0 27Z', c['col'][2]) + o(0, 27, 5, light(c['col'][2], .3)),
    'chef': lambda c: p('M-24 38 C-28 24 -28 18 -24 14 C-40 6 -28 -16 -12 -8 C-6 -20 12 -20 16 -8 C32 -14 40 8 24 14 C28 20 28 26 24 38 C10 30 -10 30 -24 38Z', '#fbf7f0') + p('M-25 40 L-26 27 C-10 20 10 20 26 27 L25 40 C10 31 -10 31 -25 40Z', c['col'][2]) + l('M-12 16 L-11 4 M0 14 L0 0 M12 16 L11 4', '#d8cfc4', 1.3),
    'beret': lambda c: p('M-36 42 C-44 18 -10 6 12 12 C40 14 44 34 32 44 C12 30 -14 30 -36 42Z', c['col'][2]) + l('M4 11 L6 4', dark(c['col'][2], .4), 3),
    'witch': lambda c: p('M-52 44 C-30 24 30 24 52 44 C30 40 -30 40 -52 44Z', dark(c['col'][1], .2)) + p('M-27 34 C-18 8 -4 -12 18 -20 C12 -6 20 14 27 34 C10 28 -10 28 -27 34Z', c['col'][1]) + p('M-27 35 C-10 28 10 28 27 35 L25 26 C10 20 -10 20 -24 26Z', c['col'][2]) + star(0, 26, 6, '#fff6d0'),
    'captain': lambda c: p('M-34 34 C-44 12 -20 2 0 2 C20 2 44 12 34 34 C12 24 -12 24 -34 34Z', '#fbf7f0') + p('M-33 36 C-12 24 12 24 33 36 L31 45 C12 32 -12 32 -31 45Z', c['col'][0]) + o(0, 19, 6, c['col'][2]) + star(0, 19, 6, '#ffffff'),
    'glasses': lambda c: ''.join(f'<ellipse cx="{x}" cy="88" rx="13" ry="11.5" fill="#fff" fill-opacity=".14" stroke="{dark(c["col"][2],.2)}" stroke-width="2"/>' for x in (-14.6, 14.6)) + l('M-2 86 C-1 84 1 84 2 86', dark(c['col'][2], .2), 2),
    'shades': lambda c: both(p('M-29 41 C-24 33 -8 33 -3 40 C-4 53 -26 55 -29 41Z', '#2b2233', GOLD, 1.6) + l('M-24 42 L-18 38', '#ffffff', 1.6, 'opacity=".6"')) + l('M-4 40 C-1 38 1 38 4 40', GOLD, 2),
    'phones': lambda c: l('M-36 78 C-46 8 46 8 36 78', dark(c['col'][2], .2), 6) + l('M-36 78 C-46 8 46 8 36 78', c['col'][2], 3.4) + both(p('M-44 70 C-46 66 -30 66 -30 72 L-30 94 C-32 99 -46 98 -44 94Z', c['col'][2])),
    'veil': lambda c: p('M-30 40 C-52 90 -56 150 -50 196 C-42 150 -34 90 -24 46Z M30 40 C52 90 56 150 50 196 C42 150 34 90 24 46Z', '#ffffff', '#d9cfe6', 1, 'opacity=".6"') + WEAR['tiara'](c),
    'horns': lambda c: both(p('M-15 32 C-30 24 -32 10 -27 0 C-22 10 -14 16 -5 26Z', c['col'][2])) + earrings(c['col'][2]),
    'pine': lambda c: ''.join(p('M0 34 C-7 20 -5 6 0 -8 C5 6 7 20 0 34Z', '#3f9a4a', more=f'transform="rotate({r} 0 34)"') for r in (-52, 52, -28, 28, 0)) + earrings('#ffd84d'),
    'leaf': lambda c: both(''.join(p('M0 0 C-5 -6 -4 -12 0 -16 C4 -12 5 -6 0 0Z', GOLD, more=f'transform="translate({x} {y}) rotate({r})"') for x, y, r in ((-32, 62, -30), (-32, 50, -18), (-27, 39, 2), (-18, 32, 24)))),
    'band': lambda c: p('M-35 57 C-22 38 22 38 35 57 L34 49 C22 30 -22 30 -34 49Z', c['col'][2]),
    'patch': lambda c: p('M3 78 C10 74 22 75 27 80 C28 92 20 98 14 98 C7 97 3 90 3 78Z', '#2b2233') + l('M4 79 L-24 58 M27 80 L32 74', '#2b2233', 2.4),
    'ears': lambda c: earrings(GOLD),
    'plain': lambda c: '',
}
def stick(col, n=70): return p(f'M-2 44 L2 44 L2 {n} L-2 {n}Z', col)
PROPS = {
    'mic': lambda c: stick('#3a3344', 66) + o(0, 71, 6.5, '#c9ccd6') + l('M-5 69 L5 73 M-4 75 L4 67', '#7d8190', 1),
    'fan': lambda c: ''.join(p('M0 46 L-6 86 C-3 90 3 90 6 86Z', c['col'][2] if i % 2 else light(c['col'][0], .15), more=f'transform="rotate({-60+i*20} 0 46)"') for i in range(7)) + o(0, 48, 3, GOLD),
    'slice': lambda c: p('M0 44 L-15 78 C-6 84 6 84 15 78Z', '#ffd24d', '#a8632a') + p('M-16 76 C-6 83 6 83 16 76 L18 82 C6 91 -6 91 -18 82Z', '#d99a4e') + o(-3, 70, 3.8, '#c7281c') + o(5, 64, 3.2, '#c7281c'),
    'cutter': lambda c: stick(GOLD, 76) + o(0, 88, 15, '#dfe3ea') + o(0, 88, 10, '#c3c9d4') + o(0, 88, 3, GOLD),
    'rolling': lambda c: p('M-26 50 h52 v11 h-52Z', '#d9a467') + both(p('M-35 52.5 h9 v6 h-9Z', '#a8632a')),
    'boba': lambda c: '<g transform="translate(0 58) rotate(180)">' + p('M-9 -12 L9 -12 L6 14 L-6 14Z', '#e8c39a') + p('M-10 -16 h20 v5 h-20Z', '#ffffff') + l('M2 -14 L6 -27', c['col'][2], 3) + ''.join(o(x, y, 1.9, '#3b2416', line='') for x, y in ((-3, 10), (2, 11), (4, 7), (-1, 6))) + '</g>',
    'rose': lambda c: stick('#3e7d3a', 74) + o(0, 79, 8, '#e02748') + l('M-4 79 C-3 73 4 74 4 80 C4 84 -2 84 -2 80', '#7d0f22', 1.4),
    'wand': lambda c: stick(c['col'][2], 80) + star(0, 88, 15, '#fff3a8') + star(0, 88, 8, GOLD),
    'glass': lambda c: '<g transform="translate(0 60) rotate(180)">' + p('M-8 -20 C-10 -6 -4 -2 0 -2 C4 -2 10 -6 8 -20Z', '#f4e9ff') + p('M-8 -13 C-8 -5 -4 -3 0 -3 C4 -3 8 -5 8 -13Z', '#b3203f', '') + l('M0 -2 L0 12 M-6 12 L6 12', '#cbbfd8', 2) + '</g>',
    'spatula': lambda c: stick('#8a5a34', 72) + p('M-9 70 h18 l2 22 h-22Z', '#cfd4de') + l('M-4 75 v12 M0 75 v12 M4 75 v12', '#7d8190', 1.4),
}

def cape(col, trim): return f'<g class="cape">{p("M-24 134 C-56 200 -76 300 -74 392 C-40 408 40 408 74 392 C76 300 56 200 24 134Z", dark(col, .15))}{l("M-74 392 C-40 408 40 408 74 392", trim, 4)}{l("M-34 180 C-48 250 -52 330 -50 396 M34 180 C48 250 52 330 50 396 M-12 200 C-18 280 -18 340 -18 400 M12 200 C18 280 18 340 18 400", dark(col, .35), 1.6)}</g>'
def aura(c):
    g = light(c['col'][2], .3)
    ring = f'<g class="spin"><circle cx="0" cy="150" r="104" fill="none" stroke="{g}" stroke-width="1.6" stroke-dasharray="60 14 6 14" opacity=".75"/><circle cx="0" cy="150" r="96" fill="none" stroke="{g}" stroke-width=".8" opacity=".5"/>' + ''.join(f'<g transform="rotate({i*60} 0 150)">{star(0, 46, 9, g)}</g>' for i in range(6)) + '</g>'
    return f'<circle cx="0" cy="150" r="112" fill="url(#glow)"/>{ring}'


def draw(c):
    c['fit'] = fit(c)
    five = c['stars'] == 5
    col = c['col'][1] if c['fit_name'] == 'open' else c['col'][0]
    L, R = POSES[c['pose']]
    t = c.get('beat', 1.1)
    def swing(name, a, d): return f'@keyframes {name}{{from{{transform:rotate({a-d}deg)}}to{{transform:rotate({a+d}deg)}}}}.{name}{{transform:rotate({a}deg);animation:{name} {t}s ease-in-out infinite alternate}}'
    css = ''.join(swing(n, a, d) for n, a, d in (('uL', L[0], L[2]), ('fL', L[1], L[3]), ('uR', R[0], R[2]), ('fR', R[1], R[3]))) + f'''
.sway{{transform-origin:0 412px;animation:sway {t}s ease-in-out infinite alternate}}@keyframes sway{{from{{transform:skewX(-3deg)}}to{{transform:skewX(3deg)}}}}
.bob{{animation:bob {t/2}s ease-in-out infinite alternate}}@keyframes bob{{from{{transform:translateY(2px)}}to{{transform:translateY(-3px)}}}}
.top{{transform-origin:0 202px;animation:top {t}s ease-in-out infinite alternate}}@keyframes top{{from{{transform:rotate(3deg)}}to{{transform:rotate(-3deg)}}}}
.head{{transform-origin:0 118px;animation:head {t}s ease-in-out infinite alternate}}@keyframes head{{from{{transform:rotate(-6deg)}}to{{transform:rotate(6deg)}}}}
.hb{{transform-origin:0 70px;animation:hb {t}s ease-in-out .12s infinite alternate}}@keyframes hb{{from{{transform:rotate(3deg)}}to{{transform:rotate(-3deg)}}}}
.cape{{transform-origin:0 134px;animation:hb {t}s ease-in-out .2s infinite alternate}}
.blink{{transform-origin:0 89px;animation:blink 4.3s infinite}}@keyframes blink{{0%,95%,100%{{transform:none}}97.5%{{transform:scaleY(.08)}}}}
.spin{{transform-origin:0 150px;animation:spin 24s linear infinite}}@keyframes spin{{to{{transform:rotate(360deg)}}}}
#still:target *{{animation:none!important}}@media (prefers-reduced-motion:reduce){{*{{animation:none!important}}}}'''
    grad = lambda i, a, b, extra='': f'<linearGradient id="{i}" x1="0" y1="0" x2="{extra or 0}" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
    defs = grad('hair', light(c['hair'], .16), c.get('tips', dark(c['hair'], .18))) + grad('cloth', light(col, .14), dark(col, .2), '.4') + grad('eye', dark(c['eye'], .55), light(c['eye'], .35))
    if five: defs += f'<radialGradient id="glow"><stop offset="0" stop-color="{light(c["col"][2], .2)}" stop-opacity=".5"/><stop offset="1" stop-color="{c["col"][2]}" stop-opacity="0"/></radialGradient>'
    body = (aura(c) if five else '') + '<ellipse cx="0" cy="416" rx="46" ry="7" fill="#000" opacity=".3"/><g class="bob"><g class="sway">' + \
        (cape(*c['cape']) if c.get('cape') else '') + c['fit']['back'] + f'<g class="hb">{hair_back(c)}</g>' + c['fit']['low'] + \
        '<g class="top">' + torso(c) + c['fit']['top'] + (p('M-7 119 C-3 122.5 3 122.5 7 119 L7 124 C3 127.5 -3 127.5 -7 124Z', c['choker']) + o(0, 126, 2.4, GOLD) if c.get('choker') else '') + arm(c, 'R') + arm(c, 'L') + \
        '<g class="head">' + face(c) + eyes(c) + hair_front(c) + brows(c) + WEAR[c.get('wear', 'plain')](c) + '</g></g></g></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" id="still" viewBox="0 0 300 460"><style>{css}</style><defs>{defs}</defs><g stroke-linejoin="round"><g transform="translate(150 30)">{body}</g></g></svg>\n'


SKIN = ['#fde3d3', '#f8cfb4', '#e9b18c', '#c98a62', '#8f5a3c']
def who(id, stars, sex, skin, hair, back, bangs, eye, outfit, col, pose, **more):
    return dict(id=id, stars=stars, m=sex == 'm', skin=SKIN[skin], hair=hair, back=back, bangs=bangs, eye=eye, fit_name=outfit, col=col, pose=pose, **more)

CAST = [
    # limited 5 stars
    who('margherita', 5, 'f', 0, '#c22a2a', 'wavy', 'sweep', '#3fa35b', 'gown', ('#d3202c', '#fff4e2', GOLD), 'grace', wear='crown', cape=('#8f1420', GOLD), choker='#3f7d3a', tips='#7d1220', beat=1.3),
    who('truffle', 5, 'f', 0, '#2a2140', 'long', 'full', '#a05cf0', 'opera', ('#2f2447', '#17111f', GOLD), 'hip', wear='tiara', prop='fan', mole=1, tips='#6a3fb0', lip='#8e2352', beat=1.4),
    who('basil', 5, 'm', 1, '#dfe6e4', 'mlong', 'part', '#35b56a', 'royal', ('#1f6b45', '#efe9dc', GOLD), 'hip', wear='leaf', prop='rose', tips='#8fc4a4', beat=1.35),
    # standard 5 stars
    who('diavola', 5, 'f', 2, '#e2401f', 'pony', 'side', '#ffb02e', 'qipao', ('#1d1820', '#c3201a', '#ff5a2b'), 'wave', wear='horns', tips='#ffb53a', choker='#c3201a', lip='#c3201a', beat=.85),
    who('quattro', 5, 'f', 3, '#f4d06a', 'twin', 'full', '#4aa8ff', 'idol', ('#7a45d6', '#fff2d0', '#ffcc3f'), 'wave', wear='bow', prop='mic', mouth='open', wink=1, tips='#ff8fc0', beat=.8),
    who('burrata', 5, 'f', 0, '#f6efe4', 'wavy', 'part', '#7db8e8', 'gown', ('#f3e9f4', '#ffffff', '#e8b8cf'), 'open', wear='veil', tips='#e6c3d6', beat=1.5),
    who('napoli', 5, 'f', 2, '#1f3568', 'long', 'side', '#2fc4d6', 'captain', ('#22407c', '#fdf8ee', GOLD), 'hip', wear='captain', prop='cutter', cape=('#8f1420', GOLD), beat=1.05),
    who('calzone', 5, 'm', 3, '#2a1d1a', 'short', 'slick', '#e79a2c', 'suit', ('#5a1322', '#171218', GOLD), 'sass', cape=('#201822', GOLD), beat=1.15),
    # Royal Crust chest, limited 4 stars
    who('mozza', 4, 'f', 0, '#f7f3ff', 'bob', 'full', '#8c9cf0', 'cocktail', ('#dfe3ff', '#8fa2f2', '#f6d36b'), 'open', wear='bow', tips='#c4ccff', beat=1.1),
    who('pomodora', 4, 'f', 1, '#8c2f1c', 'buns', 'full', '#46a34f', 'cocktail', ('#e2382d', '#4c9a45', '#ffe9a8'), 'wave', wear='ears', mouth='open', prop='slice', beat=.85),
    who('olivia', 4, 'f', 3, '#3d3a22', 'braid', 'part', '#9fb83a', 'gothic', ('#6d7d2c', '#2e3320', '#e6d27a'), 'swing', wear='flower', beat=1.05),
    who('sircrust', 4, 'm', 1, '#c9924a', 'tail', 'mess', '#5a8fd8', 'royal', ('#6b7690', '#2c3244', '#e0b75a'), 'sass', beat=1.2),
    # Midnight Truffle chest, limited 4 stars
    who('porcini', 4, 'f', 1, '#8b5a3c', 'wavy', 'full', '#c98a3a', 'gothic', ('#a8683f', '#3b2430', '#f0cf9a'), 'grace', wear='beret', beat=1.15),
    who('balsamica', 4, 'f', 4, '#1c1420', 'bun', 'sweep', '#d14a7a', 'opera', ('#6d1636', '#1d1420', '#e9a7b8'), 'hip', wear='ears', prop='glass', lip='#b0204c', beat=1.35),
    who('fig', 4, 'f', 2, '#7a4fb0', 'bob', 'side', '#e06fb0', 'blazer', ('#4b2c6e', '#f4d9ea', '#e6a13f'), 'sass', wear='glasses', lip='#a53a78', beat=1.1),
    who('ristretto', 4, 'm', 4, '#17120f', 'short', 'mess', '#b9783a', 'open', ('#2c211c', '#f2e8da', '#c98b45'), 'open', wear='ears', beat=1.05),
    # Secret Garden chest, limited 4 stars
    who('rosemary', 4, 'f', 0, '#e58aa6', 'long', 'part', '#4aa37a', 'cocktail', ('#5fae83', '#f7b9cb', '#fff0d2'), 'grace', wear='flower', tips='#f7c4d2', beat=1.2),
    who('saffron', 4, 'f', 3, '#d9701e', 'pony', 'sweep', '#d9a21f', 'kimono', ('#e9912a', '#a82a4a', '#ffd873'), 'open', wear='flower', beat=1.15),
    who('rucola', 4, 'f', 1, '#4d8a45', 'twin', 'mess', '#e2a73a', 'street', ('#39493a', '#f4f0e2', '#9bdc5a', '#6fae4c'), 'swing', wear='phones', wink=1, beat=.8),
    who('thyme', 4, 'm', 2, '#6e8f6a', 'tail', 'sweep', '#7fd0a0', 'yukata', ('#2f5a4e', '#e6e2c8', '#c9a552'), 'grace', wear='glasses', beat=1.4),
    # standard 4 stars
    who('pepper', 4, 'f', 2, '#d02c2c', 'bob', 'mess', '#e0902c', 'street', ('#2a2630', '#e33a2e', '#f7f3ee', '#1d1a22'), 'wave', wear='shades', wink=1, prop='slice', beat=.75),
    who('bianca', 4, 'f', 0, '#efe2c4', 'bun', 'part', '#7f9fd0', 'chef', ('#faf6ee', '#3a4a78', GOLD), 'hip', wear='ears', prop='rolling', beat=1.1),
    who('marinara', 4, 'f', 1, '#2f6fa8', 'wavy', 'sweep', '#27b4c4', 'captain', ('#f7f4ee', '#c9302c', GOLD), 'open', wear='captain', tips='#7fd0e0', beat=1.0),
    who('anchovy', 4, 'f', 1, '#8fa3b8', 'bob', 'side', '#5f86a8', 'gothic', ('#5a7a96', '#28313f', '#cfe0ec'), 'sass', wear='witch', beat=1.3),
    who('ricotta', 4, 'f', 4, '#efe6e0', 'buns', 'part', '#e8a0b8', 'idol', ('#f0a7be', '#fff6ee', '#fff0a8'), 'open', wear='ears', mouth='open', beat=.9),
    who('pina', 4, 'f', 2, '#f3c62f', 'pony', 'full', '#3f9a4a', 'cocktail', ('#ffd23f', '#3f9a4a', '#fff7d6'), 'hip', wear='pine', mouth='open', prop='boba', beat=.85),
    who('capri', 4, 'f', 3, '#5a3320', 'wavy', 'side', '#2fae9a', 'gown', ('#1f9a94', '#e6fff8', '#ffd98a'), 'swing', wear='shades', beat=1.15),
    who('calabria', 4, 'f', 4, '#a81e1e', 'braid', 'sweep', '#ff7a2c', 'qipao', ('#c9241c', '#ffd98a', '#ffc53d'), 'grace', wear='rose', prop='fan', lip='#c9241c', beat=.95),
    who('focaccia', 4, 'f', 2, '#b9803e', 'braid', 'part', '#6d9a4a', 'kimono', ('#7f9a5a', '#f6ead0', '#c97a3a'), 'swing', wear='leaf', beat=1.25),
    who('zola', 4, 'f', 1, '#3f5fae', 'bob', 'full', '#58c0f0', 'blazer', ('#e9eef8', '#24345e', '#4a78d8'), 'hip', wear='phones', prop='mic', beat=.8),
    who('romano', 4, 'm', 2, '#3a2618', 'short', 'slick', '#7a9a4a', 'open', ('#efe6d6', '#b0282e', GOLD), 'hip', prop='glass', beat=1.2),
    who('sal', 4, 'm', 1, '#a8402a', 'short', 'mess', '#d07a2c', 'mchef', ('#fbf7f0', '#3a3440', '#c9302c'), 'hip', wear='chef', prop='spatula', beat=.95),
    who('stromboli', 4, 'm', 4, '#e2562a', 'short', 'mess', '#ffb43a', 'mstreet', ('#2a2228', '#f2ece2', '#ff6a2c', '#6b1a16'), 'wave', wear='band', tips='#ffc04a', beat=.8),
    who('oregano', 4, 'm', 3, '#2f4a34', 'mlong', 'mess', '#8fc45a', 'yukata', ('#4a5a34', '#d9cfa0', '#8a4a2a'), 'swing', beat=1.3),
    who('chicago', 4, 'm', 2, '#1e2430', 'short', 'sweep', '#5f9ad8', 'suit', ('#25324e', '#f4efe6', '#c9302c'), 'sass', wear='glasses', beat=1.1),
]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for c in CAST:
        with open(os.path.join(OUT, c['id'] + '.svg'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(draw(c))
    men = sum(c['m'] for c in CAST)
    print(len(CAST), 'drawn:', len(CAST) - men, 'women,', men, 'men')

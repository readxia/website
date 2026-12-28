"""Draws every treasury character into assets/pizza/characters/<id>.svg

Run it from the website folder:  python tools/draw-characters.py
Each character is one line in CAST at the bottom: change a hairstyle, outfit or colour and
run it again. They dance by themselves. Adding #still to a picture's address stops the dance.
Everyone here is an adult.
"""
import os
import re

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'pizza', 'characters')
GOLD = '#f2c14e'


def mix(a, b, t):
    a, b = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b))
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def dark(c, t=.4): return mix(c, '#1d1026', t)
def light(c, t=.4): return mix(c, '#ffffff', t)
def p(d, fill, line=None, w=1, more=''):
    if line is None: line = dark(fill, .5)
    stroke = '' if line == '' else f' stroke="{line}" stroke-width="{w}"'
    light_on = 'cl' if fill == 'url(#cloth)' else 'sk' if fill == SK[0] else ''
    return f'<path d="{d}" fill="{fill}"{stroke} {more}/>' + (sheen(d, light_on) if light_on else '')
def l(d, c, w=1.2, more=''): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" {more}/>'
def o(x, y, rx, fill, ry=None, line=None, w=1.2):
    if line is None: line = dark(fill, .5)
    stroke = '' if line == '' else f' stroke="{line}" stroke-width="{w}"'
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry or rx}" fill="{fill}"{stroke}/>'
def both(s): return s + f'<g transform="scale(-1 1)">{s}</g>'
def star(x, y, r, c): return f'<path d="M{x} {y-r}Q{x} {y} {x+r} {y}Q{x} {y} {x} {y+r}Q{x} {y} {x-r} {y}Q{x} {y} {x} {y-r}Z" fill="{c}"/>'


# ------------------------------------------------------------------ light and shadow
SK = ['']           # the skin colour of whoever is being drawn, so p() knows to shade it as skin
COUNT = [0]
def shade(s, t): return mix(s, '#b03a5c' if int(s[1:3], 16) > 170 else '#4a1430', t)      # skin in shadow stays warm
def skl(s): return mix(s, '#5e1f33', .55)                                                # the line around skin
def clip(d, inside):
    COUNT[0] += 1
    return f'<clipPath id="k{COUNT[0]}"><path d="{d}"/></clipPath><g clip-path="url(#k{COUNT[0]})">{inside}</g>'
def sheen(d, kind='cl'): return f'<path d="{d}" fill="url(#{kind})"/>'
def blade(x0, y0, x1, y1, bend, w, col, op=1):
    """a stroke that starts and ends in a point: strands of hair and folds in cloth"""
    mx, my = (x0 + x1) / 2 + bend, (y0 + y1) / 2
    return f'<path d="M{x0:.1f} {y0:.1f}Q{mx-w:.1f} {my:.1f} {x1:.1f} {y1:.1f}Q{mx+w:.1f} {my:.1f} {x0:.1f} {y0:.1f}Z" fill="{col}" opacity="{op}"/>'
def folds(list_, col, op): return ''.join(blade(*f, col, op) for f in list_)
def ps(d, fill, *a, **k): return p(d, fill, *a, **k) + sheen(d)
def soft(d, fill): return p(d, fill) + sheen(d, 'tr')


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
    under = p('M-6.5 108 L6.5 108 L6.5 121 C9 127 4 133 -1 131 C-6 129 -6.5 125 -6.5 121Z', shade(s, .38), '')
    return p(d, s, skl(s)) + under + l('M-5 133 C-10 132 -16 133 -21 136 M5 133 C10 132 16 133 21 136', shade(s, .4), 1)

def limb(a, b, n, fill, line=None):
    # the outline leaves the top open, so the arm runs into the shoulder without a seam
    d = f'M{-a} 0 C{-a} {-a*1.2} {a} {-a*1.2} {a} 0 C{a*1.04} {n*.3} {b*1.02} {n*.7} {b} {n} C{b} {n+b} {-b} {n+b} {-b} {n} C{-b*1.02} {n*.7} {-a*1.04} {n*.3} {-a} 0Z'
    return p(d, fill, '') + (sheen(d) if fill != SK[0] else '') + \
        l(f'M{-a} {-a*.3} C{-a*1.04} {n*.3} {-b*1.02} {n*.7} {-b} {n} C{-b} {n+b} {b} {n+b} {b} {n} C{b*1.02} {n*.7} {a*1.02} {n*.4} {a*.9+b*.1} {n*.2}', line or dark(fill, .5), 1)

def hand(fill, m):
    k = 1.2 if m else .95
    return f'<g transform="translate(0 41) scale({k})">' + p('M3 2 C6 4 8 8 7.2 12 C6.8 13.4 5.3 13 5 11.6 C4.6 9.4 4 8 2.6 7Z', fill, skl(fill), .9) + \
        p('M-3.6 0 C-5 4 -5.4 8 -4.7 11 L-3.8 16.4 C-3.4 18 -2 17.8 -1.9 16.6 L-1.5 18.8 C-1.1 20.4 .6 20.2 .7 18.8 L1.2 17.8 C1.7 19.2 3.1 18.6 3.2 17.2 L4 11 C4.4 7 4.2 3 3.4 0Z', fill, skl(fill), .9) + \
        l('M-1.9 16.6 L-1.8 11 M.7 18.6 L.8 11.4 M3 16 L2.8 11.8', skl(fill), .6) + '</g>'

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
    out = f'<g transform="translate({x} {y})"><g class="u{side}">' + limb(a[0], a[1], 45, s, skl(s)) + \
        f'<g transform="translate(0 45)"><g class="f{side}">' + (PROPS[held](c) if held else '') + limb(a[1], a[2], 42, s, skl(s)) + hand(glove, m) + low + '</g></g>' + up + '</g></g>'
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
    one = p(LEG, s, skl(s)) + l('M-19 309 C-17 313 -13 313 -11 309', shade(s, .4), 1) + (over or '')
    hips = p('M-17.5 196 C-18 208 -29 213 -31 230 C-20 241 20 241 31 230 C29 213 18 208 17.5 196Z', s, skl(s))
    return one + f'<g transform="scale(-1 1) rotate(3 -15 230)">{one}</g>' + hips

def heels(col): return ps('M-20 389 C-15 393 -12 393 -8 389 C-5 398 -6 408 -10 414 C-13 417 -18 417 -20 413 C-23 406 -22 396 -20 389Z', col) + p('M-17.5 391 C-15 397 -12 397 -10.5 391 L-12 402 C-13 404 -15 404 -16 402Z', light(col, .45), '')
def boots(col, top=318, trim=None):
    return ps(f'M-26 {top} C-27 342 -23 370 -20.5 392 C-24 405 -22 416 -14 416 C-6 416 -5.5 405 -7.5 392 C-5 370 -4 342 -6 {top} C-12 {top+4} -20 {top+4} -26 {top}Z', col) + \
        p(f'M-27 {top-3} C-20 {top+2} -12 {top+2} -5 {top-3} L-5.4 {top+7} C-12 {top+11} -20 {top+11} -26.6 {top+7}Z', trim or light(col, .3)) + l(f'M-20 {top+16} C-20 352 -18 376 -16 396', light(col, .35), 1.6, 'opacity=".7"')
def sneaks(col): return p('M-22 392 C-16 396 -11 396 -5 392 C-3 402 -3 409 -4 413 L-24 413 C-25 407 -24 399 -22 392Z', col) + p('M-25 410 L-3 410 L-3 416 L-25 416Z', '#f7f3ee') + l('M-18 399 L-10 399 M-18 403 L-10 403', '#ffffff', 1.4)
def stocking(col, top=284): return ps(f'M-26.5 {top} C-25 300 -24.5 306 -23.5 312 C-26 336 -21 366 -18.5 394 L-9 394 C-6.5 366 -5.5 336 -7.5 312 C-6.5 302 -5 292 -4 {top}Z', col) + p(f'M-27 {top-3} L-3.6 {top-3} L-4 {top+4} L-26.6 {top+4}Z', light(col, .3))
def trouser(col, m=False):
    d = 'M-31 214 C-34 262 -31 300 -29 335 L-27 401 L-5 401 L-3 335 C-2 296 0 262 1 232Z' if m else 'M-31 216 C-34 258 -29 296 -27 330 L-26 401 L-5 401 L-3 330 C-2 292 -1 262 1 232Z'
    return soft(d, col) + l('M-17 262 C-17 310 -16 360 -16 398', dark(col, .25), 1.1)
def trousers(c, col, shoe, m=False):
    one = shoe + trouser(col, m)
    top = p('M-26 200 C-28 208 -31 214 -32 230 C-18 244 18 244 32 230 C31 214 28 208 26 200Z' if m else 'M-18 198 C-19 208 -30 212 -32 230 C-18 244 18 244 32 230 C30 212 19 208 18 198Z', col, '') 
    return one + f'<g transform="scale(-1 1) rotate(3 -15 230)">{one}</g>' + top + l('M0 226 L0 240', dark(col, .4), 1.2)
def shorts(c, col, trim, shoe): return legs(c, shoe + soft('M-31.5 214 C-34 230 -34 246 -34 258 C-24 263 -12 263 -2 260 C-1 250 0 242 1 232Z', col) + l('M-34 255 C-24 260 -12 260 -2 257', trim, 1.6)) + p('M-18 198 C-19 208 -30 212 -32 230 C-18 244 18 244 32 230 C30 212 19 208 18 198Z', col, '') + l('M0 226 L0 240', dark(col, .4), 1.1)
def belt(col, y=199, w=18.5, h=7): return p(f'M{-w} {y} C{-w/2} {y+3} {w/2} {y+3} {w} {y} L{w+1.5} {y+h} C{w/2} {y+h+3} {-w/2} {y+h+3} {-w-1.5} {y+h}Z', col)

def gown_back(col): return p('M4 220 L30 220 C38 280 46 340 58 402 C38 413 8 412 -6 404Z', dark(col, .28))
def gown(col, trim):
    d = 'M-17.5 198 C-19 210 -30 214 -32 232 C-37 285 -46 345 -60 402 C-38 414 -10 414 6 406 C2 350 3 302 15 262 C23 252 32 244 32 232 C30 214 19 210 17.5 198 C8 202 -8 202 -17.5 198Z'
    inside = folds(((-20, 212, -48, 410, 6, 5), (-12, 218, -30, 412, 5, 6), (-2, 214, -12, 412, 6, 6), (8, 218, -1, 410, 9, 4)), dark(col, .34), .6) + \
        folds(((-25, 226, -56, 404, 5, 3), (-16, 226, -39, 412, 5, 3.4), (-7, 222, -21, 412, 5, 3), (4, 222, -6, 408, 8, 2)), light(col, .4), .5)
    return p(d, 'url(#cloth)', dark(col, .5)) + clip(d, inside) + l('M-60 402 C-38 414 -10 414 6 406 C2 350 3 302 15 262 C23 252 32 244 32 232', trim, 2.6) + \
        l('M-58 396 C-38 407 -10 407 3 400', light(trim, .3), .8)
def flare(col, trim, n=284):
    hem = f'M-57 {n-6} C-50 {n+3} -44 {n} -38 {n+2} C-31 {n+8} -24 {n+2} -19 {n+4} C-12 {n+9} -6 {n+3} 0 {n+5} C6 {n+3} 12 {n+9} 19 {n+4} C24 {n+2} 31 {n+8} 38 {n+2} C44 {n} 50 {n+3} 57 {n-6}'
    d = f'M-17.5 198 C-22 214 -46 246 {hem[1:]} C46 246 22 214 17.5 198 C8 202 -8 202 -17.5 198Z'
    under = p(d, light(col, .55), dark(col, .3), .8, 'transform="translate(0 6)"')
    inside = folds(((-14, 204, -44, n+4, -6, 5), (-8, 206, -25, n+6, -4, 6), (-2, 206, -7, n+8, -2, 5), (5, 206, 14, n+8, 3, 6), (11, 204, 34, n+6, 5, 6), (15, 204, 52, n, 7, 4)), dark(col, .36), .6) + \
        folds(((-12, 206, -35, n+4, -5, 3), (-5, 206, -15, n+6, -3, 3), (2, 206, 3, n+6, 0, 2.6), (8, 206, 24, n+4, 4, 3)), light(col, .45), .5)
    return under + p(d, 'url(#cloth)', dark(col, .5)) + clip(d, inside) + l(hem, trim, 2.2)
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
    return p(f'M-29 152 {SIDE_F} {SIDE_F_R} {top}Z', 'url(#cloth)', dark(col, .5)) + l('M-22 171 C-16 176 -7 176 -2 170 M22 171 C16 176 7 176 2 170', dark(col, .3), .9, 'opacity=".45"')

def fit(c):
    a, b, t = c['col'][:3]           # main colour, second colour, trim
    k = c['fit_name']
    f = dict(behind='', back='', low='', top='', ua=none, fa=none)
    if k in LOOKS:
        f.update(LOOKS[k](c))
        return f
    if k == 'gown':
        f.update(back=gown_back(a), low=legs(c, heels(t)) + gown(a, t), top=bodice('heart', a) + l('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', t, 2.4) + belt(t), ua=off(b), fa=bangle(t))
    elif k == 'opera':
        f.update(back=gown_back(a), low=legs(c, heels(b)) + gown(a, t), top=bodice('halter', a) + l('M0 124 L0 196', t, 1.4) + o(0, 126, 3.4, t) + belt(b) + o(0, 204, 4.5, t), ua=glove_ua(b), fa=glove_fa(b), glove=b)
    elif k == 'cocktail':
        f.update(low=legs(c, heels(b)) + flare(a, t), top=bodice('heart', a) + l('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', t, 2.4) + belt(b) + p('M0 200 L-11 195 L-11 209Z M0 200 L11 195 L11 209Z', b) + o(0, 202, 3, t), ua=puff(b), fa=bangle(t))
    elif k == 'qipao':
        f.update(back=gown_back(a), low=legs(c, heels(t)) + gown(a, t), top=bodice('high', a) + l('M7 121 C4 132 14 140 28 146', t, 2.2) + o(9, 134, 2, t) + o(18, 141, 2, t) + p('M-8 116 C-3 120 3 120 8 116 L8 124 C3 127 -3 127 -8 124Z', t) + star(-13, 158, 9, t) + star(-6, 181, 6, light(a, .5)) + belt(t, h=4), ua=short(a, 9), fa=bangle(t))
    elif k == 'idol':
        f.update(low=legs(c, stocking(b) + boots(a, 330, t)) + flare(a, t, 272), top=bodice('square', b) + p('M-29 152 C-33 146 -34 137 -28 133.5 L-14 130 C-17 150 -15 166 -13 182 L-23 184 C-29 176 -29 160 -29 152Z M29 152 C33 146 34 137 28 133.5 L14 130 C17 150 15 166 13 182 L23 184 C29 176 29 160 29 152Z', a) + p('M0 150 L-10 144 L-10 157Z M0 150 L10 144 L10 157Z', t) + o(0, 150, 3, light(t, .4)) + belt(t), ua=none, fa=long_fa(a, t))
    elif k == 'chef':
        f.update(low=legs(c, stocking(dark(b, .15), 300) + heels(a)) + pencil(b, t), top=bodice('high', a) + p('M-7 127 L-13 201 L13 201 L7 127Z', light(a, .5), dark(a, .4)) + ''.join(o(x, y, 2, t) for x in (-7, 7) for y in (145, 160, 175, 190)) + p('M-9 119 L0 127 L9 119 L13 131 L0 139 L-13 131Z', b) + belt(b), ua=long_ua(a), fa=long_fa(a, b))
    elif k == 'blazer':
        f.update(low=trousers(c, a, heels(t)), top=bodice('square', b) + p('M-29 152 C-33 146 -34 137 -28 133.5 L-10 128 L-2 178 L-4 212 L-28 214 C-26 200 -20 194 -21 186 C-28 176 -28 160 -29 152Z M29 152 C33 146 34 137 28 133.5 L10 128 L2 178 L4 212 L28 214 C26 200 20 194 21 186 C28 176 28 160 29 152Z', 'url(#cloth)', dark(a, .5)) + both(p('M-11 128 L-20 134 L-19 146 L-14 146 L-2 178Z', light(a, .16), dark(a, .5))) + o(0, 184, 2.2, t) + p('M-24 156 l7 -3 l1 5 l-7 3Z', t), ua=long_ua(a), fa=long_fa(a, t))
    elif k == 'street':
        f.update(low=shorts(c, a, t, sneaks(t)), top=p('M-29 152 C-28 160 -29.5 166 -27 173 L-25 179 C-10 184 10 184 25 179 L27 173 C29.5 166 28 160 29 152 C24 147 19 140 17 131 L12 130 C11 146 -11 146 -12 130 L-17 131 C-19 140 -24 147 -29 152Z', b) + belt(t, 200, 19, 5) + both(p('M-28 133.5 C-34 137 -34 146 -30 152 C-32 170 -30 184 -31 194 L-20 196 C-19 176 -21 150 -16 130Z', c['col'][3] if len(c['col']) > 3 else light(a, .25))), ua=long_ua(c['col'][3] if len(c['col']) > 3 else light(a, .25)), fa=long_fa(c['col'][3] if len(c['col']) > 3 else light(a, .25), t))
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
    d = 'M-28.5 68 C-29.5 84 -26 97 -19 106 C-13 112 -6 117 0 117 C6 117 13 112 19 106 C26 97 29.5 84 28.5 68 C29 47 18 37 0 37 C-18 37 -29 47 -28.5 68Z' if m else 'M-28.5 70 C-30 84 -26 95 -17.5 104 C-11 110.5 -4.5 115.5 0 115.5 C4.5 115.5 11 110.5 17.5 104 C26 95 30 84 28.5 70 C29 47 18 37 0 37 C-18 37 -29 47 -28.5 70Z'
    ear = both(p('M-28 78 C-34 73 -36 86 -28 94Z', s, skl(s), 1) + l('M-29 82 C-32 81 -32 87 -29.5 89', shade(s, .4), .9))
    skin = f'<path d="{d}" fill="{s}"/>'
    # the fringe throws a shadow on the forehead, and the far cheek is turned from the light
    inside = f'<path d="{front_path(c)}" transform="translate(1.5 6)" fill="{shade(s, .32)}" opacity=".75"/>' + \
        f'<path d="M26 62 C27 86 21 101 3 113 L6 120 L36 114 L36 60Z" fill="{shade(s, .28)}" opacity=".7"/>' + \
        both(f'<ellipse cx="-18" cy="98.5" rx="8" ry="4.6" fill="url(#blush)" opacity="{.5 if c['stars'] == 5 else .55 if m else 1}"/>')
    if not m and c['stars'] == 4: inside += both(l('M-21.5 99.5 L-20 96.8 M-18.5 100 L-17 97.2 M-15.5 100 L-14 97.4', '#e8536a', .7, 'opacity=".5" stroke-linecap="round"'))
    nose = p('M.2 97.4 C1.6 98.4 3 99 3.2 100 C2 100.8 .4 100.8 -.8 100.2Z', shade(s, .42), '') + o(-.6, 96.2, .9, light(s, .75), 1.5, '')
    if m: nose = l('M1.6 88 C2.6 93 4 97 3.6 99 C2.6 100.2 .8 100.2 -.6 99.8', shade(s, .55), 1, 'stroke-linecap="round"') + nose
    lip = c.get('lip', mix(s, '#d6405c', .55 if not m else .22))
    ink = dark(mix(s, '#8a1f38', .7), .45)
    if m: mo = l('M-7 107.6 C-3 109.6 3 109.6 8 106', ink, 1.3, 'stroke-linecap="round"') + l('M-2.5 112 C-1 112.6 1.5 112.6 3 111.8', shade(s, .45), 1, 'stroke-linecap="round"')
    elif c.get('mouth') == 'open':
        mo = p('M-6.4 104.4 C-3 105.8 3 105.8 6.4 104.4 C5.6 112 -5.6 112 -6.4 104.4Z', '#8a1f38', ink, .9) + p('M-5.2 104.9 C-2.6 105.8 2.6 105.8 5.2 104.9 L4.7 106.4 C2 107.2 -2 107.2 -4.7 106.4Z', '#ffffff', '') + p('M-3.6 109.2 C-1.5 107.4 1.5 107.4 3.6 109.2 C2 110.8 -2 110.8 -3.6 109.2Z', '#ff8794', '')
    else:
        mo = p('M-5.4 105.6 C-3.4 104 -1.2 103.8 0 104.6 C1.2 103.8 3.4 104 5.4 105.6 C4 109.8 -4 109.8 -5.4 105.6Z', lip, '') + l('M-6.4 105 C-4 106.8 -1.2 105.8 0 106.2 C1.2 105.8 4 106.8 6.4 104.8', ink, .9, 'stroke-linecap="round"') + o(.8, 107.7, 1.7, light(lip, .7), .6, '')
    return ear + skin + clip(d, inside) + l(d, skl(s), 1.1) + nose + mo + (o(11, 107, .8, dark(s, .7), line='') if c.get('mole') else '')

def eyes(c):
    m, col = c['m'], c['eye']
    ink = dark(c['hair'], .84)
    white = 'M-10 1.5 C-8.5 -6 -3 -9 2 -8.6 C6 -8 8.6 -4 9 1 C8 6 4 8.8 -1 8.8 C-6 8.6 -9 5.6 -10 1.5Z'
    lash = p('M-14.8 -2.2 C-12.8 -2.2 -11.4 -3.2 -10.4 -4.6 C-7.4 -10.6 -2 -12.6 2.8 -11.8 C7.4 -10.8 9.8 -6 10 -.6 C8.4 -5.2 5.6 -7.6 2 -8 C-3 -8.4 -7.6 -5.2 -9.4 1.8 C-11.4 1.8 -13.6 .4 -14.8 -2.2Z', ink, '')
    if not m: lash += p('M-10.2 -5 L-15.8 -6.4 L-11.4 -2.6Z M-8 -8.2 L-12.4 -10.2 L-9.6 -6Z', ink, '')
    lash += l('M-9.4 -11.8 C-5 -15.8 3.4 -16 8 -12.2' if not m else 'M-9.4 -10 C-5 -15 3.4 -16 9 -12.6', shade(c['skin'], .75), .9, 'stroke-linecap="round"') + l('M-8.8 5 C-6 8.8 -2 9.8 2 9.4', ink, .8, 'opacity=".6" stroke-linecap="round"')
    flecks = ''.join(f'<path d="M0 1 L{x} {y}" stroke="{light(col, .55)}" stroke-width=".7" opacity=".55"/>' for x, y in ((-4.6, 4.4), (-2.8, 6.6), (0, 7.4), (2.8, 6.6), (4.6, 4.4)))
    iris = f'<ellipse cx="0" cy=".2" rx="6.5" ry="8.5" fill="url(#eye)" stroke="{dark(col, .75)}" stroke-width="1.1"/>{flecks}<ellipse cx="0" cy="4.9" rx="4.1" ry="2.7" fill="{light(col, .55)}" opacity=".6"/>' + \
        f'<ellipse cx="0" cy="-.4" rx="2.7" ry="3.9" fill="{dark(col, .88)}"/><path d="M-11 -10 H11 V-3.6 C5 -6.2 -5 -6 -11 -1.6Z" fill="#2a1638" opacity=".38"/>'
    out = ''
    for side in (-1, 1):
        flip = (f'scale({-side*1.08} .76) rotate(9)' if c['stars'] == 5 else f'scale({-side*1.06} .86) rotate(6)') if not m else f'scale({-side*.9} .52) rotate(5)'
        at = f'<g transform="translate({side*13.8} {86.5 if not m else 86.5})'
        if c.get('wink') and side == 1:
            out += f'{at} {flip}">' + p('M-14 -1.4 C-11 1 -9.6 1.6 -8.6 1.6 C-4 5.4 4 5.2 9.4 .4 C5 8 -5 8.6 -9.6 3.8 L-13 5.4 L-11.4 2.4Z', ink, '') + '</g>'
            continue
        shine = '<ellipse cx="-2.3" cy="-3.8" rx="2.2" ry="2.8" fill="#fff"/><circle cx="2.7" cy="3.9" r="1.2" fill="#fff" opacity=".95"/><circle cx="2.6" cy="-4.6" r=".7" fill="#fff" opacity=".8"/>'
        size = ('transform="translate(0 -.2) scale(.96 .82)"' if c['stars'] == 5 else 'transform="translate(0 -.4) scale(.98 .87)"') if not m else 'transform="scale(.7 .6)"'
        out += f'{at}"><clipPath id="e{side+1}"><path transform="{flip}" d="{white}"/></clipPath><path transform="{flip}" d="{white}" fill="#fffdfd"/><g clip-path="url(#e{side+1})"><g {size}>{iris}</g></g><g {size}>{shine}</g><g transform="{flip}">{lash}</g></g>'
    return f'<g class="blink">{out}</g>'

def brows(c):
    d = 'M-25 74 C-19 69 -12 70 -5 76.5 C-12 74.4 -19 73.4 -25 74Z' if c['m'] else 'M-23.5 69.4 C-18 63.8 -12 63.6 -6.5 66.8 C-12 65.8 -18 66.2 -23.5 69.4Z'
    return both(p(d, dark(c['hair'], .5), dark(c['hair'], .5), .5))

BANGS = {
    'sweep': 'C32 70 26 57 14 48 C7 62 -9 72 -24 73 C-28 77 -30 83 -32 90Z',
    'full': 'C31 82 29 75 26.5 70 C24 75 21 77 17 78 C18 74 17.5 70 16 66 C12 73 7 77 1.5 78 C3 73 3 70 2 66 C-2 73 -8 77 -13.5 78 C-12 73 -12 70 -13 66 C-17 72 -21 75 -26 76 C-29 80 -31 84 -32 90Z',
    'part': 'C31 74 22 55 4 44 C-13 55 -29 71 -32 90Z',
    'mess': 'C31 80 28 72 24 64 C23 70 21 74 18 78 C18 70 15 63 12 58 C10 66 7 72 2 77 C3 69 1 62 -2 57 C-5 66 -9 72 -15 78 C-13 71 -13 66 -14 62 C-17 70 -21 76 -26 80 C-29 82 -31 86 -32 90Z',
    'slick': 'C32 74 26 55 8 49 C-8 45 -25 53 -29 69 C-30 76 -31 82 -32 90Z',
    'side': 'C32 74 30 62 22 52 C20 66 8 80 -10 84 C-6 79 -4 75 -3 71 C-10 77 -19 80 -28 80 C-30 83 -31 86 -32 90Z',
}
def H(d, c):
    """a piece of hair, with strands that follow it from the top to the ends"""
    n = [float(x) for x in re.findall(r'-?\d*\.?\d+', d)]
    xs, ys = n[::2], n[1::2]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    count, mid, inside = max(3, round((x1 - x0) / 8)), (x0 + x1) / 2, ''
    for i in range(count):
        x = x0 + (i + .5) * (x1 - x0) / count
        wave = (7 if i % 2 else -7) * min(1, (y1 - y0) / 120)
        inside += blade(mid + (x - mid) * .6, y0 - 4, x + wave * .5, y1 - (i * 7 % 5) * (y1 - y0) * .04, wave, 2.6, dark(c['hair'], .34), .55)
        inside += blade(mid + (x + 3 - mid) * .6, y0 + (y1 - y0) * .12, x + 3 + wave * .5, y1 - (y1 - y0) * (.16 + (i * 5 % 4) * .06), wave, 1.3, light(c['hair'], .42), .55)
    return p(d, 'url(#hair)', dark(c['hair'], .6), 1.1) + clip(d, inside)
def strands(d, c, w=1.1): return l(d, dark(c['hair'], .32), w, 'stroke-linecap="round"')

def front_path(c): return ('M-32 90 C-46 50 -33 21 -2 21 C31 20 46 50 32 90 ' if c['stars'] == 5 else 'M-32 90 C-43 48 -27 25 0 25 C27 25 43 48 32 90 ') + BANGS[c['bangs']]

def hair_front(c):
    d = front_path(c)
    h, inside = c['hair'], ''
    for i, x in enumerate(range(-34, 35, 6)):        # strands fan out from the parting
        inside += blade(5 + x * .16, 25, x, 70 + abs(x) * .7 - (i % 3) * 3, -x * .22, 2.1, dark(h, .34), .55)
        inside += blade(6 + x * .2, 29, x + 3, 62 + abs(x) * .6 - (i % 2) * 4, -x * .22, 1.1, light(h, .45), .6)
    # the band of shine around the head
    for i in range(17):
        x = -30 + i * 3.7
        y, tall = 44 + x * x * .016, 5 + (i * 7 % 5) * 1.5
        inside += blade(x * .96, y - tall * .5, x * 1.03, y + tall, 0, 2.3, light(h, .7), .24 if c['m'] else .36)
    inside += f'<ellipse cx="-12" cy="36" rx="17" ry="8" fill="{light(h, .6)}" opacity=".2" transform="rotate(-24 -12 36)"/>'
    s = p(d, 'url(#hair)', dark(h, .6), 1.1) + clip(d, inside)
    s += strands('M3 25 C-3 20 -10 20 -14 23 M6 25 C13 19 20 22 24 26', c, .9)
    if c.get('locks', not c['m']):
        s += both(H('M-31 72 C-40 96 -39 120 -30 144 C-31 128 -25 112 -26 86Z', c) + strands('M-33 92 C-43 108 -41 124 -38 132', c, .9))
    if c['back'] == 'braid':
        y, x = 112, 27
        s += ''.join(H(f'M{x+i*.9-9+i*.3:.1f} {y+i*14} C{x+i*.9-8:.1f} {y+i*14+16} {x+i*.9:.1f} {y+i*14+20} {x+i*.9:.1f} {y+i*14+20} C{x+i*.9:.1f} {y+i*14+20} {x+i*.9+9:.1f} {y+i*14+15} {x+i*.9+9-i*.3:.1f} {y+i*14} C{x+i*.9+4:.1f} {y+i*14-6} {x+i*.9-4:.1f} {y+i*14-6} {x+i*.9-9+i*.3:.1f} {y+i*14}Z', c) for i in range(7)) + p(f'M{x} {y+100} h11 v7 h-11Z', c['col'][2]) + H(f'M{x} {y+107} C{x-4} {y+122} {x+3} {y+128} {x+5} {y+134} C{x+14} {y+126} {x+15} {y+116} {x+11} {y+107}Z', c)
    return s

def nape(c): return p('M-31 58 C-38 82 -34 98 -20 108 C-10 114 10 114 20 108 C34 98 38 82 31 58Z', dark(c['hair'], .4))

def hair_back(c):
    k = c['back']
    if k in BACKS: return BACKS[k](c)
    long_ = 'M-33 50 C-56 96 -54 160 -58 214 C-60 240 -56 256 -48 274 C-46 260 -43 252 -39 246 C-38 262 -32 276 -23 288 C-24 272 -22 262 -18 252 C-14 264 -8 274 0 282 C0 270 4 260 8 252 C13 264 18 276 26 288 C27 272 30 260 35 248 C40 258 45 266 50 274 C57 256 60 240 58 214 C54 160 56 96 33 50Z'
    wavy = 'M-32 48 C-60 72 -48 102 -58 126 C-70 150 -52 168 -62 192 C-70 216 -58 234 -70 260 C-58 260 -50 254 -45 246 C-46 264 -42 276 -32 290 C-32 272 -28 262 -21 252 C-18 268 -10 278 2 286 C-2 272 4 260 10 252 C16 266 22 280 34 290 C32 274 38 260 44 246 C52 254 60 260 70 260 C58 234 70 216 62 192 C52 168 70 150 58 126 C48 102 60 72 32 48Z'
    if k == 'long': return H(long_, c) + strands('M-36 110 C-40 150 -38 190 -36 224 M36 110 C40 150 38 190 36 224', c)
    if k == 'wavy': return H(wavy, c) + strands('M-40 110 C-48 136 -36 160 -44 186 C-48 206 -40 220 -42 236 M40 110 C48 136 36 160 44 186 C48 206 40 220 42 236', c)
    if k == 'pony': return H('M2 34 C44 4 82 46 72 104 C66 142 80 168 58 212 C58 184 46 168 46 136 C46 96 40 62 4 48Z', c) + strands('M34 32 C60 48 62 92 58 124 C56 150 66 170 60 196', c) + nape(c)
    if k == 'twin': return nape(c) + both(H('M-28 48 C-66 34 -80 84 -68 128 C-62 158 -76 178 -64 216 C-48 194 -48 166 -50 134 C-52 104 -48 78 -26 64Z', c) + strands('M-44 52 C-64 72 -62 108 -58 134 C-54 158 -64 178 -62 198', c) + o(-31, 54, 6, c['col'][2]))
    if k == 'bob': return H('M-33 50 C-52 76 -52 106 -46 134 C-40 134 -36 131 -33 127 C-30 133 -24 136 -17 136 C-15 130 -10 128 0 128 C10 128 15 130 17 136 C24 136 30 133 33 127 C36 131 40 134 46 134 C52 106 52 76 33 50Z', c)
    if k == 'bun': return nape(c) + H('M-19 24 C-24 2 24 2 19 24 C18 38 -18 38 -19 24Z', c) + strands('M-11 24 C-10 12 6 10 12 18', c)
    if k == 'buns': return nape(c) + both(o(-27, 32, 14, c['hair']) + strands('M-35 32 C-32 24 -22 24 -20 32', c))
    if k == 'braid': return nape(c)
    if k == 'mlong': return H('M-32 54 C-48 96 -46 136 -50 178 C-44 180 -40 178 -36 172 C-34 184 -30 192 -22 200 C-22 188 -18 180 -12 174 C-8 184 0 192 8 196 C6 186 12 178 18 172 C22 184 28 192 34 196 C32 184 36 176 40 170 C44 176 48 180 52 178 C46 136 48 96 32 54Z', c)
    if k == 'tail': return nape(c) + H('M10 100 C34 108 44 136 38 176 C28 164 20 140 6 122Z', c)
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


# ------------------------------------------------------------------ the 5 stars: their own hair, clothes and weapons
INK = '#17131f'
def S(d, col, line=None): return p(d, col, line, .9) + sheen(d)          # shaded cloth in any colour
def G(d, w=1.3): return l(d, GOLD, w, 'stroke-linecap="round"')          # gold piping
def gem(x, y, r, col): return p(f'M{x} {y-r*1.4} L{x+r} {y} L{x} {y+r*1.4} L{x-r} {y}Z', col, dark(GOLD, .3), 1) + p(f'M{x} {y-r*1.4} L{x+r} {y} L{x} {y}Z', light(col, .6), '')
def chain(d): return l(d, dark(GOLD, .25), 1.8) + l(d, light(GOLD, .4), 1.2, 'stroke-dasharray="1.6 1.8"')
def glow(s, col): return f'<g opacity=".35" stroke="{col}" stroke-width="7" stroke-linejoin="round">{s}</g>' + s
def legs2(c, left='', right=''):
    """like legs(), but each leg wears its own thing"""
    s = c['skin']
    one = lambda over: p(LEG, s, skl(s)) + l('M-19 309 C-17 313 -13 313 -11 309', shade(s, .4), 1) + over
    return one(left) + f'<g transform="scale(-1 1) rotate(3 -15 230)">{one(right or left)}</g>' + p('M-17.5 196 C-18 208 -29 213 -31 230 C-20 241 20 241 31 230 C29 213 18 208 17.5 196Z', s, skl(s))
def strap(y, col, w=0): return S(f'M{-29.6+w} {y} C-22 {y+4} -12 {y+4} {-2.6-w} {y} L{-2.8-w} {y+5} C-12 {y+9} -22 {y+9} {-29.4+w} {y+5}Z', col) + p(f'M-19 {y+2} h6 v7 h-6Z', GOLD, None, .8)
def tall_boots(col, trim, top=292):
    """pointed at the knee, laced, with a slim heel"""
    d = f'M-27 {top+8} L-16 {top-10} L-4.4 {top+8} C-5 {top+20} -7 312 -7.6 320 C-5.6 344 -7 372 -9 392 C-7 402 -7.6 412 -11 417 C-13 419 -16 419 -18 417 C-21 412 -21 402 -19 392 C-22 368 -26 342 -24.4 318Z'
    return S(d, col) + G(f'M-27 {top+8} L-16 {top-10} L-4.4 {top+8}', 1.8) + ''.join(l(f'M-20 {y} L-11 {y+4} M-11 {y} L-20 {y+4}', trim, .9) for y in range(top+16, 384, 12)) + p('M-19.4 390 C-16 393 -12 393 -9 390 L-9 395 C-12 398 -16 398 -19.4 395Z', trim)
def strappy(col): return heels(col) + l('M-18.6 384 C-15 388 -12 388 -9 384 M-19.6 374 L-8 382 M-7.6 372 L-19 382', col, 1.8)
def tails(col, lining, trim, wide=1):
    """the back of a long open coat, ending in points"""
    d = f'M-28 136 C-42 200 {-60*wide} 300 {-84*wide} 384 L{-60*wide} 370 L{-46*wide} 404 L-26 372 L-6 396 L16 368 L{40*wide} 402 L{56*wide} 366 L{82*wide} 378 C{60*wide} 300 42 200 28 136Z'
    return p(d, lining) + clip(d, folds(((-20, 150, -62*wide, 400, -8, 7), (-6, 150, -20, 396, -4, 7), (8, 150, 26, 396, 4, 7), (20, 150, 64*wide, 390, 8, 7)), dark(lining, .4), .7)) + \
        S(f'M-28 136 C-42 200 {-60*wide} 300 {-84*wide} 384 L{-60*wide} 370 L{-52*wide} 388 C{-40*wide} 300 -30 210 -14 140Z', col) + S(f'M28 136 C42 200 {60*wide} 300 {82*wide} 378 L{56*wide} 366 L{48*wide} 386 C{38*wide} 300 30 210 14 140Z', col) + \
        G(f'M{-84*wide} 384 L{-60*wide} 370 L{-52*wide} 388 M{82*wide} 378 L{56*wide} 366 L{48*wide} 386', 2) + l(f'M{-60*wide} 370 L{-46*wide} 404 L-26 372 L-6 396 L16 368 L{40*wide} 402 L{56*wide} 366', trim, 1.4)
def lapels(col, t, x=14):
    """the front edges of an open coat, slipping off the shoulders"""
    one = S(f'M-30 140 C-38 158 -36 180 -34 200 C-36 236 -44 280 -54 322 L-40 312 L-34 330 C-28 284 -24 240 -23 204 C-22 180 -20 160 {-x} 146 C-20 138 -26 136 -30 140Z', col) + G(f'M-34 330 C-28 284 -24 240 -23 204 C-22 180 -20 160 {-x} 146', 1.5)
    return both(one)
def bell(col, trim, lining):
    """a sleeve that starts below the elbow and falls open in points"""
    return lambda a: p('M-7 2 C-3 -2 4 -2 7 2 L22 44 L10 38 L2 54 L-8 38 L-22 46Z', lining) + S('M-7 2 C-3 -2 4 -2 7 2 L20 38 L9 31 L1 44 L-7 31 L-19 39Z', col) + l('M20 38 L9 31 L1 44 L-7 31 L-19 39', trim, 1.6) + p('M-7.6 0 C-3 -4 4 -4 7.6 0 L7.8 5 C3 2 -3 2 -7.8 5Z', trim)
def cuff(col, trim): return lambda a: S(f'M{-a[2]-2} 26 C-2 30 2 30 {a[2]+2} 26 L{a[2]+1.6} 42 L{-a[2]-1.6} 42Z', col) + l(f'M{-a[2]-2} 26 C-2 30 2 30 {a[2]+2} 26', trim, 1.5)
def wraps(col): return lambda a: ''.join(p(f'M{-a[1]-.4+y*.03:.1f} {y} L{a[1]+.4-y*.03:.1f} {y+4} L{a[1]+.3-y*.03:.1f} {y+8} L{-a[1]-.3+y*.03:.1f} {y+4}Z', col, dark(col, .35), .7) for y in range(4, 36, 6))
def band(col, trim): return lambda a: S(f'M{-a[0]-1.4} 22 C-3 26 3 26 {a[0]+1.4} 22 L{a[0]+1} 32 C3 36 -3 36 {-a[0]-1} 32Z', col) + l(f'M{-a[0]-1.4} 22 C-3 26 3 26 {a[0]+1.4} 22', trim, 1.3)
def waist(col, t, stone): return S('M-18 190 C-8 194 8 194 18 190 L20.5 206 C8 212 -8 212 -20.5 206Z', col) + G('M-18 190 C-8 194 8 194 18 190 M-20.5 206 C-8 212 8 212 20.5 206') + gem(0, 201, 5, stone)
def filigree(x=0): return G(f'M{x} 160 C{x-9} 166 {x-10} 178 {x} 186 C{x+10} 178 {x+9} 166 {x} 160 M{x} 166 L{x} 180 M{x-14} 170 C{x-12} 178 {x-9} 183 {x-5} 187 M{x+14} 170 C{x+12} 178 {x+9} 183 {x+5} 187', 1)
def collar(col, t): return S('M-9 128 C-12 120 -10 112 -7 108 L-3 116 L0 128 L3 116 L7 108 C10 112 12 120 9 128 C4 133 -4 133 -9 128Z', col) + G('M-7 108 L-3 116 L0 128 L3 116 L7 108', 1.2)
def shorts2(col, t):
    d = 'M-18 198 C-20 210 -31 213 -32.5 232 L-34 252 L-20 258 L-3 250 L0 240 L3 250 L20 258 L34 252 L32.5 232 C31 213 20 210 18 198 C8 202 -8 202 -18 198Z'
    return S(d, col) + G('M-34 252 L-20 258 L-3 250 M34 252 L20 258 L3 250', 1.5) + l('M0 206 L0 240 M-12 208 C-13 218 -20 224 -27 226 M12 208 C13 218 20 224 27 226', dark(col, .4), 1)

# ---- what floats behind them. Drawn first, so it never covers anyone
def rays(c, col): return ''.join(f'<path d="M0 {y} Q{x} {y-60} {x*1.7} {y-130}" fill="none" stroke="{col}" stroke-width=".9" opacity=".7"/>' + star(x*1.7, y-130, 5, light(col, .5)) for x, y in ((-60, 260), (-74, 330), (66, 250), (78, 320), (-46, 190), (50, 180)))
def sword(blade_col, edge, hilt, angle, long_=1):
    d = f'M-9 190 L-7 -40 L2 {-78*long_} L9 -38 L9 190Z'
    return f'<g transform="translate(0 190) rotate({angle}) scale(.8) translate(0 -190)">' + glow(p(d, blade_col, edge, 1.4), edge) + l('M0 -52 L0 184', light(blade_col, .5), 1.4) + p('M-22 186 L-9 194 L9 194 L22 186 L15 204 L-15 204Z', hilt) + S('M-4 204 h8 v44 h-8Z', INK) + gem(0, 254, 6, edge) + '</g>'
def crescent(col, angle): return f'<g transform="translate(0 170) rotate({angle}) scale(.82) translate(0 -170)">' + glow(p('M-10 246 C-34 130 -26 20 34 -52 C6 26 2 130 8 246Z', light(col, .6), col, 1.4), col) + l('M-2 236 C-18 140 -8 40 24 -34', '#ffffff', 1.5, 'opacity=".9"') + p('M-18 244 C-6 238 6 238 16 244 L10 256 L-12 256Z', GOLD) + S('M-5 256 h8 v42 h-8Z', INK) + l('M-1 298 C-10 316 4 330 -8 350 M-1 298 C8 314 -2 330 8 344', col, 1.6) + '</g>'
def spear(col, angle): return f'<g transform="translate(0 200) rotate({angle}) scale(.74) translate(0 -200)">' + S('M-2.6 -10 h5.2 v440 h-5.2Z', '#2b3a3a') + ''.join(G(f'M-3 {y} h6', 2.4) for y in (40, 48, 330, 338)) + glow(p('M0 -92 C15 -60 15 -34 4 -8 L-4 -8 C-15 -34 -15 -60 0 -92Z', light(col, .55), col, 1.4), col) + l('M0 -82 L0 -12 M0 -50 L7 -58 M0 -36 L8 -44 M0 -50 L-7 -58 M0 -36 L-8 -44', dark(col, .3), 1) + p('M-13 -8 C-6 -14 6 -14 13 -8 C8 0 4 2 0 8 C-4 2 -8 0 -13 -8Z', GOLD) + l('M-2 6 C-20 20 -10 38 -22 52 M2 6 C14 22 6 38 14 54', '#c9302c', 1.8) + '</g>'
def scythe(col, angle):
    teeth = ''.join(f'<path d="M0 -38 L4 -46 L8 -38Z" transform="rotate({i*15})" fill="{light(col, .6)}"/>' for i in range(24))
    return f'<g transform="translate(0 200) rotate({angle}) scale(.86) translate(0 -200)">' + S('M-3 10 h6 v400 h-6Z', '#26304f') + ''.join(G(f'M-3.4 {y} h6.8', 2.2) for y in (60, 68, 300, 308)) + f'<g transform="translate(0 4)">{teeth}' + glow(f'<circle r="39" fill="#d9e2f2" stroke="{col}" stroke-width="2"/>', col) + f'<circle r="29" fill="none" stroke="{dark(col, .2)}" stroke-width="1.4"/><path d="M-30 -22 A37 37 0 0 1 10 -36" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>' + p('M-9 -4 L9 -4 L6 22 L-6 22Z', GOLD) + gem(0, 2, 6, col) + '</g></g>'
def screens(c1, c2):
    r = ''
    for x, y, w, h, k in ((-112, 74, 46, 30, c1), (72, 56, 52, 34, c2), (-122, 190, 36, 26, c2), (88, 196, 38, 26, c1)):
        r += f'<g opacity=".85"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2" fill="{k}" fill-opacity=".18" stroke="{k}" stroke-width="1.3"/>' + ''.join(f'<rect x="{x+5+i*7}" y="{y+h-6-(i*5%4+1)*4}" width="4" height="{(i*5%4+1)*4}" fill="{k}"/>' for i in range(int((w-8)/7))) + f'<path d="M{x} {y+6} h{w}" stroke="{k}" stroke-width="1"/></g>'
    return r + ''.join(f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="{c1 if i % 2 else c2}" opacity=".7"/>' for i, (x, y, s) in enumerate(((-84, 130, 6), (-76, 144, 4), (78, 120, 7), (92, 134, 4), (-98, 250, 5), (100, 256, 6), (70, 290, 4), (-74, 300, 4))))
def cards():
    def card(x, y, r, mark, col): return f'<g transform="translate({x} {y}) rotate({r})">' + p('M-13 -19 h26 v38 h-26Z', '#fbf4e6', GOLD, 1.4) + f'<g transform="scale(.8)">{mark(col)}</g></g>'
    slice_ = lambda col: p('M0 12 L-10 -8 C-4 -12 4 -12 10 -8Z', '#ffd24d', '#a8632a') + o(-2, -3, 2.4, col, line='') + o(3, 2, 1.8, col, line='')
    chip = lambda x, y, col: f'<g transform="translate({x} {y})">' + o(0, 0, 11, col, line=GOLD) + f'<circle r="8.6" fill="none" stroke="#fbf4e6" stroke-width="3" stroke-dasharray="4 5"/>' + o(0, 0, 5, dark(col, .3), line=GOLD) + '</g>'
    return card(-92, 90, -24, slice_, '#c7281c') + card(-108, 150, -8, lambda col: gem(0, 0, 8, col), '#2fa58c') + card(92, 84, 20, lambda col: gem(0, 0, 8, col), '#c7281c') + card(110, 146, 6, slice_, '#c7281c') + chip(-90, 220, '#2f8f7c') + chip(96, 214, '#a3203a') + chip(-108, 262, '#a3203a') + chip(84, 268, GOLD)
def petals(col): return ''.join(f'<path d="M0 0 C-5 -5 -4 -12 0 -15 C4 -12 5 -5 0 0Z" fill="{col}" opacity=".8" transform="translate({x} {y}) rotate({r})"/>' for x, y, r in ((-96, 96, 30), (90, 80, -40), (-112, 170, 80), (108, 160, 120), (-88, 260, 10), (100, 250, -70), (-70, 60, 140), (66, 52, 60)))
def shards(col): return ''.join(glow(p('M0 -13 L4.5 0 L0 13 L-4.5 0Z', light(col, .6), col, 1).replace('<path', f'<path transform="translate({x} {y}) rotate({r}) scale({k})"'), col) for x, y, r, k in ((-98, 90, 20, 1.2), (96, 100, -25, 1), (-112, 180, -10, .8), (110, 190, 15, 1.3), (-94, 270, 30, 1), (92, 280, -30, .8)))

# ---- the eight outfits
def queen(c):
    red, cream, t = c['col']
    skirt = 'M-17.5 200 C-26 216 -40 244 -52 296 L-36 288 L-24 312 L-8 284 L4 300 L16 268 L32 246 C32 226 22 214 17.5 200 C8 204 -8 204 -17.5 200Z'
    return dict(behind=petals('#4c9a45'), back=tails(red, dark(red, .45), t, 1.05),
        low=legs2(c, strappy(t), strappy(t) + strap(272, INK)) + p(skirt, cream, None, .9, 'transform="translate(-1 8)"') + S(skirt, red) + clip(skirt, folds(((-14, 204, -42, 296, -6, 5), (-6, 206, -24, 312, -4, 5), (2, 206, 2, 300, 0, 5), (9, 206, 20, 262, 4, 4)), dark(red, .4), .7)) + G('M-52 296 L-36 288 L-24 312 L-8 284 L4 300 L16 268 L32 246', 2) + S('M-22 206 L-10 208 C-14 260 -20 310 -22 352 L-31 338 L-40 350 C-36 300 -28 250 -22 206Z', '#3f7d3a') + G('M-22 352 L-31 338 L-40 350', 1.6),
        top=bodice('heart', red) + p('M-9 153 C-6 170 -6 184 -8 194 L8 194 C6 184 6 170 9 153 C5 150 2 151 0 154 C-2 151 -5 150 -9 153Z', cream) + filigree() + G('M-29 152 C-22 145 -9 144 0 154 C9 144 22 145 29 152', 2) + waist(dark(red, .5), t, '#3fa35b') + chain('M-20 206 C-30 222 -26 236 -14 240 M20 206 C30 220 28 232 18 238'),
        ua=band(red, t), fa=bell(red, t, cream))
def spider(c):
    plum, black, t = c['col']
    return dict(behind=rays(c, '#d06be0'), back=tails(plum, '#6a1f58', '#d06be0', .95),
        low=legs2(c, stocking('#4a2a58', 266) + tall_boots(black, '#d06be0', 312) + strap(258, black)) + shorts2(black, t),
        top=bodice('halter', '#efe6f2') + S('M-20 166 C-12 172 12 172 20 166 L18 200 L-18 200Z', black) + ''.join(l(f'M-5 {y} L5 {y+5} M5 {y} L-5 {y+5}', t, 1) for y in (172, 180, 188)) + collar(plum, t) + gem(0, 134, 4, '#d06be0') + G('M-8 128 C-14 140 -18 150 -20 166 M8 128 C14 140 18 150 20 166', 1) + waist(plum, t, '#d06be0') + lapels(plum, t, 20) + chain('M-23 190 C-34 206 -30 226 -16 224'),
        ua=lambda a: limb(a[0]+2.6, a[1]+3, 45, plum) + G('M-9 30 L9 30', 1.3), fa=lambda a: limb(a[1]+2.6, a[2]+3, 26, plum) + S(f'M{-a[2]-4} 20 L{a[2]+4} 20 L{a[2]+5} 30 L{-a[2]-5} 30Z', light(plum, .15)) + G(f'M{-a[2]-5} 30 L{a[2]+5} 30', 1.5), glove=black)
def lancer(c):
    jade, ivory, t = c['col']
    left = S('M-39 156 C-43 150 -44 142 -39 137 C-31 130 -20 129 -12 122 L-6 206 L-14 300 L-22 352 L-32 334 L-46 356 C-42 290 -34 236 -29 204 C-30 186 -38 172 -39 156Z', ivory)
    return dict(behind=spear(jade, 24) + petals(jade), back=p('M-30 150 C-46 230 -56 310 -58 384 L-40 372 L-26 396 L-8 374 L10 396 L28 372 L46 392 L58 368 C54 300 46 230 30 150Z', dark(jade, .45)) + G('M-58 384 L-40 372 L-26 396 L-8 374 L10 396 L28 372 L46 392 L58 368', 1.6),
        low=trousers(c, '#20292c', S('M-28 330 L-16 322 L-3 330 L-5 398 C-4 406 -4 412 -5 416 L-27 416 C-28 408 -27 402 -26 396Z', '#2b3a3a') + G('M-28 330 L-16 322 L-3 330', 1.6), True) + S('M-28 330 L-16 322 L-3 330 L-5 398 C-4 406 -4 412 -5 416 L-27 416 C-28 408 -27 402 -26 396Z', '#2b3a3a') + f'<g transform="scale(-1 1) rotate(3 -15 230)">' + S('M-28 330 L-16 322 L-3 330 L-5 398 C-4 406 -4 412 -5 416 L-27 416 C-28 408 -27 402 -26 396Z', '#2b3a3a') + G('M-28 330 L-16 322 L-3 330', 1.6) + '</g>' + G('M-28 330 L-16 322 L-3 330', 1.6),
        top=S(f'M-39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 14 129 10 112 C4 117 -4 117 -10 112 C-14 129 -30 130 -39 137 C-44 142 -42 150 -39 156Z', '#20292c') + left + G('M-12 122 L-6 206 L-14 300 L-22 352 L-32 334 L-46 356', 2) + S('M39 156 C43 150 44 142 39 137 C31 130 20 129 12 122 L-2 152 L10 206 L22 262 L36 250 C34 236 31 218 29 204 C30 186 38 172 39 156Z', jade) + G('M12 122 L-2 152 L10 206 L22 262 L36 250', 2) + G('M20 150 C26 158 26 170 18 176 M18 176 C12 170 14 160 20 150 M18 176 L22 196', 1) + S('M-30 196 C-10 204 10 204 30 196 L31 208 C10 216 -10 216 -31 208Z', dark(jade, .5)) + G('M-30 196 C-10 204 10 204 30 196 M-31 208 C-10 216 10 216 31 208') + gem(-6, 206, 6, jade) + chain('M-30 146 C-18 158 -8 156 -2 152 M-34 154 C-20 170 -8 166 0 158') + l('M-8 212 C-14 236 -8 250 -14 272 M-4 212 C-4 236 2 248 -4 266', '#c9302c', 2) + collar('#20292c', t),
        ua=lambda a: limb(a[0]+2, a[1]+2.4, 45, ivory) + S('M-14 -6 C-8 -15 9 -14 13 -5 L15 12 L2 20 L-14 12Z', jade) + G('M15 12 L2 20 L-14 12', 1.6), fa=lambda a: limb(a[1]+1.6, a[2]+1.6, 38, '#20292c') + S(f'M{-a[1]-3} 6 L{a[1]+3} 6 L{a[2]+3} 34 L0 40 L{-a[2]-3} 34Z', jade) + G(f'M{-a[1]-3} 6 L{a[1]+3} 6 M{a[2]+3} 34 L0 40 L{-a[2]-3} 34 M0 10 L0 34', 1.3))
def ember(c):
    black, red, hot = c['col']
    return dict(behind=sword('#3a2328', hot, dark(red, .3), 32) + f'<g transform="translate(0 190) rotate(32) scale(.8) translate(0 -190)">' + l('M-2 -40 L4 -10 L-4 20 L5 50 L-2 84 L4 120 L-3 160 M4 -10 L8 0 M-4 20 L-8 32 M5 50 L8 60 M-2 84 L-8 92', hot, 1.8) + '</g>', back=tails(black, red, hot, 1.1),
        low=legs2(c, tall_boots(black, hot, 300) + strap(262, black), tall_boots(black, hot, 336) + ''.join(p(f'M-28 {y} L-3 {y+5} L-3.4 {y+10} L-27.6 {y+5}Z', '#e8dccb', '#a8937c', .7) for y in (268, 277, 286))) + shorts2(black, hot),
        top=S('M-29 152 C-28 160 -29.5 166 -27 173 L-22 184 L0 178 L22 184 L27 173 C29.5 166 28 160 29 152 C21 146 12 134 7 121 L-7 121 C-12 134 -21 146 -29 152Z', black) + l('M-29 152 C-21 146 -12 134 -7 121 M29 152 C21 146 12 134 7 121 M-22 184 L0 178 L22 184', hot, 1.4) + l('M0 124 L0 178', hot, 1.2) + gem(0, 150, 5, hot) + ''.join(p(f'M-19 {y} L19 {y+3} L19 {y+7} L-19 {y+4}Z', '#e8dccb', '#a8937c', .7) for y in (188,)) + S('M-18 198 L18 194 L20 203 L-20 207Z', red) + p('M-4 195 h9 v10 h-9Z', GOLD) + lapels(black, hot, 18) + chain('M20 200 C32 214 30 232 18 236'),
        ua=lambda a: limb(a[0]+2.6, a[1]+3, 45, black) + l('M-9 36 L9 36', hot, 1.4), fa=wraps('#e8dccb'))
def hacker(c):
    violet, dark_, t = c['col']
    pink = '#ff7ab8'
    return dict(behind=screens('#6fd6ff', pink), back='',
        low=legs2(c, stocking(dark_, 262) + ''.join(l(f'M-26 {y} C-20 {y+3} -10 {y+3} -5 {y}', pink, 2) for y in (272, 280)) + boots(violet, 348, t), strap(258, dark_) + boots(violet, 348, t)) + shorts2(dark_, t) + S('M-32 206 L-18 210 L-24 236 L-38 228Z', violet) + G('M-24 236 L-38 228', 1.4),
        top=S('M-29 152 C-28 160 -29.5 166 -27 173 L-24 180 C-10 185 10 185 24 180 L27 173 C29.5 166 28 160 29 152 C24 147 19 140 17 131 L12 130 C11 144 -11 144 -12 130 L-17 131 C-19 140 -24 147 -29 152Z', '#f4eefc') + p('M-10 152 h20 v14 h-20Z', dark_) + ''.join(f'<rect x="{x}" y="{y}" width="3.4" height="3.4" fill="{pink if i % 2 else "#6fd6ff"}"/>' for i, (x, y) in enumerate(((-6, 155), (2.6, 155), (-6, 160), (-1.7, 160), (2.6, 160)))) + both(S('M-32 150 C-40 160 -40 184 -36 196 L-20 190 C-22 176 -22 162 -19 150 C-24 144 -29 144 -32 150Z', violet) + G('M-20 190 C-22 176 -22 162 -19 150', 1.6) + l('M-37 191 L-20 185', pink, 3)) + belt(dark_, 199, 19, 6) + p('M-6 198 h12 v9 h-12Z', t) + chain('M-18 206 C-26 222 -14 230 -4 222'),
        ua=lambda a: S('M-10 18 C-15 26 -14 40 -9 48 L9 48 C14 40 14 26 10 18 C4 14 -4 14 -10 18Z', violet) + l('M-10 19 C-4 15 4 15 10 19', pink, 2.4), fa=lambda a: S('M-9 -3 C-14 8 -12 22 -7 29 L7 29 C12 22 13 8 9 -3Z', violet) + p('M-7.6 27 h15.2 v5 h-15.2Z', pink) + S('M-5 38 h10 v5 h-10Z', dark_), glove=dark_)
def frost(c):
    navy, ice, t = c['col']
    skirt = 'M-17.5 200 C-24 218 -34 244 -44 300 C-50 336 -58 372 -68 396 L-48 388 L-34 410 L-18 386 L-6 400 C-6 350 -2 300 14 256 C24 248 32 242 32 232 C30 214 20 210 17.5 200 C8 204 -8 204 -17.5 200Z'
    return dict(behind=crescent('#8fd0ff', -30) + shards('#8fd0ff'), back=p('M0 210 L28 214 C40 270 56 330 74 380 L54 376 L44 400 L24 380 L8 398Z', dark(ice, .3)) + l('M74 380 L54 376 L44 400 L24 380 L8 398', '#ffffff', 1.6),
        low=legs2(c, strappy('#dfeaf6'), strap(264, navy) + strappy('#dfeaf6')) + S(skirt, ice) + clip(skirt, folds(((-12, 206, -54, 396, -2, 6), (-6, 208, -32, 404, -2, 6), (0, 208, -12, 400, 0, 6), (6, 210, 2, 300, 4, 4)), '#7f9fcb', .55)) + l('M-68 396 L-48 388 L-34 410 L-18 386 L-6 400 C-6 350 -2 300 14 256 C24 248 32 242 32 232', '#ffffff', 2) + S('M-17 204 C-24 220 -34 240 -42 262 L-26 256 L-14 274 L0 238 L14 252 L30 232 C28 216 20 210 17 204Z', navy) + G('M-42 262 L-26 256 L-14 274 L0 238 L14 252 L30 232', 1.6),
        top=bodice('halter', ice) + S('M-29 154 C-28 160 -29.5 166 -27 173 C-23 183 -17.5 188 -17.5 200 L17.5 200 C17.5 188 23 183 27 173 C29.5 166 28 160 29 154 C16 162 8 166 0 176 C-8 166 -16 162 -29 154Z', navy) + G('M-29 154 C-16 162 -8 166 0 176 C8 166 16 162 29 154 M0 176 L0 196') + gem(0, 140, 4.6, '#8fd0ff') + p('M-7.4 116 C-3 120 3 120 7.4 116 L7.4 123 C3 127 -3 127 -7.4 123Z', navy) + waist('#101a36', t, '#8fd0ff') + l('M-16 206 C-30 240 -26 290 -40 330 M-12 208 C-20 240 -14 280 -24 310', '#cfe6ff', 2.4),
        ua=band(navy, '#cfe6ff'), fa=bell(ice, '#ffffff', '#7f9fcb'))
def tide(c):
    navy, white, t = c['col']
    aqua = '#45d3ea'
    leaf = 'M-17 202 C-30 216 -48 240 -56 282 C-46 280 -40 276 -34 270 C-32 280 -28 288 -20 294 C-16 284 -13 276 -10 266 C-6 274 -4 280 0 284 C4 280 6 274 10 266 C13 276 16 284 20 294 C28 288 32 280 34 270 C40 276 46 280 56 282 C48 240 30 216 17 202Z'
    return dict(behind=scythe(aqua, 28), back=p('M-14 206 C-40 260 -66 320 -96 356 C-72 356 -56 346 -46 334 C-50 356 -58 372 -68 384 C-44 376 -26 350 -20 316 L0 230 L20 300 C28 330 42 350 62 360 C56 346 54 334 54 322 C64 332 78 338 92 336 C66 306 40 260 14 206Z', navy) + l('M-96 356 C-72 356 -56 346 -46 334 C-50 356 -58 372 -68 384 C-44 376 -26 350 -20 316 M20 300 C28 330 42 350 62 360 C56 346 54 334 54 322 C64 332 78 338 92 336', aqua, 1.6),
        low=legs2(c, tall_boots(navy, aqua, 288), stocking(white, 270) + tall_boots(navy, aqua, 326)) + p(leaf, white, None, .9, 'transform="translate(0 7)"') + S(leaf, navy) + G('M-56 282 C-46 280 -40 276 -34 270 C-32 280 -28 288 -20 294 C-16 284 -13 276 -10 266 C-6 274 -4 280 0 284 C4 280 6 274 10 266 C13 276 16 284 20 294 C28 288 32 280 34 270 C40 276 46 280 56 282', 1.6) + l('M-14 208 C-26 228 -38 248 -44 268 M-6 210 C-10 232 -16 256 -20 280 M6 210 C10 232 16 256 20 280 M14 208 C26 228 38 248 44 268', aqua, 1),
        top=bodice('square', white) + S('M-29 152 C-28 160 -29.5 166 -27 173 C-23 183 -17.5 188 -17.5 200 L17.5 200 C17.5 188 23 183 27 173 C29.5 166 28 160 29 152 L18 148 L10 172 L0 180 L-10 172 L-18 148Z', navy) + G('M-18 148 L-10 172 L0 180 L10 172 L18 148') + p('M0 160 L-16 150 L-13 166Z M0 160 L16 150 L13 166Z M0 160 L-7 180 L0 175 L7 180Z', '#c9302c') + gem(0, 160, 4, aqua) + waist(navy, t, aqua) + S('M-44 142 C-42 128 -28 124 -16 130 L-22 146 C-30 144 -38 146 -44 152Z', navy) + G('M-44 152 C-38 146 -30 144 -22 146', 2) + ''.join(l(f'M{x} {y} v8', GOLD, 2) for x, y in ((-42, 151), (-37, 148), (-32, 146), (-27, 146))) + chain('M-22 142 C-10 152 8 148 20 136'),
        ua=none, fa=lambda a: limb(a[1]+1, a[2]+1, 41, white) + S(f'M{-a[1]-3} -2 L{a[1]+3} -2 L{a[2]+4} 14 L0 20 L{-a[2]-4} 14Z', navy) + G(f'M{a[2]+4} 14 L0 20 L{-a[2]-4} 14', 1.4), glove=white)
def gambler(c):
    wine, teal, t = c['col']
    fur = lambda s: ''.join(p(f'M0 0 C-9 -3 -11 -10 -7 -15 C-1 -13 5 -7 0 0Z', '#f3e6d2', '#b59d80', .7, f'transform="translate({x*s} {y}) rotate({r*s})"') for x, y, r in ((44, 158, 120), (47, 150, 95), (46, 141, 70), (40, 134, 40), (32, 131, 20), (24, 130, 5), (17, 131, -10), (13, 138, 160), (16, 148, 170), (20, 158, 170), (25, 148, 60), (33, 145, 70), (38, 150, 90)))
    return dict(behind=cards(), back=p('M-38 146 C-52 230 -62 310 -66 386 C-44 396 -20 398 0 392 C20 398 44 396 66 386 C62 310 52 230 38 146Z', dark(teal, .35)) + G('M-66 386 C-44 396 -20 398 0 392 C20 398 44 396 66 386', 2.4),
        low=trousers(c, '#2a2230', SHOE('#17131f') + G('M-24 398 L-7 398', 1.4), True),
        top=S(f'M-39 156 {SIDE_M} {SIDE_M_R} C42 150 44 142 39 137 C30 130 17 129 11 121 L0 172 L-11 121 C-17 129 -30 130 -39 137 C-44 142 -42 150 -39 156Z', teal) + S('M-30 168 L0 184 L30 168 L28 186 L27 206 L6 212 L0 204 L-6 212 L-27 206 L-28 186Z', '#2a2230') + G('M-30 168 L0 184 L30 168 M0 184 L0 204', 1.4) + ''.join(o(4, y, 1.6, t) for y in (190, 197)) + both(S('M-11 119 L-21 128 L-13 146 L-4 150Z', light(teal, .2))) + chain('M-10 128 C-6 150 6 150 10 128') + gem(0, 150, 4, '#e0405a') + both(S('M-40 150 C-46 180 -46 230 -56 330 L-42 326 L-34 336 C-28 280 -28 230 -27 200 C-27 180 -24 162 -20 146Z', wine) + G('M-42 326 L-34 336 C-28 280 -28 230 -27 200 C-27 180 -24 162 -20 146', 1.8)) + fur(1) + fur(-1) + belt('#17131f', 203, 27, 6) + p('M-6 202 h12 v9 h-12Z', t) + chain('M-6 210 C-16 226 -26 220 -27 210'),
        ua=lambda a: limb(a[0]+3, a[1]+3.4, 45, wine), fa=lambda a: limb(a[1]+3, a[2]+4, 28, wine) + S(f'M{-a[2]-5} 24 L{a[2]+5} 24 L{a[2]+5} 32 L{-a[2]-5} 32Z', teal) + G(f'M{-a[2]-5} 32 L{a[2]+5} 32', 1.6) + p('M-6 35 h12 v4 h-12Z', GOLD), glove=INK)
LOOKS = dict(queen=queen, spider=spider, lancer=lancer, ember=ember, hacker=hacker, frost=frost, tide=tide, gambler=gambler)

POSES.update({
    'poise': ((20, -10, 5, 7), (42, -112, 4, 5)),        # one arm down, one hand on the hip
    'coy':   ((40, -112, 4, 5), (16, -148, 4, 6)),       # hand on the hip, hand near the chin
    'cast':  ((62, 40, 7, 12), (30, -16, 6, 8)),         # one arm held out
    'calm':  ((22, -14, 5, 7), (26, -20, 5, 8)),
    'deal':  ((70, 62, 8, 12), (42, -112, 4, 5)),
})
BANGS.update({
    'point': 'C32 80 30 70 27 60 C27 71 24 80 19 86 C20 77 18 68 14 60 C11 72 6 84 -2 93 C1 82 0 71 -3 61 C-7 71 -13 79 -21 84 C-18 77 -18 72 -19 66 C-23 75 -28 81 -32 90Z',
    'curtain': 'C33 77 30 65 22 56 C16 50 9 46 5 41 C1 54 -10 66 -23 75 C-20 69 -19 65 -18 60 C-24 68 -29 78 -32 90Z',
    'veil': 'C32 76 29 63 22 52 C20 64 14 74 4 82 C7 76 8 71 8 65 C-1 78 -10 86 -20 92 C-18 86 -18 81 -19 76 C-23 82 -28 87 -32 90Z',
    'razor': 'C32 82 30 72 26 63 C26 74 23 82 18 88 C18 77 15 67 10 58 C8 68 4 77 -2 84 C-1 75 -3 67 -7 60 C-9 72 -15 82 -24 90 C-21 81 -21 73 -21 67 C-25 76 -29 83 -32 90Z',
})
def cap(c): return H('M-33 50 C-51 72 -50 102 -40 124 C-34 122 -30 118 -26 112 L26 112 C30 118 34 122 40 124 C50 102 51 72 33 50Z', c)
BACKS = {
    'flow': lambda c: H('M-32 46 C-58 76 -58 130 -62 176 C-66 214 -82 246 -100 270 C-82 268 -70 260 -62 250 C-64 278 -74 302 -88 322 C-62 310 -48 290 -42 266 C-40 286 -34 304 -24 318 C-24 294 -18 274 -10 260 C-4 278 6 294 18 304 C16 284 22 268 30 256 C36 276 48 294 66 304 C60 286 58 268 60 250 C70 260 82 266 96 266 C80 246 68 214 64 176 C58 130 58 76 32 46Z', c),
    'side': lambda c: cap(c) + H('M-22 98 C-52 106 -68 142 -62 184 C-58 216 -72 244 -90 262 C-66 262 -50 246 -43 226 C-41 246 -47 264 -56 278 C-34 266 -24 240 -26 210 C-28 170 -18 140 4 118Z', c),
    'high': lambda c: nape(c) + H('M8 26 C44 -8 94 16 98 66 C102 112 86 142 98 188 C102 208 114 222 126 230 C104 232 90 222 82 208 C84 226 80 242 70 256 C58 228 62 198 60 168 C58 126 62 78 12 46Z', c) + p('M10 24 C18 18 28 22 30 32 C28 42 18 46 10 42Z', c['col'][2]),
    'shag': lambda c: H('M-32 48 C-50 70 -49 96 -54 120 C-46 118 -39 114 -35 107 C-35 121 -31 132 -24 141 C-20 130 -14 122 0 122 C14 122 20 130 24 141 C31 132 35 121 35 107 C39 114 46 118 54 120 C49 96 50 70 32 48Z', c),
    'lance': lambda c: BACKS['shag'](c) + H('M12 104 C40 116 50 150 44 190 C42 214 50 234 62 250 C42 246 30 230 26 208 C24 224 18 236 10 246 C10 200 22 150 2 122Z', c),
}
WEAR.update({
    'circlet': lambda c: p('M-24 36 C-10 25 10 25 24 36 L19 15 L10 24 L0 2 L-10 24 L-19 15Z', GOLD) + gem(0, 19, 4, '#3fa35b') + both(o(-19, 14, 2, GOLD)) + o(0, 1, 2.2, GOLD) + flower(-28, 47, 8, '#fff6ec') + earrings(GOLD),
    'visor': lambda c: ''.join(p(f'M{x-12} 40 C{x-10} 33 {x+10} 33 {x+12} 40 C{x+10} 51 {x-10} 51 {x-12} 40Z', '#5b2a78', GOLD, 1.5) for x in (-14, 14)) + l('M-23 42 L-17 37 M5 42 L11 37', '#ffffff', 1.5, 'opacity=".6"') + l('M-3 40 L3 40', GOLD, 2) + earrings('#d06be0'),
    'laurel': lambda c: ''.join(p('M0 0 C-5 -6 -4 -14 0 -19 C4 -14 5 -6 0 0Z', col, dark(GOLD, .3), .9, f'transform="translate({x} {y}) rotate({r})"') for x, y, r, col in ((-32, 64, -34, GOLD), (-33, 54, -16, '#5fd39a'), (-30, 44, 4, GOLD))) + l('M-33 66 C-38 84 -34 96 -38 110', '#c9302c', 1.8) + both(o(-33, 98, 2, '#5fd39a')),
    'fangs': lambda c: both(p('M-14 30 C-28 20 -34 6 -30 -8 C-24 4 -16 10 -7 24Z', '#2a1a20') + l('M-27 2 C-22 12 -16 18 -10 26', c['col'][2], 1.6)) + earrings(c['col'][2]),
    'goggles': lambda c: l('M-37 56 C-22 34 22 34 37 56', INK, 6) + ''.join(p(f'M{x-14} 42 C{x-12} 32 {x+12} 32 {x+14} 42 C{x+12} 54 {x-12} 54 {x-14} 42Z', '#38b6e8', '#e8e4f4', 2.6) + l(f'M{x-8} 44 L{x-1} 37', '#ffffff', 2, 'opacity=".8"') for x in (-15, 15)) + both(o(-33, 98, 2.4, '#ff7ab8')),
    'ribbon': lambda c: p('M20 30 C34 12 52 18 48 32 C44 40 30 38 20 32Z M20 32 C40 40 46 54 38 60 C28 56 22 44 18 34Z', '#4a68b8') + l('M22 34 C44 60 36 96 52 124 M20 36 C34 64 28 92 38 116', '#4a68b8', 2.6) + gem(21, 32, 4, '#8fd0ff') + earrings('#8fd0ff'),
    'bicorne': lambda c: S('M-44 36 C-34 6 -12 0 6 2 C28 2 44 18 46 40 C28 26 -20 24 -44 36Z', c['col'][0]) + G('M-44 36 C-20 24 28 26 46 40', 2.2) + gem(-14, 18, 5, '#45d3ea') + p('M-14 16 C-34 6 -46 -8 -44 -20 C-28 -18 -14 -4 -10 14Z', '#fdf8ee') + earrings('#45d3ea'),
    'tint': lambda c: ''.join(p(f'M{x-12} 83 L{x+12} 83 L{x+9} 95 C{x+4} 99 {x-5} 99 {x-9} 95Z', '#e0405a', GOLD, 1.2).replace('fill=', 'fill-opacity=".32" fill=') for x in (-14.5, 14.5)) + l('M-3 85 L3 85', GOLD, 1.6) + p('M-33 97 L-37 106 L-33 116 L-29 106Z', '#2fa58c', GOLD, 1),
})


def draw(c):
    SK[0], COUNT[0] = c['skin'], 0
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
    defs = grad('hair', light(c['hair'], .16), c.get('tips', dark(c['hair'], .18))) + grad('cloth', light(col, .14), dark(col, .2), '.4') + grad('eye', dark(c['eye'], .55), c.get('eye2', light(c['eye'], .22)))
    side = lambda i, stops: f'<linearGradient id="{i}">' + ''.join(f'<stop offset="{at}" stop-color="{col}" stop-opacity="{op}"/>' for at, col, op in stops) + '</linearGradient>'
    s = c['skin']
    defs += side('sk', ((0, light(s, .8), .55), (.22, light(s, .8), 0), (.6, shade(s, .4), 0), (.7, shade(s, .4), .5), (1, shade(s, .5), .75)))
    defs += side('tr', ((0, '#1d1026', .22), (.3, '#1d1026', 0), (.8, '#1d1026', 0), (1, '#1d1026', .14)))
    defs += side('cl', ((0, '#ffffff', .05), (.2, '#ffffff', .26), (.36, '#ffffff', 0), (.6, '#1d1026', 0), (.7, '#1d1026', .2), (1, '#1d1026', .36)))
    defs += '<radialGradient id="blush"><stop offset="0" stop-color="#ff5a72" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a72" stop-opacity="0"/></radialGradient>'
    small = 'transform="translate(0 114) scale(.87 .84) translate(0 -116)"' if not five else 'transform="translate(0 113) scale(.8 .77) translate(0 -116)"'
    if five: defs += f'<radialGradient id="glow"><stop offset="0" stop-color="{light(c["col"][2], .2)}" stop-opacity=".5"/><stop offset="1" stop-color="{c["col"][2]}" stop-opacity="0"/></radialGradient>'
    body = (aura(c) if five else '') + '<ellipse cx="0" cy="416" rx="46" ry="7" fill="#000" opacity=".3"/><g class="bob"><g class="sway"><g transform="translate(0 416) scale(1 1.05) translate(0 -416)">' + \
        c['fit']['behind'] + (cape(*c['cape']) if c.get('cape') else '') + c['fit']['back'] + f'<g {small}><g class="hb">{hair_back(c)}</g></g>' + c['fit']['low'] + \
        '<g class="top">' + torso(c) + c['fit']['top'] + (p('M-7 119 C-3 122.5 3 122.5 7 119 L7 124 C3 127.5 -3 127.5 -7 124Z', c['choker']) + o(0, 126, 2.4, GOLD) if c.get('choker') else '') + arm(c, 'R') + arm(c, 'L') + \
        f'<g class="head"><g {small}>' + face(c) + eyes(c) + hair_front(c) + brows(c) + WEAR[c.get('wear', 'plain')](c) + '</g></g></g></g></g></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" id="still" viewBox="0 0 300 460"><style>{css}</style><defs>{defs}</defs><g stroke-linejoin="round"><g transform="translate(150 30)">{body}</g></g></svg>\n'


SKIN = ['#fde3d3', '#f8cfb4', '#e9b18c', '#c98a62', '#8f5a3c']
def who(id, stars, sex, skin, hair, back, bangs, eye, outfit, col, pose, **more):
    return dict(id=id, stars=stars, m=sex == 'm', skin=SKIN[skin], hair=hair, back=back, bangs=bangs, eye=eye, fit_name=outfit, col=col, pose=pose, **more)

CAST = [
    # limited 5 stars
    who('margherita', 5, 'f', 0, '#b8242c', 'flow', 'curtain', '#2f9a55', 'queen', ('#c21f2e', '#fff1dc', GOLD), 'calm', wear='circlet', eye2='#ffd66b', choker='#3f7d3a', tips='#5e0f22', beat=1.5),
    who('truffle', 5, 'f', 0, '#6b2f5e', 'side', 'veil', '#8a3fd0', 'spider', ('#2b1c38', '#17111f', GOLD), 'poise', wear='visor', eye2='#ff8fc4', mole=1, tips='#b04a8c', lip='#a02a5c', beat=1.6),
    who('basil', 5, 'm', 1, '#2c4a44', 'lance', 'razor', '#1f9a78', 'lancer', ('#2a9a76', '#eef0e6', GOLD), 'calm', wear='laurel', eye2='#a8f0c8', tips='#4fc49a', beat=1.55),
    # standard 5 stars
    who('diavola', 5, 'f', 2, '#2a1d2c', 'flow', 'point', '#d8281c', 'ember', ('#1d1720', '#8f1622', '#ff5a2b'), 'cast', wear='fangs', eye2='#ffc24a', tips='#c22a20', choker='#c3201a', lip='#b3202c', beat=1.2),
    who('quattro', 5, 'f', 3, '#e9d9a8', 'high', 'razor', '#3f7de8', 'hacker', ('#6f4fd0', '#221b36', '#ffcc3f'), 'cast', wear='goggles', wink=1, eye2='#9af0ff', tips='#ff8fc0', beat=1.05),
    who('burrata', 5, 'f', 0, '#e4ebf7', 'flow', 'point', '#c0304a', 'frost', ('#1e2c58', '#dcebfa', '#dfe9f6'), 'calm', wear='ribbon', eye2='#ffb0b8', tips='#9fbbe4', beat=1.7),
    who('napoli', 5, 'f', 2, '#2f3a80', 'flow', 'veil', '#2f6fe0', 'tide', ('#1f2f66', '#f6f3ee', GOLD), 'poise', wear='bicorne', eye2='#6ff0ee', tips='#45b8dc', beat=1.35),
    who('calzone', 5, 'm', 3, '#d9b873', 'shag', 'curtain', '#a32f8a', 'gambler', ('#5a1430', '#1f7a70', GOLD), 'deal', wear='tint', eye2='#58d8e8', tips='#a87838', beat=1.4),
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

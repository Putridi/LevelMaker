PUT_AWAY = '''<h3>Putting tools away</h3>
<p>When you finish a line or an area, the tool puts itself away: you are back on <strong>Select / move</strong> with the thing you just drew selected, so you can change its settings straight away. <strong>Right-click</strong>, <kbd>Esc</kbd> or clicking the tool's button again also puts away a drawing or placing tool. To draw several in a row, tick <strong>Keep drawing after finishing</strong>.</p>
'''

CITY = '''<h3>Cities</h3>
<p>Choose <strong>City</strong>, pick a type, draw round an area and right-click. A few hundred metres across is a good start. Streets, blocks, buildings, parks, squares and landmarks are laid out, and the ground is eased level underneath.</p>
<table>
<tr><th>City type</th><th>Character</th></tr>
<tr><td>European city centre</td><td>Boulevard blocks, apartments and shops with flats, a city hall and a church.</td></tr>
<tr><td>Old town</td><td>Small crooked blocks and narrow streets.</td></tr>
<tr><td>Italian city</td><td>Palazzi, town houses and villas.</td></tr>
<tr><td>American downtown</td><td>Skyscrapers and offices in the middle, brick row houses further out.</td></tr>
<tr><td>Modern business district</td><td>Glass towers with plenty of open space.</td></tr>
<tr><td>Soviet city</td><td>Large blocks of apartment slabs and wide avenues.</td></tr>
<tr><td>Middle Eastern city</td><td>Flat-roofed blocks, tight streets and mosques.</td></tr>
<tr><td>Industrial district</td><td>Factories, warehouses and containers.</td></tr>
</table>
<p>You can change block size, street and avenue widths, how crooked the streets are, the grid angle, pavement, downtown size, building height, parks, squares and how much the ground is levelled. Click a city with <strong>Select / move</strong> to change it; changing it builds it again, so do that before moving single buildings by hand. Very large cities stop at about 2,600 buildings. The buildings are block-out shapes without interiors.</p>
'''

WOODS = '''<h3>Changing woodland, and building over it</h3>
<p>Click a wood with <strong>Select / move</strong>. <strong>Trees</strong>, <strong>Bushes</strong>, <strong>Long grass</strong> and <strong>Tree size</strong> redraw while you drag the slider. The note underneath says if a very large wood has reached its planting limit.</p>
<p>Farmland, villages, buildings, cities and military bases clear the woodland where they are placed, including the woodland tracks across fields, cities and bases. <strong>Stand back from buildings</strong> in the woodland settings sets how far the trees keep from houses. Move or delete the building work and the trees grow back. Plants you painted by hand under new work are removed if <strong>Clear plants under new ones</strong> is ticked.</p>
'''

TEXT = '''
CITIES AND EASIER DRAWING
- City: draw an area and get streets, blocks, buildings, parks and landmarks. Eight city types.
- Woodland: density and tree size redraw while you drag the sliders.
- Fields, villages, cities and bases clear the woodland under them.
- Tools put themselves away after you finish. Right-click or Esc also puts one away.
'''

if __name__ == '__main__':
    for name in ('ER2-Terrain-Tool', 'OHD-Terrain-Tool', 'Unreal-Terrain-Tool'):
        path = f'src/editions/{name}/User Guide.html'
        s = open(path, encoding='utf-8').read()
        if 'Putting tools away' in s:
            print(name, 'already done')
            continue
        for mark, add in (('<h3>Houses along roads, with shared walls</h3>', PUT_AWAY),
                          ('<h3>Spawns, objectives and the play boundary</h3>', CITY + WOODS)):
            assert s.count(mark) == 1, (name, mark, s.count(mark))
            s = s.replace(mark, add + mark)
        open(path, 'w', encoding='utf-8', newline='\n').write(s)
        # the Unreal edition's READ ME is written by build_ue.py itself
        if name != 'Unreal-Terrain-Tool':
            path = f'src/editions/{name}/READ ME.txt'
            r = open(path, encoding='utf-8').read().rstrip('\n')
            open(path, 'w', encoding='utf-8', newline='\r\n').write(r + '\n' + TEXT)
        print(name, 'ok')

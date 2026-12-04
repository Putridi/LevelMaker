# Builds the three HTML editions and "Terrain Tool Studio.exe". Needs Python 3. The exe is built with csc.exe on Windows, or Mono mcs elsewhere.
import os, shutil, subprocess, sys, zipfile
os.chdir(os.path.dirname(os.path.abspath(__file__)))


def run(*args):
    subprocess.run([sys.executable, *args], check=True)


run('src/patch_city.py')      # writes er2-terrain-tool.html from the base snapshot
run('src/patch_soviet.py')    # Soviet blocks and natural street plans
run('src/patch_water.py')     # rivers with meanders and flood plains, lakes, bridges that snap to banks
run('src/patch_roads.py')     # kerbs, flared junctions, roundabouts
run('src/patch_scenarios.py') # one-click preset maps
run('src/patch_compare.py')   # remember the terrain and show where it changed
run('src/build_share.py')     # Easy Red 2 edition
run('src/build_ohd.py', 'src')  # Operation: Harsh Doorstop edition
run('src/build_ue.py')        # Squad / Unreal edition
run('src/studio/build_studio.py')  # the Windows program

if '--zip' in sys.argv:
    for name in ('ER2-Terrain-Tool', 'OHD-Terrain-Tool', 'Unreal-Terrain-Tool', 'Terrain-Tool-Studio'):
        with zipfile.ZipFile(f'share/{name}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
            for f in os.listdir(f'share/{name}'):
                z.write(f'share/{name}/{f}', f'{name}/{f}')
        print('share/' + name + '.zip')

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
    for name in ('ER2-Terrain-Tool', 'OHD-Terrain-Tool', 'Unreal-Terrain-Tool', 'Terrain-Tool-Studio', 'Terrain-Tool-Studio-Portable'):
        with zipfile.ZipFile(f'share/{name}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
            for root, _, names in os.walk(f'share/{name}'):
                for f in sorted(names):
                    full = os.path.join(root, f)
                    info = zipfile.ZipInfo.from_file(full, os.path.relpath(full, 'share'))
                    info.compress_type = zipfile.ZIP_DEFLATED
                    if f.endswith(('.command', '.sh')):
                        info.external_attr = 0o755 << 16     # so Mac and Linux can run the launchers
                    z.writestr(info, open(full, 'rb').read())
        print('share/' + name + '.zip')

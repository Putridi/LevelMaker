# Builds the editor pages that the desktop program (desktop/) packages. Needs Python 3.
# Then, for the installer:  cd desktop && npm install && npm run dist
import os, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))


def run(*args):
    subprocess.run([sys.executable, *args], check=True)


run('src/patch_city.py')      # writes er2-terrain-tool.html from the base snapshot
run('src/patch_soviet.py')    # Soviet blocks and natural street plans
run('src/patch_water.py')     # rivers with meanders and flood plains, lakes, bridges that snap to banks
run('src/patch_roads.py')     # kerbs, flared junctions, roundabouts
run('src/patch_scenarios.py') # one-click preset maps
run('src/patch_compare.py')   # remember the terrain and show where it changed
run('src/patch_biomes.py')    # biome presets that recolour the whole map
run('src/patch_sites.py')     # library buildings, sites, shops and dam walls
run('src/patch_details.py')   # street details: traffic, lamps, benches, bins and more along the roads
run('src/patch_bridges.py')   # each bridge is one mesh that follows its curve
run('src/patch_viewport.py')  # Unreal-style viewport: Top / Front / 3D / Split, full screen, view modes
run('src/patch_gizmo.py')     # move / rotate / scale gizmo with Unreal's keys
run('src/patch_options.py')   # garden range, outbuildings, buildings moved by hand stay put
run('src/patch_select.py')    # pick several things, move them together, snap and line up
run('src/patch_history.py')   # History list beside Undo / Redo
run('src/patch_damage.py')    # Damage brush for buildings
run('src/patch_presets.py')   # saveable presets for villages, sites, buildings and towns
run('src/patch_infra.py')     # railways, power lines, harbour walls, breakwaters and piers
run('src/patch_gameplay.py')  # capture zone shapes, capture order, main bases, gameplay checks and gameplay.json
run('src/patch_dams.py')     # Dam tool: styles per theme, height set by dragging
run('src/patch_atlas.py')     # one material with a colour atlas texture for an export (Building Maker option)
run('src/patch_collision.py') # bridges and dams collide with their own shape; library buildings bring their collision mesh
run('src/patch_levelfit.py')  # buildings that differ from their type's shared mesh get their own mesh in the Unreal level
run('src/patch_perf.py')      # speed-ups for big maps (same results)
run('src/patch_materials.py') # terrain level meshes share the one colour atlas material
run('src/patch_pluginhooks.py') # the Unreal plugin can pass its own folders to build_level.py
run('src/patch_swaps.py')     # things that differ only in colour share one mesh; each copy sets its own colours
run('src/patch_blockout.py')   # few shared building meshes in the Unreal level
run('src/patch_pivot.py')      # building meshes have their pivot at the middle of the footprint
run('src/patch_reuse.py')     # meshes already in the Unreal project are reused, not imported again
run('src/patch_palette.py')   # the Unreal level uses one shared palette of 10 colours
run('src/patch_batches.py')   # place the level in batches: foliage, buildings, details
run('src/patch_tweaks.py')    # fine-tune a block of a Soviet city
run('src/patch_sitepreview.py')  # live preview and facing arrow when turning a site
run('src/patch_village.py')      # fine-tune villages: tuned parts, car parks, footpaths, gardens
run('src/patch_areas.py')        # fine-tune woods, field parcels and base layouts
run('src/patch_gamehide.py')   # no spline guide boxes in game view, fly or walk
run('src/patch_fly.py')       # fly camera for the 3D view (hold the right mouse button and use WASD)
run('src/build_share.py')     # Easy Red 2 edition
run('src/build_ohd.py', 'src')  # Operation: Harsh Doorstop edition
run('src/build_ue.py')        # Unreal edition
run('src/build_squad.py')     # Squad SDK edition, split off from the Unreal one
run('src/studio/build_studio.py')  # the Studio pages, copied into desktop/app

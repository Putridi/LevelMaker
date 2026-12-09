# Sets up the match from the terrain tool's gameplay.json in the level that is open in the Unreal editor.
# For UE 4.26 or later and UE5 (Squad SDK and OHD too). Keep this file beside gameplay.json, open your level,
# then Tools > Execute Python Script (UE5) or File > Execute Python Script (UE4) and choose this file.
# Run it again at any time: it removes what it placed before and places everything again.
#
# What it places (all in the Outliner folder TerrainTool/Gameplay, all tagged TerrainToolGameplay):
#   spawns        Player Start actors, tagged Team1 or Team2 and Spawn
#   main bases    trigger volumes the size of the zone, tagged Team1 or Team2 and MainBase
#   objectives    trigger volumes the size of the zone, tagged Objective and Order_<n> (0 = any order)
#   vehicles      Target Points tagged Vehicle
#   play area     Target Points at the corners, tagged PlayArea and PlayArea<n>_<corner>, in order
# A game mode or level blueprint can find them with Get All Actors With Tag.
import json
import os
import unreal

# ---- settings you can change -------------------------------------------------
ZONE_HEIGHT_CM = 4000      # how tall the trigger volumes are (they stand on the ground in the middle)
SNAP_TO_GROUND = True      # trace down to whatever is under each point (landscape, buildings)
PLAYER_STARTS = True       # False places Target Points for spawns instead of Player Starts
ROUND_ZONES = 'cylinder'   # 'cylinder' (a Trigger Capsule) or 'sphere' (a Trigger Sphere)
# ------------------------------------------------------------------------------

HERE = os.path.dirname(os.path.abspath(__file__))
TAG = 'TerrainToolGameplay'
FOLDER = 'TerrainTool/Gameplay'


def read():
    with open(os.path.join(HERE, 'gameplay.json'), encoding='utf-8') as f:
        return json.load(f)


def editor_world():
    try:
        return unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    except Exception:
        return unreal.EditorLevelLibrary.get_editor_world()


def actors():
    try:
        return unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors()
    except Exception:
        return unreal.EditorLevelLibrary.get_all_level_actors()


def spawn(cls, location, yaw):
    rotation = unreal.Rotator(roll=0, pitch=0, yaw=yaw)
    try:
        return unreal.get_editor_subsystem(unreal.EditorActorSubsystem).spawn_actor_from_class(cls, location, rotation)
    except Exception:
        return unreal.EditorLevelLibrary.spawn_actor_from_class(cls, location, rotation)


def destroy(actor):
    try:
        unreal.get_editor_subsystem(unreal.EditorActorSubsystem).destroy_actor(actor)
    except Exception:
        unreal.EditorLevelLibrary.destroy_actor(actor)


def clear():
    old = [a for a in actors() if TAG in [str(t) for t in a.tags]]
    for actor in old:
        destroy(actor)
    return len(old)


def ground(x, y, z):
    """the height of whatever is under x, y; z (from the terrain tool) when nothing is hit"""
    if not SNAP_TO_GROUND:
        return z
    try:
        world = editor_world()
        hit = unreal.SystemLibrary.line_trace_single(world, unreal.Vector(x, y, z + 50000), unreal.Vector(x, y, z - 50000),
                                                     unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, False, [], unreal.DrawDebugTrace.NONE, True)
        if hit is None:
            return z
        parts = unreal.GameplayStatics.break_hit_result(hit)
        # (blocking hit, initial overlap, time, distance, location, impact point, ...)
        if parts[0] and isinstance(parts[4], unreal.Vector):
            return parts[4].z
    except Exception as error:
        unreal.log_warning('Terrain tool gameplay: could not trace to the ground (%s); using the terrain tool height.' % error)
    return z


def finish(actor, label, tags, folder):
    actor.set_actor_label(label)
    actor.set_editor_property('tags', [TAG] + tags)
    actor.set_folder_path(FOLDER + '/' + folder)
    return actor


def point(item, cls, label, tags, folder, up=0):
    x, y = item['x_cm'], item['y_cm']
    z = ground(x, y, item['z_cm'])
    actor = spawn(cls, unreal.Vector(x, y, z + up), item.get('yaw_deg', 0))
    if actor is None:
        unreal.log_warning('Terrain tool gameplay: could not place ' + label)
        return None
    return finish(actor, label, tags, folder)


def zone(item, label, tags, folder):
    """a trigger volume as big as the zone drawn in the terrain tool, standing on the ground"""
    shape = item.get('zone') or {'shape': 'circle', 'radius_cm': 0}
    x, y = item['x_cm'], item['y_cm']
    z = ground(x, y, item['z_cm'])
    half = ZONE_HEIGHT_CM / 2.0
    if shape['shape'] == 'box':
        actor = spawn(unreal.TriggerBox, unreal.Vector(x, y, z + half), shape.get('yaw_deg', 0))
        if actor is None:
            return None
        box = actor.get_component_by_class(unreal.BoxComponent)
        box.set_box_extent(unreal.Vector(shape['size_cm'][0] / 2.0, shape['size_cm'][1] / 2.0, half), True)
    else:
        radius = max(100.0, float(shape.get('radius_cm', 0)))
        if ROUND_ZONES == 'sphere':
            actor = spawn(unreal.TriggerSphere, unreal.Vector(x, y, z), 0)
            if actor is None:
                return None
            actor.get_component_by_class(unreal.SphereComponent).set_sphere_radius(radius, True)
        else:
            actor = spawn(unreal.TriggerCapsule, unreal.Vector(x, y, z + half), 0)
            if actor is None:
                return None
            actor.get_component_by_class(unreal.CapsuleComponent).set_capsule_size(radius, max(radius, half), True)
    return finish(actor, label, tags, folder)


def clean(text):
    out = ''.join(c if c.isalnum() else '_' for c in str(text)).strip('_')
    return out or 'Point'


def main():
    data = read()
    removed = clear()
    made = {'spawns': 0, 'bases': 0, 'objectives': 0, 'vehicles': 0, 'corners': 0}
    for team in data.get('teams', []):
        n = team['team']
        for item in team.get('spawns', []):
            cls = unreal.PlayerStart if PLAYER_STARTS else unreal.TargetPoint
            actor = point(item, cls, 'TT_Team%d_Spawn_%s' % (n, clean(item['name'])), ['Team%d' % n, 'Spawn'], 'Team%d' % n, 100)
            if actor is not None:
                if PLAYER_STARTS:
                    try:
                        actor.set_editor_property('player_start_tag', 'Team%d' % n)
                    except Exception:
                        pass
                made['spawns'] += 1
        for item in team.get('main_bases', []):
            if zone(item, 'TT_Team%d_MainBase_%s' % (n, clean(item['name'])), ['Team%d' % n, 'MainBase'], 'Team%d' % n):
                made['bases'] += 1
    for item in data.get('objectives', []):
        order = int(item.get('order', 0))
        label = 'TT_Objective_%s%s' % ('%02d_' % order if order else '', clean(item['name']))
        if zone(item, label, ['Objective', 'Order_%d' % order, clean(item['name'])], 'Objectives'):
            made['objectives'] += 1
    for item in data.get('vehicles', []):
        if point(item, unreal.TargetPoint, 'TT_Vehicle_' + clean(item['name']), ['Vehicle'], 'Vehicles', 50):
            made['vehicles'] += 1
    for n, area in enumerate(data.get('play_area', []), 1):
        for k, (x, y) in enumerate(area, 1):
            item = {'x_cm': x, 'y_cm': y, 'z_cm': 0, 'yaw_deg': 0}
            if point(item, unreal.TargetPoint, 'TT_PlayArea%d_%02d' % (n, k), ['PlayArea', 'PlayArea%d_%d' % (n, k)], 'PlayArea', 200):
                made['corners'] += 1
    checks = data.get('checks', [])
    for text in checks:
        unreal.log_warning('Terrain tool gameplay check: ' + text)
    message = ('Old gameplay actors removed: {}\nSpawns: {}\nMain bases: {}\nObjectives: {}\nVehicle points: {}\nPlay area corners: {}'
               .format(removed, made['spawns'], made['bases'], made['objectives'], made['vehicles'], made['corners']))
    if checks:
        message += '\n\nThe terrain tool found {} gameplay problem{} (see the Output Log):\n- '.format(len(checks), '' if len(checks) == 1 else 's') + '\n- '.join(checks[:6])
    unreal.log('Terrain tool gameplay finished.\n' + message)
    unreal.EditorDialog.show_message('Terrain tool gameplay', message, unreal.AppMsgType.OK)
    return made


main()

# A stand-in for Unreal's Python module, just enough to run the exported scripts outside the editor.
# It records what the script places; tests read PLACED after running a script with this folder on PYTHONPATH.
import json
import os

PLACED = []
LOG = []


class Vector:
    def __init__(self, x=0.0, y=0.0, z=0.0):
        self.x, self.y, self.z = float(x), float(y), float(z)


class Rotator:
    def __init__(self, roll=0.0, pitch=0.0, yaw=0.0):
        self.roll, self.pitch, self.yaw = roll, pitch, yaw


class _Component:
    def __init__(self, kind):
        self.kind = kind
        self.size = None

    def set_box_extent(self, v, update=True):
        self.size = ['box', v.x, v.y, v.z]

    def set_sphere_radius(self, r, update=True):
        self.size = ['sphere', r]

    def set_capsule_size(self, r, half, update=True):
        assert half >= r, 'capsule half height must be at least the radius'
        self.size = ['capsule', r, half]


class Actor:
    def __init__(self, location, rotation):
        self.location, self.rotation = location, rotation
        self.label, self.tags, self.folder, self.props = '', [], '', {}
        self.comp = _Component(type(self).__name__)
        PLACED.append(self)

    def set_actor_label(self, text):
        self.label = text

    def set_editor_property(self, name, value):
        if name == 'tags':
            self.tags = list(value)
        else:
            self.props[name] = value

    def set_folder_path(self, path):
        self.folder = path

    def get_component_by_class(self, cls):
        return self.comp

    def info(self):
        return {'cls': type(self).__name__, 'label': self.label, 'tags': self.tags, 'folder': self.folder,
                'x': self.location.x, 'y': self.location.y, 'z': self.location.z, 'yaw': self.rotation.yaw,
                'size': self.comp.size, 'props': self.props}


class PlayerStart(Actor): pass
class TargetPoint(Actor): pass
class TriggerBox(Actor): pass
class TriggerSphere(Actor): pass
class TriggerCapsule(Actor): pass
class BoxComponent: pass
class SphereComponent: pass
class CapsuleComponent: pass


class EditorActorSubsystem:
    def get_all_level_actors(self):
        return list(PLACED)

    def spawn_actor_from_class(self, cls, location, rotation):
        return cls(location, rotation)

    def destroy_actor(self, actor):
        PLACED.remove(actor)


class UnrealEditorSubsystem:
    def get_editor_world(self):
        return 'world'


_subs = {EditorActorSubsystem: EditorActorSubsystem(), UnrealEditorSubsystem: UnrealEditorSubsystem()}


def get_editor_subsystem(cls):
    return _subs[cls]


class TraceTypeQuery:
    TRACE_TYPE_QUERY1 = 0


class DrawDebugTrace:
    NONE = 0


GROUND_CM = float(os.environ.get('MOCK_GROUND_CM', '-1'))


class SystemLibrary:
    @staticmethod
    def line_trace_single(*args):
        return None if GROUND_CM < 0 else ('hit', args[1].x, args[1].y)


class GameplayStatics:
    @staticmethod
    def break_hit_result(hit):
        return (True, False, 0.5, 100.0, Vector(hit[1], hit[2], GROUND_CM), Vector(hit[1], hit[2], GROUND_CM))


def log(text):
    LOG.append(text)


def log_warning(text):
    LOG.append('WARNING ' + text)


class AppMsgType:
    OK = 0


class EditorDialog:
    @staticmethod
    def show_message(title, text, kind):
        LOG.append('DIALOG ' + text)


def dump(path):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'placed': [a.info() for a in PLACED], 'log': LOG}, f, indent=1)

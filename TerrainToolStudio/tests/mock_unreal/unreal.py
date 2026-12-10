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
        self.materials = {}

    def set_material(self, i, mat):
        self.materials[i] = mat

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

    def set_actor_scale3d(self, scale):
        self.scale = scale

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
                'size': self.comp.size, 'props': self.props,
                'materials': {str(i): m.get_name() for i, m in self.comp.materials.items()}}


class PlayerStart(Actor): pass
class TargetPoint(Actor): pass
class TriggerBox(Actor): pass
class TriggerSphere(Actor): pass
class TriggerCapsule(Actor): pass
class BoxComponent: pass
class StaticMeshComponent: pass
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


# ----- asset import (enough for the Building Maker's unreal_import.py) -----
ASSETS = {}
IMPORTED = []   # every asset path the script asked the importer for
# like Unreal's importer, each imported mesh starts with one simple box it made by itself (the script must take it away
# where a collision mesh is used)
AUTO_SIMPLE = int(os.environ.get('MOCK_AUTO_SIMPLE', '1'))


class _Obj:
    def __init__(self, **kw):
        self.__dict__.update(kw)

    def set_editor_property(self, name, value):
        setattr(self, name, value)

    def get_editor_property(self, name):
        return getattr(self, name, None)


class CollisionTraceFlag:
    CTF_USE_DEFAULT = 'default'
    CTF_USE_SIMPLE_AS_COMPLEX = 'simple_as_complex'
    CTF_USE_COMPLEX_AS_SIMPLE = 'complex_as_simple'


class FBXImportType:
    FBXIT_STATIC_MESH = 'static'


class MaterialSearchLocation:
    ALL_ASSETS = 'all'


class StaticMesh(_Obj):
    def __init__(self, path, verts, slots=()):
        super().__init__(body_setup=_Obj(collision_trace_flag=CollisionTraceFlag.CTF_USE_DEFAULT), complex_collision_mesh=None,
                         static_materials=[_Obj(material_slot_name=n, material_interface=None) for n in slots])
        self.path, self.verts, self.simple = path, verts, AUTO_SIMPLE

    def set_material(self, i, mat):
        self.static_materials[i].material_interface = mat

    def get_material(self, i):
        return self.static_materials[i].material_interface

    def get_name(self):
        return self.path.rsplit('/', 1)[-1]

    def get_bounds(self):
        return _Obj(box_extent=Vector(100, 100, 100))

    def info(self):
        c = self.complex_collision_mesh
        return {'path': self.path, 'trace': self.body_setup.collision_trace_flag, 'complex': c.get_name() if c else None,
                'simple': self.simple, 'verts': self.verts,
                'materials': [s.material_interface.get_name() if s.material_interface else None for s in self.static_materials]}


class AssetImportTask(_Obj):
    def __init__(self):
        super().__init__(imported_object_paths=[])


class FbxImportUI(_Obj):
    def __init__(self):
        super().__init__(static_mesh_import_data=_Obj(), texture_import_data=_Obj())


class _AssetTools:
    def import_asset_tasks(self, tasks):
        for t in tasks:
            name = getattr(t, 'destination_name', None) or os.path.splitext(os.path.basename(t.filename))[0]
            path = t.destination_path + '/' + name
            IMPORTED.append(path)
            text = open(t.filename, encoding='utf-8', errors='replace').read()
            if t.filename.lower().endswith('.fbx'):
                import re
                v = re.search(r'Vertices: \*(\d+)', text)
                slots = list(dict.fromkeys(re.findall(r'"Material::([^"]+)"', text)))
                ASSETS[path] = StaticMesh(path, int(v.group(1)) // 3 if v else 0, slots)
                ASSETS[path].ucx = text.count('Model::UCX_')
            else:
                ASSETS[path] = _Obj(path=path)
            t.imported_object_paths = [path]


    def create_asset(self, name, folder, cls, factory=None):
        path = folder + '/' + name
        ASSETS[path] = cls(path)
        return ASSETS[path]


class AssetToolsHelpers:
    @staticmethod
    def get_asset_tools():
        return _AssetTools()


class EditorAssetLibrary:
    @staticmethod
    def load_asset(path):
        return ASSETS.get(path)

    @staticmethod
    def save_loaded_asset(asset):
        return True

    @staticmethod
    def save_asset(path):
        return path in ASSETS

    @staticmethod
    def does_asset_exist(path):
        return path in ASSETS


class StaticMeshEditorSubsystem:
    def remove_collisions(self, m):
        m.simple = 0
        return True

    def get_simple_collision_count(self, m):
        return m.simple + getattr(m, 'ucx', 0) if m.simple >= 0 else 0

    def get_convex_collision_count(self, m):
        return getattr(m, 'ucx', 0)

    def get_number_verts(self, m, lod):
        return m.verts


class _Placed(Actor):
    def __init__(self, location, rotation, obj=None):
        super().__init__(location, rotation)
        self.label = obj.get_name() if obj is not None and hasattr(obj, 'get_name') else ''


class EditorLevelLibrary:
    @staticmethod
    def spawn_actor_from_object(obj, location, rotation=None):
        return _Placed(location, rotation or Rotator(), obj)

    @staticmethod
    def spawn_actor_from_class(cls, location, rotation=None):
        return cls(location, rotation or Rotator())

    @staticmethod
    def get_all_level_actors():
        return list(PLACED)

    @staticmethod
    def destroy_actor(actor):
        if actor in PLACED:
            PLACED.remove(actor)
        return True

    @staticmethod
    def get_editor_world():
        return _Obj(path='/Temp/Untitled')


_subs = {EditorActorSubsystem: EditorActorSubsystem(), UnrealEditorSubsystem: UnrealEditorSubsystem(),
         StaticMeshEditorSubsystem: StaticMeshEditorSubsystem()}


def get_editor_subsystem(cls):
    return _subs[cls]


class TraceTypeQuery:
    TRACE_TYPE_QUERY1 = 0


class DrawDebugTrace:
    NONE = 0


GROUND_CM = float(os.environ.get('MOCK_GROUND_CM', '-1'))


class SystemLibrary:
    @staticmethod
    def execute_console_command(world, command):
        LOG.append('CONSOLE ' + command)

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


# foliage: what each foliage type holds after a script ran
FOLIAGE = {}


class FoliageType_InstancedStaticMesh(_Obj):
    def __init__(self, path):
        super().__init__(path=path, mesh=None, override_materials=[])

    def get_name(self):
        return self.path.rsplit('/', 1)[-1]


class InstancedFoliageActor:
    @staticmethod
    def remove_all_instances(world, kind):
        FOLIAGE.pop(kind.path, None)

    @staticmethod
    def add_instances(world, kind, transforms):
        FOLIAGE[kind.path] = {'mesh': kind.mesh.get_name() if kind.mesh else None, 'count': len(transforms),
                              'override': [m.get_name() if m else None for m in (kind.override_materials or [])]}


def dump(path):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump({'placed': [a.info() for a in PLACED], 'log': LOG, 'foliage': FOLIAGE,
                   'imported': IMPORTED, 'meshes': [m.info() for m in ASSETS.values() if isinstance(m, StaticMesh)]}, f, indent=1)


# materials and textures, enough for the colour and atlas set-up of the level scripts
class _Mat(_Obj):
    def __init__(self, path):
        super().__init__(path=path)

    def get_name(self):
        return self.path.rsplit('/', 1)[-1]


class Material(_Mat): pass
class MaterialInstanceConstant(_Mat): pass
class MaterialFactoryNew(_Obj): pass
class MaterialInstanceConstantFactoryNew(_Obj): pass
class MaterialExpressionVectorParameter(_Obj): pass
class MaterialExpressionScalarParameter(_Obj): pass
class MaterialExpressionTextureSample(_Obj): pass
class MaterialExpressionConstant(_Obj): pass


class MaterialProperty:
    MP_BASE_COLOR = 'base_color'
    MP_ROUGHNESS = 'roughness'


class LinearColor:
    def __init__(self, r=0, g=0, b=0, a=1):
        self.r, self.g, self.b, self.a = r, g, b, a


class TextureFilter:
    TF_NEAREST = 'nearest'


class TextureMipGenSettings:
    TMGS_NO_MIPMAPS = 'none'


class MaterialEditingLibrary:
    @staticmethod
    def create_material_expression(mat, cls, x=0, y=0):
        e = cls()
        mat.__dict__.setdefault('expressions', []).append(e)
        return e

    @staticmethod
    def connect_material_property(expr, output, prop):
        expr.connected = prop
        return True

    @staticmethod
    def recompile_material(mat):
        return True

    @staticmethod
    def set_material_instance_parent(inst, parent):
        inst.parent = parent

    @staticmethod
    def set_material_instance_vector_parameter_value(inst, name, value):
        inst.__dict__.setdefault('vectors', {})[name] = value
        return True



# progress dialog and a few more the level builder touches
class ScopedSlowTask:
    def __init__(self, total, text=''):
        self.total = total

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def make_dialog(self, can_cancel=False): pass
    def should_cancel(self): return False
    def enter_progress_frame(self, n=1, text=''): pass


class Transform:
    def __init__(self, location=None, rotation=None, scale=None):
        self.location, self.rotation, self.scale = location, rotation, scale


class Paths:
    @staticmethod
    def project_saved_dir():
        return os.environ.get('MOCK_SAVED') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '_saved')


# assets a project already holds (a JSON list of paths in MOCK_EXISTING), as if an earlier map had imported them
for _p in json.loads(os.environ.get('MOCK_EXISTING', '[]')):
    ASSETS[_p] = StaticMesh(_p, 12, ['M_TT_Atlas'])

# Native plugin: what to check if the first build fails

This plugin has never been compiled. It was written against the UE 4.25 to 5.x APIs from memory, with version macros
where the APIs differ. If Visual Studio or BUILD_NATIVE.bat shows errors, they are most likely in these places
(file: TerrainToolNative.cpp), and each has an easy alternative:

| Call | Risk | If it fails |
|---|---|---|
| `Info->AddInstance(IFA, FoliageType, Instance)` in AddFoliageInstances | the overloads of FFoliageInfo::AddInstance changed between 4.24 and 5.x (some take a base component and a RebuildFoliageTree flag) | open Engine/Source/Runtime/Foliage/Public/InstancedFoliage.h, find `AddInstance`, and pass the extra arguments (nullptr for the base component, true to rebuild) |
| `Info->RemoveInstances(IFA, All, true)` in ClearFoliage | 5.x may not take the actor | drop the first argument |
| `Info->Refresh(IFA, true, true)` | signature differs by version | match the header |
| `IFA->FindOrAddMesh(FoliageType)` | name or return type | use `AddFoliageInfo` or `FindOrAddMesh` as the header shows |
| `Info->Instances` | private in some versions | use `GetInstanceCount()` / the accessor the header offers |
| `FLandscapeEditDataInterface::SetAlphaData(...)` | argument list differs slightly | match LandscapeEdit.h |
| `Landscape->EditorLayerSettings` / `FLandscapeEditorLayerSettings(LayerInfo)` | moved or wrapped in later 5.x | match LandscapeProxy.h |
| `ALandscapeProxy::GetLayersFromMaterial` | static in 4.25; may be a member in some versions | match LandscapeProxy.h |
| `CreatePackage` | one-argument form from UE5 (already handled with a version macro) | |
| `FSlateImageBrush(..., FVector2D)` | UE5 prefers FVector2f (warning only) | |

Fixes already made during review: the forward declaration of ULandscapeLayerInfoObject in the header (UnrealHeaderTool needs it),
the UE5 `CreatePackage` form, and a version-proof assignment of the foliage scale.

Send the red error lines back and each one is a quick change.

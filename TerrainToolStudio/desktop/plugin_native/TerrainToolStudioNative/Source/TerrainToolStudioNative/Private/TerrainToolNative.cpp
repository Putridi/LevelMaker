#include "TerrainToolNative.h"
#include "Engine/World.h"
#include "Editor.h"
#include "InstancedFoliageActor.h"
#include "FoliageType.h"
#include "InstancedFoliage.h"
#include "TerrainToolPanel.h"
#include "Landscape.h"
#include "LandscapeProxy.h"
#include "LandscapeInfo.h"
#include "LandscapeLayerInfoObject.h"
#include "LandscapeEdit.h"
#include "Runtime/Launch/Resources/Version.h"
#if __has_include("AssetRegistry/AssetRegistryModule.h")
#include "AssetRegistry/AssetRegistryModule.h"
#else
#include "AssetRegistryModule.h"
#endif
#include "UObject/Package.h"

static AInstancedFoliageActor* GetFoliageActor(UObject* WorldContext)
{
	UWorld* World = GEditor ? GEditor->GetEditorWorldContext().World() : nullptr;
	if (!World && WorldContext)
	{
		World = WorldContext->GetWorld();
	}
	return World ? AInstancedFoliageActor::GetInstancedFoliageActorForCurrentLevel(World, true) : nullptr;
}

void UTerrainToolNative::ClearFoliage(UObject* WorldContext, UFoliageType* FoliageType)
{
	AInstancedFoliageActor* IFA = GetFoliageActor(WorldContext);
	if (!IFA || !FoliageType)
	{
		return;
	}
	FFoliageInfo* Info = IFA->FindInfo(FoliageType);
	if (Info)
	{
		TArray<int32> All;
		for (int32 i = 0; i < Info->Instances.Num(); i++)
		{
			All.Add(i);
		}
		Info->RemoveInstances(IFA, All, true);
	}
}

int32 UTerrainToolNative::AddFoliageInstances(UObject* WorldContext, UFoliageType* FoliageType, const TArray<FTransform>& Transforms)
{
	AInstancedFoliageActor* IFA = GetFoliageActor(WorldContext);
	if (!IFA || !FoliageType)
	{
		return 0;
	}
	FFoliageInfo* Info = IFA->FindOrAddMesh(FoliageType);
	if (!Info)
	{
		return 0;
	}
	int32 Added = 0;
	for (const FTransform& T : Transforms)
	{
		FFoliageInstance Instance;
		Instance.Location = T.GetLocation();
		Instance.Rotation = T.Rotator();
		Instance.DrawScale3D = T.GetScale3D();
		Info->AddInstance(IFA, FoliageType, Instance);
		Added++;
	}
	Info->Refresh(IFA, true, true);
	return Added;
}

TArray<FName> UTerrainToolNative::GetMaterialLayerNames(ALandscapeProxy* Landscape)
{
	TArray<FName> Names;
	if (Landscape)
	{
		Names = ALandscapeProxy::GetLayersFromMaterial(Landscape->GetLandscapeMaterial());
	}
	return Names;
}

bool UTerrainToolNative::EnsureLayerInfo(ALandscapeProxy* Landscape, FName LayerName, ULandscapeLayerInfoObject* Existing, const FString& LayerInfoFolder)
{
	if (!Landscape)
	{
		return false;
	}
	ULandscapeInfo* Info = Landscape->GetLandscapeInfo();
	if (!Info)
	{
		return false;
	}
	ULandscapeLayerInfoObject* LayerInfo = Existing ? Existing : Info->GetLayerInfoByName(LayerName, Landscape);
	if (!LayerInfo)
	{
		const FString Asset = FString::Printf(TEXT("LI_%s"), *LayerName.ToString());
		UPackage* Package = CreatePackage(nullptr, *(LayerInfoFolder + TEXT("/") + Asset));
		LayerInfo = NewObject<ULandscapeLayerInfoObject>(Package, FName(*Asset), RF_Public | RF_Standalone | RF_Transactional);
		// set by property name: the field was moved and wrapped in some UE5 versions
		if (FNameProperty* NameProp = CastField<FNameProperty>(LayerInfo->GetClass()->FindPropertyByName(TEXT("LayerName"))))
		{
			NameProp->SetPropertyValue_InContainer(LayerInfo, LayerName);
		}
		FAssetRegistryModule::AssetCreated(LayerInfo);
		Package->MarkPackageDirty();
	}
	const int32 Index = Info->GetLayerInfoIndex(LayerName, Landscape);
	if (Index != INDEX_NONE)
	{
		Info->Layers[Index].LayerInfoObj = LayerInfo;
	}
	bool bHave = false;
	for (FLandscapeEditorLayerSettings& Settings : Landscape->EditorLayerSettings)
	{
		if (Settings.LayerInfoObj == LayerInfo)
		{
			bHave = true;
		}
	}
	if (!bHave)
	{
		Landscape->EditorLayerSettings.Add(FLandscapeEditorLayerSettings(LayerInfo));
	}
	return true;
}

bool UTerrainToolNative::PaintLandscapeLayer(ALandscapeProxy* Landscape, FName LayerName, int32 OffsetX, int32 OffsetY, int32 Width, int32 Height, const TArray<uint8>& Weights)
{
	if (!Landscape || Width <= 0 || Height <= 0 || Weights.Num() < Width * Height)
	{
		return false;
	}
	ULandscapeInfo* Info = Landscape->GetLandscapeInfo();
	if (!Info)
	{
		return false;
	}
	ULandscapeLayerInfoObject* LayerInfo = Info->GetLayerInfoByName(LayerName, Landscape);
	if (!LayerInfo)
	{
		return false;
	}
	FLandscapeEditDataInterface Edit(Info);
	// the caller supplies weights that already add up, so nothing is re-balanced here
	Edit.SetAlphaData(LayerInfo, OffsetX, OffsetY, OffsetX + Width - 1, OffsetY + Height - 1, Weights.GetData(), Width, ELandscapeLayerPaintingRestriction::None, false, false);
	Edit.Flush();
	return true;
}

void UTerrainToolNative::OpenWindow()
{
	TerrainToolOpenWindow();
}

#include "TerrainToolNative.h"
#include "Engine/World.h"
#include "IImageWrapper.h"
#include "IImageWrapperModule.h"
#include "Misc/FileHelper.h"
#include "Modules/ModuleManager.h"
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
#include "UObject/UnrealType.h"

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
#if ENGINE_MAJOR_VERSION >= 5
		Info->RemoveInstances(All, true);
#else
		Info->RemoveInstances(IFA, All, true);
#endif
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
		Instance.DrawScale3D = decltype(Instance.DrawScale3D)(T.GetScale3D());   // FVector or FVector3f, depending on the engine version
#if ENGINE_MAJOR_VERSION >= 5
		Info->AddInstance(FoliageType, Instance, nullptr);
#else
		Info->AddInstance(IFA, FoliageType, Instance);
#endif
		Added++;
	}
#if ENGINE_MAJOR_VERSION >= 5
	Info->Refresh(true, true);
#else
	Info->Refresh(IFA, true, true);
#endif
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
		#if ENGINE_MAJOR_VERSION >= 5
		UPackage* Package = CreatePackage(*(LayerInfoFolder + TEXT("/") + Asset));
#else
		UPackage* Package = CreatePackage(nullptr, *(LayerInfoFolder + TEXT("/") + Asset));
#endif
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
#if ENGINE_MAJOR_VERSION < 5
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
#endif   // UE5 keeps the layer settings on the landscape's target layers; the LayerInfoObj set above is enough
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

bool UTerrainToolNative::PaintFromAlbedo(ALandscapeProxy* Landscape, const FString& AlbedoPath, const TArray<FColor>& Colours, const TArray<FName>& Targets, const TArray<FName>& AllLayers, float Softness)
{
	if (!Landscape || Colours.Num() == 0 || Colours.Num() != Targets.Num() || AllLayers.Num() == 0)
	{
		return false;
	}
	ULandscapeInfo* Info = Landscape->GetLandscapeInfo();
	if (!Info)
	{
		return false;
	}
	TArray<uint8> File;
	if (!FFileHelper::LoadFileToArray(File, *AlbedoPath))
	{
		return false;
	}
	IImageWrapperModule& Module = FModuleManager::LoadModuleChecked<IImageWrapperModule>(TEXT("ImageWrapper"));
	TSharedPtr<IImageWrapper> Wrapper = Module.CreateImageWrapper(EImageFormat::PNG);
	if (!Wrapper.IsValid() || !Wrapper->SetCompressed(File.GetData(), File.Num()))
	{
		return false;
	}
#if ENGINE_MAJOR_VERSION >= 5
	TArray64<uint8> Raw;
#else
	TArray<uint8> Raw;
#endif
	if (!Wrapper->GetRaw(ERGBFormat::BGRA, 8, Raw))
	{
		return false;
	}
	const int32 SW = Wrapper->GetWidth();
	const int32 SH = Wrapper->GetHeight();
	int32 MinX, MinY, MaxX, MaxY;
	if (!Info->GetLandscapeExtent(MinX, MinY, MaxX, MaxY) || SW < 2 || SH < 2)
	{
		return false;
	}
	const int32 W = MaxX - MinX + 1;
	const int32 H = MaxY - MinY + 1;
	TMap<FName, int32> Index;
	for (int32 i = 0; i < AllLayers.Num(); i++)
	{
		Index.Add(AllLayers[i], i);
	}
	TArray<int32> TargetIndex;
	for (const FName& T : Targets)
	{
		const int32* Found = Index.Find(T);
		TargetIndex.Add(Found ? *Found : INDEX_NONE);
	}
	TArray<TArray<uint8>> Maps;
	Maps.SetNum(AllLayers.Num());
	for (TArray<uint8>& M : Maps)
	{
		M.SetNumZeroed(W * H);
	}
	const float Sigma2 = 2.0f * FMath::Max(1.0f, Softness) * FMath::Max(1.0f, Softness);
	TArray<float> Weight;
	Weight.SetNum(AllLayers.Num());
	TArray<float> Frac;
	Frac.SetNum(AllLayers.Num());
	for (int32 y = 0; y < H; y++)
	{
		const int32 sy = FMath::Clamp(FMath::RoundToInt(y * (SH - 1) / (float)FMath::Max(1, H - 1)), 0, SH - 1);
		for (int32 x = 0; x < W; x++)
		{
			const int32 sx = FMath::Clamp(FMath::RoundToInt(x * (SW - 1) / (float)FMath::Max(1, W - 1)), 0, SW - 1);
			const int64 P = ((int64)sy * SW + sx) * 4;
			const float B = Raw[P], G = Raw[P + 1], R = Raw[P + 2];
			float Best = TNumericLimits<float>::Max();
			TArray<float, TInlineAllocator<16>> D2;
			for (int32 c = 0; c < Colours.Num(); c++)
			{
				const float dr = R - Colours[c].R, dg = G - Colours[c].G, db = B - Colours[c].B;
				const float d = dr * dr + dg * dg + db * db;
				D2.Add(d);
				Best = FMath::Min(Best, d);
			}
			for (float& V : Weight)
			{
				V = 0.0f;
			}
			float Total = 0.0f;
			for (int32 c = 0; c < Colours.Num(); c++)
			{
				if (TargetIndex[c] == INDEX_NONE)
				{
					continue;
				}
				const float w = FMath::Exp(-(D2[c] - Best) / Sigma2);
				Weight[TargetIndex[c]] += w;
				Total += w;
			}
			if (Total <= 0.0f)
			{
				continue;
			}
			int32 Sum = 0;
			for (int32 l = 0; l < Weight.Num(); l++)
			{
				const float v = Weight[l] * 255.0f / Total;
				const int32 n = FMath::FloorToInt(v);
				Maps[l][y * W + x] = (uint8)n;
				Frac[l] = v - n;
				Sum += n;
			}
			while (Sum < 255)
			{
				int32 BestL = 0;
				for (int32 l = 1; l < Weight.Num(); l++)
				{
					if (Frac[l] > Frac[BestL])
					{
						BestL = l;
					}
				}
				Maps[BestL][y * W + x]++;
				Frac[BestL] = -1.0f;
				Sum++;
			}
		}
	}
	FLandscapeEditDataInterface Edit(Info);
	for (int32 l = 0; l < AllLayers.Num(); l++)
	{
		ULandscapeLayerInfoObject* LayerInfo = Info->GetLayerInfoByName(AllLayers[l], Landscape);
		if (LayerInfo)
		{
			Edit.SetAlphaData(LayerInfo, MinX, MinY, MaxX, MaxY, Maps[l].GetData(), W, ELandscapeLayerPaintingRestriction::None, false, false);
		}
	}
	Edit.Flush();
	return true;
}

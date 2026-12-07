#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "TerrainToolNative.generated.h"

class UFoliageType;
class ALandscapeProxy;
class ULandscapeLayerInfoObject;

/** Callable from the editor's Python as unreal.TerrainToolNative.<function> */
UCLASS()
class TERRAINTOOLSTUDIONATIVE_API UTerrainToolNative : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** Remove every instance of this foliage type from the current level's Foliage tool. */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static void ClearFoliage(UObject* WorldContext, UFoliageType* FoliageType);

	/** Add instances of the foliage type to the Foliage tool. Returns how many were added. */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static int32 AddFoliageInstances(UObject* WorldContext, UFoliageType* FoliageType, const TArray<FTransform>& Transforms);

	/** Opens the Terrain Tool window (the same as the toolbar button). */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static void OpenWindow();

	/** The layer names the landscape's current material uses, in order. */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static TArray<FName> GetMaterialLayerNames(ALandscapeProxy* Landscape);

	/** Find the landscape's layer info for this layer, or make one in LayerInfoFolder (for example /Game/MyMod/Maps/Environment/Layers). */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static bool EnsureLayerInfo(ALandscapeProxy* Landscape, FName LayerName, ULandscapeLayerInfoObject* Existing, const FString& LayerInfoFolder);

	/** Paint one landscape layer. Weights is Width*Height bytes (0..255), row by row from the landscape's top-left vertex.
	    OffsetX/OffsetY are the first vertex written. The layer must have a layer info (EnsureLayerInfo). */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static bool PaintLandscapeLayer(ALandscapeProxy* Landscape, FName LayerName, int32 OffsetX, int32 OffsetY, int32 Width, int32 Height, const TArray<uint8>& Weights);

	/** Reads a Terrain Studio albedo.png and paints the layers by colour: every pixel is matched to the nearest of Colours (softly, Softness is a colour distance, about 18),
	    and the weight goes to the matching Targets layer. AllLayers are every layer to write (layers nothing points at are cleared). Layer infos must already exist. */
	UFUNCTION(BlueprintCallable, Category = "TerrainTool")
	static bool PaintFromAlbedo(ALandscapeProxy* Landscape, const FString& AlbedoPath, const TArray<FColor>& Colours, const TArray<FName>& Targets, const TArray<FName>& AllLayers, float Softness);
};

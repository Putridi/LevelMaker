#include "TerrainToolPanel.h"
#include "TerrainToolStyle.h"
#include "Widgets/Images/SImage.h"
#include "Widgets/SNullWidget.h"
#include "CoreMinimal.h"
#include "Editor.h"
#include "Selection.h"
#include "EngineUtils.h"
#include "Landscape.h"
#include "LandscapeProxy.h"
#include "Materials/MaterialInterface.h"
#include "Widgets/SWindow.h"
#include "Widgets/SCompoundWidget.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Input/SCheckBox.h"
#include "Widgets/Colors/SColorBlock.h"
#include "Widgets/Input/SComboBox.h"
#include "Widgets/Input/SEditableTextBox.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/Layout/SWidgetSwitcher.h"
#include "Engine/StaticMesh.h"
#include "Framework/Application/SlateApplication.h"
#include "PropertyCustomizationHelpers.h"
#include "DesktopPlatformModule.h"
#include "IDesktopPlatform.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
#include "IPythonScriptPlugin.h"
#include "ContentBrowserModule.h"
#include "IContentBrowserSingleton.h"
#include "AssetToolsModule.h"
#include "IAssetTools.h"
#include "AssetImportTask.h"
#include "ObjectTools.h"
#if ENGINE_MAJOR_VERSION >= 5
#include "AssetCompilingManager.h"
#endif
#if __has_include("AssetRegistry/AssetRegistryModule.h")
#include "AssetRegistry/AssetRegistryModule.h"
#else
#include "AssetRegistryModule.h"
#endif
#include "Materials/MaterialInterface.h"
#include "Misc/PackageName.h"
#include "Misc/OutputDeviceRedirector.h"
#include "MaterialEditingLibrary.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceConstant.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/MaterialExpressionConstant.h"
#include "Factories/MaterialFactoryNew.h"
#include "Factories/MaterialInstanceConstantFactoryNew.h"
#include "HAL/FileManager.h"
#include "Misc/ConfigCacheIni.h"
#include "Runtime/Launch/Resources/Version.h"

#define LOCTEXT_NAMESPACE "TerrainToolPanel"

typedef TSharedPtr<FString> FStrPtr;

namespace
{
	// Runs a Python statement and says what went wrong (for example the Python plugin is not installed) instead of failing silently.
	static bool RunTerrainPython(const FString& Command, FString& Error)
	{
		IPythonScriptPlugin* Python = IPythonScriptPlugin::Get();
		if (!Python)
		{
			Error = TEXT("The Python Editor Script plugin is not running (turn it on under Edit > Plugins and restart).");
			return false;
		}
		FPythonCommandEx Ex;
		Ex.Command = Command;
		Ex.ExecutionMode = EPythonCommandExecutionMode::ExecuteStatement;
		if (Python->ExecPythonCommandEx(Ex))
		{
			return true;
		}
		Error = Ex.CommandResult;
		if (Error.Contains(TEXT("terraintool")) && Error.Contains(TEXT("No module")))
		{
			Error = TEXT("The Terrain Tool Studio Python plugin is not installed. Copy desktop/plugin/TerrainToolStudio into YourProject/Plugins/ and restart Unreal. This window needs both plugins.");
		}
		return false;
	}

	// which words in a Terrain Tool layer name point at which words in an engine layer name (first match wins); the same table the Python plugin uses
	struct FWords { const TCHAR* Mine[8]; const TCHAR* Theirs[5]; };
	static const FWords GWords[] = {
		{ { TEXT("asphalt"), TEXT("road"), TEXT("path"), TEXT("gravel"), TEXT("track"), TEXT("tarmac"), nullptr }, { TEXT("road"), TEXT("asphalt"), TEXT("path"), TEXT("gravel"), nullptr } },
		{ { TEXT("wheat"), TEXT("stubble"), TEXT("crop"), TEXT("maize"), TEXT("plough"), TEXT("field"), TEXT("vine"), nullptr }, { TEXT("wheat"), TEXT("field"), TEXT("crop"), TEXT("farm"), TEXT("plough") } },
		{ { TEXT("hedge"), nullptr }, { TEXT("hedge"), TEXT("bush"), nullptr } },
		{ { TEXT("building"), TEXT("concrete"), TEXT("pavement"), TEXT("floor"), nullptr }, { TEXT("building"), TEXT("concrete"), TEXT("pavement"), nullptr } },
		{ { TEXT("mud"), TEXT("dirt"), TEXT("earth"), TEXT("sand"), TEXT("soil"), nullptr }, { TEXT("mud"), TEXT("dirt"), TEXT("earth"), TEXT("soil"), TEXT("sand") } },
		{ { TEXT("water"), TEXT("wet"), nullptr }, { TEXT("wet"), TEXT("water"), nullptr } },
		{ { TEXT("grass"), TEXT("pasture"), TEXT("orchard"), TEXT("forest"), TEXT("meadow"), TEXT("lawn"), nullptr }, { TEXT("grass"), TEXT("meadow"), TEXT("lawn"), TEXT("forest"), nullptr } },
		{ { TEXT("rock"), TEXT("cliff"), TEXT("stone"), nullptr }, { TEXT("rock"), TEXT("cliff"), TEXT("stone"), nullptr } },
		{ { TEXT("snow"), nullptr }, { TEXT("snow"), nullptr } },
	};

	static bool HasWord(const FString& Text, const TCHAR* const* Words, int32 Max)
	{
		for (int32 i = 0; i < Max && Words[i]; i++)
		{
			if (Text.Contains(Words[i]))
			{
				return true;
			}
		}
		return false;
	}

	static FString GuessLayer(const FString& ToolName, const TArray<FStrPtr>& EngineLayers)
	{
		const FString Low = ToolName.ToLower();
		if (Low.Contains(TEXT("remover")))
		{
			for (const FStrPtr& E : EngineLayers)
			{
				if (E->ToLower().Contains(TEXT("remover")))
				{
					return *E;
				}
			}
			return FString();
		}
		if (Low == TEXT("buildings") || Low == TEXT("roads"))
		{
			for (const FStrPtr& E : EngineLayers)
			{
				if (E->ToLower() == Low)
				{
					return *E;
				}
			}
		}
		for (const FWords& W : GWords)
		{
			if (!HasWord(Low, W.Mine, 8))
			{
				continue;
			}
			for (const FStrPtr& E : EngineLayers)
			{
				const FString El = E->ToLower();
				if (HasWord(El, W.Theirs, 5) && !El.Contains(TEXT("remover")) && !El.Contains(TEXT("blend")))
				{
					return *E;
				}
			}
		}
		// anything unmatched goes to the base layer
		for (const FStrPtr& E : EngineLayers)
		{
			if (E->ToLower().Contains(TEXT("blend")))
			{
				return *E;
			}
		}
		return EngineLayers.Num() ? *EngineLayers[0] : FString();
	}
}

struct FPairRow
{
	FString ToolLayer;
	FStrPtr Pick;
};

class STerrainToolPanel : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(STerrainToolPanel) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs)
	{
		SkipText = MakeShareable(new FString(TEXT("(do not paint)")));
		RefreshLandscapes();
		ChildSlot
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(14)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(1, LOCTEXT("S1", "The albedo.png exported from Terrain Studio (Landscape pack)"), LOCTEXT("S1T", "Export > Save landscape pack in Terrain Studio and unzip it. Pick albedo.png; the layers folder and layers.json must stay next to it. This also tells the plugin which export to read."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 10)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().FillWidth(1.0f)[SAssignNew(AlbedoBox, SEditableTextBox).OnTextCommitted(this, &STerrainToolPanel::OnAlbedoCommitted)]
					+ SHorizontalBox::Slot().AutoWidth().Padding(6, 0, 0, 0)[FTerrainToolStyle::MakeButton("Folder", LOCTEXT("Browse", "Browse..."), FText::GetEmpty(), false, FOnClicked::CreateSP(this, &STerrainToolPanel::OnBrowse))]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(2, LOCTEXT("S2", "The landscape to paint"), LOCTEXT("S2T", "The landscape in the open level. It defaults to the one you have selected. Import the landscape first (heightmap from the same export)."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 10)
				[
					SNew(SComboBox<FStrPtr>)
					.OptionsSource(&LandscapeNames)
					.OnGenerateWidget_Lambda([](FStrPtr Item) { return SNew(STextBlock).Text(FText::FromString(*Item)); })
					.OnSelectionChanged_Lambda([this](FStrPtr Item, ESelectInfo::Type) { SelectedLandscape = Item; })
					.InitiallySelectedItem(SelectedLandscape)
					[
						SNew(STextBlock).Text_Lambda([this]() { return FText::FromString(SelectedLandscape.IsValid() ? *SelectedLandscape : FString(TEXT("No landscape in the open level"))); })
					]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(3, LOCTEXT("S3", "The landscape material (or material instance)"), LOCTEXT("S3T", "The landscape material whose layers you want painted, from your own game or an SDK (for example MI_Landscape_Carentan). It must contain Layer Blend or Layer Sample nodes. Each map can use a different material."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 10)
				[
					SNew(SObjectPropertyEntryBox)
					.AllowedClass(UMaterialInterface::StaticClass())
					.ObjectPath_Lambda([this]() { return MaterialPath; })
					.OnObjectChanged_Lambda([this](const FAssetData& Asset) { 
#if ENGINE_MAJOR_VERSION >= 5 && ENGINE_MINOR_VERSION >= 1
			MaterialPath = Asset.GetObjectPathString();
#else
			MaterialPath = Asset.ObjectPath.ToString();
#endif
			 RebuildRows(); })
					.DisplayThumbnail(true)
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(4, LOCTEXT("S4", "Which material layer each Terrain Tool layer paints"), LOCTEXT("S4T", "Left: the layer in Terrain Studio with its colour from the albedo. Right: the material layer it paints. Pairings are guessed by name; change any of them, or choose (do not paint)."))]
				+ SVerticalBox::Slot().FillHeight(1.0f).Padding(0, 0, 0, 10)
				[
					SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Card")).Padding(6)[SAssignNew(RowBox, SScrollBox)]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					SNew(SCheckBox).IsChecked_Lambda([this]() { return bUseAlbedo ? ECheckBoxState::Checked : ECheckBoxState::Unchecked; })
					.OnCheckStateChanged_Lambda([this](ECheckBoxState State) { bUseAlbedo = State == ECheckBoxState::Checked; })
					[
						SNew(STextBlock).Text(LOCTEXT("UseAlbedo", "Paint from the albedo's colours (use this if you edited the albedo by hand); otherwise the exact layer maps are used"))
					]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					FTerrainToolStyle::MakeStatus(TAttribute<FText>::Create(TAttribute<FText>::FGetter::CreateLambda([this]() { return FText::FromString(Status); })))
				]
				+ SVerticalBox::Slot().AutoHeight().HAlign(HAlign_Right)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 6, 0)[FTerrainToolStyle::MakeButton("Eye", LOCTEXT("Show", "Preview albedo (blockout look)"), LOCTEXT("ShowT", "Puts the albedo on the landscape as a plain colour material so you can see the layout, layers and style while blocking out. Does not use your real landscape material."), false, FOnClicked::CreateSP(this, &STerrainToolPanel::OnShowAlbedo))]
					+ SHorizontalBox::Slot().AutoWidth()[FTerrainToolStyle::MakeButton("Paint", LOCTEXT("Paint", "Paint material layers"), LOCTEXT("PaintT", "Sets the chosen material on the landscape and paints its layers using the pairings above. Save the level afterwards."), true, FOnClicked::CreateSP(this, &STerrainToolPanel::OnPaintClicked))]
				]
			]
		];
		RebuildRows();
	}

private:
	FString AlbedoPath, Folder, MaterialPath, Status;
	TArray<FStrPtr> LandscapeNames, LandscapePaths, EngineLayers;
	FStrPtr SelectedLandscape, SkipText;
	TArray<TSharedPtr<FPairRow>> Rows;
	TSharedPtr<SEditableTextBox> AlbedoBox;
	TSharedPtr<SScrollBox> RowBox;

	void RefreshLandscapes()
	{
		LandscapeNames.Reset();
		LandscapePaths.Reset();
		UWorld* World = GEditor ? GEditor->GetEditorWorldContext().World() : nullptr;
		if (!World)
		{
			return;
		}
		for (TActorIterator<ALandscapeProxy> It(World); It; ++It)
		{
			LandscapeNames.Add(MakeShareable(new FString(It->GetActorLabel())));
			LandscapePaths.Add(MakeShareable(new FString(It->GetPathName())));
		}
		SelectedLandscape = LandscapeNames.Num() ? LandscapeNames[0] : nullptr;
		if (GEditor)
		{
			for (FSelectionIterator Sel(*GEditor->GetSelectedActors()); Sel; ++Sel)
			{
				if (ALandscapeProxy* L = Cast<ALandscapeProxy>(*Sel))
				{
					for (int32 i = 0; i < LandscapePaths.Num(); i++)
					{
						if (*LandscapePaths[i] == L->GetPathName())
						{
							SelectedLandscape = LandscapeNames[i];
						}
					}
				}
			}
		}
	}

	FReply OnBrowse()
	{
		IDesktopPlatform* Platform = FDesktopPlatformModule::Get();
		if (Platform)
		{
			TArray<FString> Files;
			const void* Parent = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);
			if (Platform->OpenFileDialog(Parent, TEXT("Choose albedo.png from the Terrain Studio export"), AlbedoPath.IsEmpty() ? FString() : FPaths::GetPath(AlbedoPath), TEXT(""), TEXT("Albedo picture|*.png"), 0, Files) && Files.Num())
			{
				SetAlbedo(Files[0]);
			}
		}
		return FReply::Handled();
	}

	void OnAlbedoCommitted(const FText& Text, ETextCommit::Type)
	{
		SetAlbedo(Text.ToString());
	}

	void SetAlbedo(const FString& Path)
	{
		AlbedoPath = Path;
		FPaths::NormalizeFilename(AlbedoPath);
		Folder = FPaths::GetPath(AlbedoPath);
		if (AlbedoBox.IsValid())
		{
			AlbedoBox->SetText(FText::FromString(AlbedoPath));
		}
		RebuildRows();
	}

	TMap<FString, FColor> ToolColours;
	bool bUseAlbedo = false;

	TArray<FString> ReadToolLayers()
	{
		TArray<FString> Out;
		ToolColours.Reset();
		FString Text;
		if (Folder.IsEmpty() || !FFileHelper::LoadFileToString(Text, *(Folder / TEXT("layers/layers.json"))))
		{
			return Out;
		}
		TSharedPtr<FJsonObject> Root;
		TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text);
		if (FJsonSerializer::Deserialize(Reader, Root) && Root.IsValid())
		{
			const TArray<TSharedPtr<FJsonValue>>* List = nullptr;
			const TArray<TSharedPtr<FJsonValue>>* Cols = nullptr;
			const bool bHaveCols = Root->TryGetArrayField(TEXT("colors"), Cols);
			const TArray<TSharedPtr<FJsonValue>>* Names = nullptr;
			if (bHaveCols && Root->TryGetArrayField(TEXT("layers"), Names))
			{
				for (int32 i = 0; i < Names->Num() && i < Cols->Num(); i++)
				{
					const FString Hex = (*Cols)[i]->AsString();
					if (Hex.Len() >= 7)
					{
						ToolColours.Add((*Names)[i]->AsString(), FColor::FromHex(Hex));
					}
				}
			}
			for (const TCHAR* Key : { TEXT("layers"), TEXT("independent") })
			{
				if (Root->TryGetArrayField(Key, List))
				{
					for (const TSharedPtr<FJsonValue>& V : *List)
					{
						Out.Add(V->AsString());
					}
				}
			}
		}
		return Out;
	}

	void RebuildRows()
	{
		Rows.Reset();
		EngineLayers.Reset();
		if (RowBox.IsValid())
		{
			RowBox->ClearChildren();
		}
		Status.Empty();
		const TArray<FString> ToolLayers = ReadToolLayers();
		UMaterialInterface* Material = MaterialPath.IsEmpty() ? nullptr : LoadObject<UMaterialInterface>(nullptr, *MaterialPath);
		if (Material)
		{
			for (const FName& N : ALandscapeProxy::GetLayersFromMaterial(Material))
			{
				EngineLayers.Add(MakeShareable(new FString(N.ToString())));
			}
		}
		if (!AlbedoPath.IsEmpty() && ToolLayers.Num() == 0)
		{
			Status = TEXT("No layers/layers.json next to that albedo.png. Export a Landscape pack from Terrain Studio again (the albedo.png and the layers folder must stay together).");
		}
		else if (Material && EngineLayers.Num() == 0)
		{
			Status = TEXT("That material has no landscape layers (it needs Layer Blend / Layer Sample nodes).");
		}
		if (!RowBox.IsValid() || ToolLayers.Num() == 0)
		{
			return;
		}
		TArray<FStrPtr> Options = EngineLayers;
		Options.Insert(SkipText, 0);
		for (const FString& Tool : ToolLayers)
		{
			TSharedPtr<FPairRow> Row = MakeShareable(new FPairRow());
			Row->ToolLayer = Tool;
			const FString Guess = EngineLayers.Num() ? GuessLayer(Tool, EngineLayers) : FString();
			Row->Pick = SkipText;
			for (const FStrPtr& E : EngineLayers)
			{
				if (*E == Guess)
				{
					Row->Pick = E;
				}
			}
			Rows.Add(Row);
			TArray<FStrPtr>* OptionsCopy = new TArray<FStrPtr>(Options); // lives as long as the panel does; small
			RowOptions.Add(MakeShareable(OptionsCopy));
			RowBox->AddSlot().Padding(4)
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, 6, 0)
				[
					SNew(SBox).WidthOverride(18).HeightOverride(18)
					[
						SNew(SColorBlock).Color(ToolColours.Contains(Tool) ? FLinearColor(ToolColours[Tool]) : FLinearColor(0.15f, 0.15f, 0.15f))
					]
				]
				+ SHorizontalBox::Slot().FillWidth(0.4f).VAlign(VAlign_Center)[SNew(STextBlock).Text(FText::FromString(Tool))]
				+ SHorizontalBox::Slot().FillWidth(0.6f)
				[
					SNew(SComboBox<FStrPtr>)
					.OptionsSource(OptionsCopy)
					.OnGenerateWidget_Lambda([](FStrPtr Item) { return SNew(STextBlock).Text(FText::FromString(*Item)); })
					.OnSelectionChanged_Lambda([Row](FStrPtr Item, ESelectInfo::Type) { if (Item.IsValid()) { Row->Pick = Item; } })
					.InitiallySelectedItem(Row->Pick)
					[
						SNew(STextBlock).Text_Lambda([Row]() { return FText::FromString(Row->Pick.IsValid() ? *Row->Pick : FString()); })
					]
				]
			];
		}
	}

	TArray<TSharedPtr<TArray<FStrPtr>>> RowOptions;

	FReply OnShowAlbedo()
	{
		IPythonScriptPlugin* Python = IPythonScriptPlugin::Get();
		if (AlbedoPath.IsEmpty() || Folder.IsEmpty())
		{
			Status = TEXT("Choose the albedo.png first.");
		}
		else if (Python)
		{
			FString Err;
			if (!RunTerrainPython(FString::Printf(TEXT("import terraintool; terraintool.paint(r'%s')"), *Folder), Err))
			{
				Status = TEXT("Could not show the albedo: ") + Err;
				return FReply::Handled();
			}
			Status = TEXT("The albedo is now the landscape's material, so you can see the layout, layers and colours. Use the other button to paint your material's own layers.");
		}
		return FReply::Handled();
	}

	FReply OnPaintClicked()
	{
		int32 LandIndex = INDEX_NONE;
		for (int32 i = 0; i < LandscapeNames.Num(); i++)
		{
			if (LandscapeNames[i] == SelectedLandscape)
			{
				LandIndex = i;
			}
		}
		if (AlbedoPath.IsEmpty() || Folder.IsEmpty())
		{
			Status = TEXT("Choose the albedo.png first.");
		}
		else if (LandIndex == INDEX_NONE)
		{
			Status = TEXT("There is no landscape in the open level to paint.");
		}
		else if (MaterialPath.IsEmpty() || Rows.Num() == 0)
		{
			Status = TEXT("Choose the material, then check each layer's pairing.");
		}
		else
		{
			TSharedRef<FJsonObject> Root = MakeShareable(new FJsonObject());
			Root->SetStringField(TEXT("folder"), Folder);
			Root->SetStringField(TEXT("landscape"), *LandscapePaths[LandIndex]);
			Root->SetStringField(TEXT("material"), MaterialPath);
			Root->SetStringField(TEXT("source"), bUseAlbedo ? TEXT("albedo") : TEXT("weights"));
			TSharedRef<FJsonObject> Map = MakeShareable(new FJsonObject());
			for (const TSharedPtr<FPairRow>& R : Rows)
			{
				Map->SetStringField(R->ToolLayer, R->Pick == SkipText ? FString() : *R->Pick);
			}
			Root->SetObjectField(TEXT("map"), Map);
			FString Json;
			TSharedRef<TJsonWriter<>> Writer = TJsonWriterFactory<>::Create(&Json);
			FJsonSerializer::Serialize(Root, Writer);
			const FString Temp = FPaths::ProjectSavedDir() / TEXT("TerrainToolPaint.json");
			FFileHelper::SaveStringToFile(Json, *Temp);
			IPythonScriptPlugin* Python = IPythonScriptPlugin::Get();
			if (Python)
			{
				FString Err;
				if (!RunTerrainPython(FString::Printf(TEXT("import terraintool; terraintool.paint_from_file(r'%s')"), *Temp), Err))
				{
					Status = TEXT("Painting failed: ") + Err;
					return FReply::Handled();
				}
				Status = TEXT("Painted. Details are in the Output Log (filter on LogPython). Save the level to keep it.");
			}
			else
			{
				Status = TEXT("The Python Editor Script plugin is not running, so the painting could not start.");
			}
		}
		return FReply::Handled();
	}
};


struct FPlantRow
{
	FString Label;
	int32 Count = 0;
	FString MeshPath; // empty: use the block-out mesh from the export
};

class STerrainFoliagePanel : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(STerrainFoliagePanel) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs)
	{
		ChildSlot
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(14)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(1, LOCTEXT("F1", "The foliage_instances.json exported from Terrain Studio (Landscape pack)"), LOCTEXT("F1T", "It lists every plant type and where each plant goes, including trees in fields and orchards. It sits in the same folder as albedo.png."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 10)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().FillWidth(1.0f)[SAssignNew(FileBox, SEditableTextBox).OnTextCommitted(this, &STerrainFoliagePanel::OnCommitted)]
					+ SHorizontalBox::Slot().AutoWidth().Padding(6, 0, 0, 0)[FTerrainToolStyle::MakeButton("Folder", LOCTEXT("Browse2", "Browse..."), FText::GetEmpty(), false, FOnClicked::CreateSP(this, &STerrainFoliagePanel::OnBrowse))]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)
				[
					SNew(SVerticalBox)
					+ SVerticalBox::Slot().AutoHeight()[FTerrainToolStyle::MakeStep(2, LOCTEXT("F2", "The mesh for each plant type"), FText::GetEmpty())]
					+ SVerticalBox::Slot().AutoHeight().Padding(28, 2, 0, 0)[SNew(STextBlock).TextStyle(&FTerrainToolStyle::Get().GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).AutoWrapText(true).Text(LOCTEXT("F2B", "Leave a slot empty to use the block-out mesh. To use your own meshes, import them into your mod's content folder first (for example Content/YourMod/Maps/Environment/Foliage), then pick them here."))]
				]
				+ SVerticalBox::Slot().FillHeight(1.0f).Padding(0, 0, 0, 10)
				[
					SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Card")).Padding(6)[SAssignNew(RowBox, SScrollBox)]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					FTerrainToolStyle::MakeStatus(TAttribute<FText>::Create(TAttribute<FText>::FGetter::CreateLambda([this]() { return FText::FromString(Status); })))
				]
				+ SVerticalBox::Slot().AutoHeight().HAlign(HAlign_Right)
				[
					FTerrainToolStyle::MakeButton("Check", LOCTEXT("Accept", "Place foliage"), LOCTEXT("AcceptT", "Imports the block-out meshes, fills the Foliage tool with the meshes chosen here and places every plant."), true, FOnClicked::CreateSP(this, &STerrainFoliagePanel::OnAccept))
				]
			]
		];
	}

private:
	FString FilePath, Folder, Status;
	TArray<TSharedPtr<FPlantRow>> Rows;
	TSharedPtr<SEditableTextBox> FileBox;
	TSharedPtr<SScrollBox> RowBox;

	FReply OnBrowse()
	{
		IDesktopPlatform* Platform = FDesktopPlatformModule::Get();
		if (Platform)
		{
			TArray<FString> Files;
			const void* Parent = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);
			if (Platform->OpenFileDialog(Parent, TEXT("Choose foliage_instances.json from the Terrain Studio export"), FilePath.IsEmpty() ? FString() : FPaths::GetPath(FilePath), TEXT(""), TEXT("Foliage layout|*.json"), 0, Files) && Files.Num())
			{
				SetFile(Files[0]);
			}
		}
		return FReply::Handled();
	}

	void OnCommitted(const FText& Text, ETextCommit::Type)
	{
		SetFile(Text.ToString());
	}

	void SetFile(const FString& Path)
	{
		FilePath = Path;
		FPaths::NormalizeFilename(FilePath);
		Folder = FPaths::GetPath(FilePath);
		if (FileBox.IsValid())
		{
			FileBox->SetText(FText::FromString(FilePath));
		}
		Rows.Reset();
		RowBox->ClearChildren();
		Status.Empty();
		FString Text;
		TSharedPtr<FJsonObject> Root;
		if (!FFileHelper::LoadFileToString(Text, *FilePath) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
		{
			Status = TEXT("Could not read that file. It should be foliage_instances.json from a Landscape pack.");
			return;
		}
		const TArray<TSharedPtr<FJsonValue>>* Types = nullptr;
		if (!Root->TryGetArrayField(TEXT("types"), Types) || Types->Num() == 0)
		{
			Status = TEXT("That file has no plant types. Add plants in Terrain Studio and export again.");
			return;
		}
		int32 Total = 0;
		for (const TSharedPtr<FJsonValue>& V : *Types)
		{
			const TSharedPtr<FJsonObject>& O = V->AsObject();
			if (!O.IsValid())
			{
				continue;
			}
			TSharedPtr<FPlantRow> Row = MakeShareable(new FPlantRow());
			O->TryGetStringField(TEXT("label"), Row->Label);
			const TArray<TSharedPtr<FJsonValue>>* R = nullptr;
			if (O->TryGetArrayField(TEXT("rows"), R))
			{
				Row->Count = R->Num();
			}
			Total += Row->Count;
			Rows.Add(Row);
			RowBox->AddSlot().Padding(4)
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().FillWidth(0.35f).VAlign(VAlign_Center)[SNew(STextBlock).Text(FText::FromString(FString::Printf(TEXT("%s (%d)"), *Row->Label, Row->Count)))]
				+ SHorizontalBox::Slot().FillWidth(0.65f)
				[
					SNew(SObjectPropertyEntryBox)
					.AllowedClass(UStaticMesh::StaticClass())
					.ObjectPath_Lambda([Row]() { return Row->MeshPath; })
					.OnObjectChanged_Lambda([Row](const FAssetData& Asset)
					{
#if ENGINE_MAJOR_VERSION >= 5 && ENGINE_MINOR_VERSION >= 1
						Row->MeshPath = Asset.GetObjectPathString();
#else
						Row->MeshPath = Asset.ObjectPath.ToString();
#endif
					})
					.DisplayThumbnail(true)
				]
			];
		}
		Status = FString::Printf(TEXT("%d plant types, %d plants in total."), Rows.Num(), Total);
	}

	FReply OnAccept()
	{
		if (FilePath.IsEmpty() || Rows.Num() == 0)
		{
			Status = TEXT("Choose foliage_instances.json first.");
			return FReply::Handled();
		}
		TSharedRef<FJsonObject> Root = MakeShareable(new FJsonObject());
		Root->SetStringField(TEXT("folder"), Folder);
		TSharedRef<FJsonObject> Map = MakeShareable(new FJsonObject());
		for (const TSharedPtr<FPlantRow>& R : Rows)
		{
			if (!R->MeshPath.IsEmpty())
			{
				Map->SetStringField(R->Label, R->MeshPath);
			}
		}
		Root->SetObjectField(TEXT("meshes"), Map);
		FString Json;
		FJsonSerializer::Serialize(Root, TJsonWriterFactory<>::Create(&Json));
		const FString Temp = FPaths::ProjectSavedDir() / TEXT("TerrainToolFoliage.json");
		FFileHelper::SaveStringToFile(Json, *Temp);
		IPythonScriptPlugin* Python = IPythonScriptPlugin::Get();
		if (Python)
		{
			FString Err;
			if (!RunTerrainPython(FString::Printf(TEXT("import terraintool; terraintool.place_foliage_from_file(r'%s')"), *Temp), Err))
			{
				Status = TEXT("Placing failed: ") + Err;
				return FReply::Handled();
			}
			Status = TEXT("Done. The Foliage tool now has these meshes and the plants are placed. Details are in the Output Log (LogPython). Save the level to keep it.");
		}
		else
		{
			Status = TEXT("The Python Editor Script plugin is not running, so placing could not start.");
		}
		return FReply::Handled();
	}
};


class STerrainMeshPanel : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(STerrainMeshPanel) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs)
	{
		if (!GConfig || !GConfig->GetString(TEXT("TerrainToolStudio"), TEXT("MeshFolder"), Dest, GEditorPerProjectIni) || Dest.IsEmpty())
		{
			Dest = TEXT("/Game/TerrainToolBlockout");
		}
		Status = TEXT("Choose where the meshes should be saved, then import.");
		FPathPickerConfig Config;
		Config.DefaultPath = Dest;
		Config.bAllowContextMenu = true;
		Config.OnPathSelected = FOnPathSelected::CreateSP(this, &STerrainMeshPanel::OnPath);
		FContentBrowserModule& CB = FModuleManager::LoadModuleChecked<FContentBrowserModule>("ContentBrowser");
		ChildSlot
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(14)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(1, LOCTEXT("M1", "Where to save the meshes (Content Browser folder)"), LOCTEXT("M1T", "Pick a folder in the tree below, or right-click a folder to make a new one. For an SDK mod this must be inside your mod's own content folder, because the SDK only packages that."))]
				+ SVerticalBox::Slot().FillHeight(1.0f).Padding(0, 0, 0, 6)[SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Card")).Padding(4)[CB.Get().CreatePathPicker(Config)]]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
				[
					SAssignNew(DestBox, SEditableTextBox).Text(FText::FromString(Dest)).OnTextCommitted(this, &STerrainMeshPanel::OnDestCommitted)
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(2, LOCTEXT("M2", "What to import"), FText::GetEmpty())]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 6, 0)[FTerrainToolStyle::MakeButton("Import", LOCTEXT("Pack", "Import block-out folder..."), LOCTEXT("PackT", "Choose an export folder from Terrain Studio or the Building Maker (the folder with the .fbx block-out meshes). Every .fbx in it is imported into the folder above. LODs folders are skipped."), true, FOnClicked::CreateSP(this, &STerrainMeshPanel::OnImportFolder))]
					+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 6, 0)[FTerrainToolStyle::MakeButton("Import", LOCTEXT("Files", "Import custom meshes..."), LOCTEXT("FilesT", "Pick your own meshes (.fbx, .obj, .glb, .gltf). They are imported into the folder above with no import dialog."), false, FOnClicked::CreateSP(this, &STerrainMeshPanel::OnImportFiles))]
					+ SHorizontalBox::Slot().AutoWidth()[FTerrainToolStyle::MakeButton("Paint", LOCTEXT("Recolour", "Colour meshes in this folder"), LOCTEXT("RecolourT", "For meshes already in the folder above (imported by hand, or before this button existed) that came in grey: every material named M_TT_rrggbb becomes an instance of M_TT_Master with that colour."), false, FOnClicked::CreateSP(this, &STerrainMeshPanel::OnRecolour))]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
				[
					SNew(SCheckBox).IsChecked_Lambda([this]() { return bShareMaterials ? ECheckBoxState::Checked : ECheckBoxState::Unchecked; })
					.OnCheckStateChanged_Lambda([this](ECheckBoxState S) { bShareMaterials = (S == ECheckBoxState::Checked); })
					.ToolTipText(LOCTEXT("ShareT", "Moves every material the meshes brought into one 'Materials' folder and merges copies with the same name, so a colour used by a hundred meshes is one material. Fewer materials means fewer draw calls and one place to swap in your real art."))
					[
						SNew(STextBlock).Text(LOCTEXT("Share", "Share materials: one copy of each in a 'Materials' subfolder, reused by every mesh"))
					]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(16, 0, 0, 8)
				[
					SNew(SCheckBox).IsChecked_Lambda([this]() { return bMasterMaterial ? ECheckBoxState::Checked : ECheckBoxState::Unchecked; })
					.OnCheckStateChanged_Lambda([this](ECheckBoxState S) { bMasterMaterial = (S == ECheckBoxState::Checked); })
					.IsEnabled_Lambda([this]() { return bShareMaterials; })
					.ToolTipText(LOCTEXT("MasterT", "Turns every flat colour (M_TT_rrggbb) into an instance of one master material, M_TT_Master, with the colour as a parameter. Change the master once (for example to a real texture set) and every block-out changes; instances of one parent are also cheaper for the renderer than many separate materials."))
					[
						SNew(STextBlock).Text(LOCTEXT("Master", "One master material (M_TT_Master) with a colour instance per colour"))
					]
				]
				+ SVerticalBox::Slot().AutoHeight()
				[
					FTerrainToolStyle::MakeStatus(TAttribute<FText>::Create(TAttribute<FText>::FGetter::CreateLambda([this]() { return FText::FromString(Status); })))
				]
			]
		];
	}

	// Used by the Import assets tab: the same import, material sharing and colour instances as this tab, into folders it chooses.
	FString ImportLevel(const FString& InDest, const FString& InMatDir, const TArray<FString>& Files, const TArray<FString>& Folders, const TArray<FString>& Names)
	{
		Dest = InDest;
		NamesOverride = Names;
		MatDirOverride = InMatDir;
		bShareMaterials = true;
		bMasterMaterial = true;
		// the whole level goes through here (hundreds of meshes): never delete the importer's own materials, they are only
		// left unused once the instances are in place, and deleting them while the editor rebuilds meshes crashed UE 5.8
		bKeepOld = true;
		Import(Files, Folders);
		NamesOverride.Empty();
		bKeepOld = false;
		MatDirOverride.Empty();
		return Status;
	}

private:
	FString Dest, Status, MatDirOverride;
	TArray<FString> NamesOverride; // asset names for a level import (a mesh whose shape changed gets a new name); empty means the file's own name
	bool bShareMaterials = true;
	bool bMasterMaterial = true;
	bool bKeepOld = false;
	TSharedPtr<SEditableTextBox> DestBox;

	// one line in the Output Log per step, flushed at once, so a crash log says which step it died in
	static void Trace(const FString& What)
	{
		UE_LOG(LogTemp, Display, TEXT("TerrainToolStudio import: %s"), *What);
		if (GLog)
		{
			GLog->Flush();
		}
	}

	FString MaterialDir() const
	{
		return MatDirOverride.IsEmpty() ? Dest + TEXT("/Materials") : MatDirOverride;
	}

	void OnPath(const FString& Path)
	{
		SetDest(Path);
	}

	void OnDestCommitted(const FText& Text, ETextCommit::Type)
	{
		SetDest(Text.ToString());
	}

	void SetDest(FString Path)
	{
		Path.TrimStartAndEndInline();
		while (Path.Len() > 1 && Path.EndsWith(TEXT("/")))
		{
			Path.LeftChopInline(1);
		}
		Dest = Path;
		if (DestBox.IsValid())
		{
			DestBox->SetText(FText::FromString(Dest));
		}
		if (GConfig)
		{
			GConfig->SetString(TEXT("TerrainToolStudio"), TEXT("MeshFolder"), *Dest, GEditorPerProjectIni);
			GConfig->Flush(false, GEditorPerProjectIni);
		}
	}

	bool DestOk()
	{
		if (!(Dest == TEXT("/Game") || Dest.StartsWith(TEXT("/Game/"))))
		{
			Status = TEXT("Pick a folder under Content (a path that starts with /Game) first.");
			return false;
		}
		return true;
	}

	// Gathers the materials of the imported meshes into Dest/Materials, one asset per name, and points every mesh at that copy.
	int32 ShareMaterials(const TArray<UObject*>& Imported, int32& Merged, TMap<FString, UMaterialInterface*>& Canon, TArray<UStaticMesh*>& Meshes)
	{
		const FString MatDir = MaterialDir();
		TArray<UMaterialInterface*> Mats;
		for (UObject* O : Imported)
		{
			if (UStaticMesh* SM = Cast<UStaticMesh>(O)) { Meshes.AddUnique(SM); }
			else if (UMaterialInterface* M = Cast<UMaterialInterface>(O)) { Mats.AddUnique(M); }
		}
		// materials a mesh uses that came from elsewhere in the project are left alone; only ones this import made are moved
		TArray<FAssetRenameData> Renames;
		TArray<UObject*> Dupes;
		for (UMaterialInterface* M : Mats)
		{
			const FString Name = M->GetName();
			UMaterialInterface** Have = Canon.Find(Name);
			UMaterialInterface* Existing = Have ? *Have : nullptr;
			if (!Existing)
			{
				// made earlier in this editor session (a previous batch) but not saved yet: it is in memory, not on disk
				Existing = FindObject<UMaterialInterface>(nullptr, *(MatDir + TEXT("/") + Name + TEXT(".") + Name));
			}
			if (!Existing && FPackageName::DoesPackageExist(MatDir + TEXT("/") + Name))
			{
				Existing = LoadObject<UMaterialInterface>(nullptr, *(MatDir + TEXT("/") + Name + TEXT(".") + Name));
			}
			if (Existing && Existing != M)
			{
				for (UStaticMesh* SM : Meshes)
				{
					#if ENGINE_MAJOR_VERSION >= 5 || ENGINE_MINOR_VERSION >= 26
					const int32 Slots = SM->GetStaticMaterials().Num();
#else
					const int32 Slots = SM->StaticMaterials.Num();
#endif
					for (int32 i = 0; i < Slots; i++)
					{
						if (SM->GetMaterial(i) == M)
						{
							SM->SetMaterial(i, Existing);
							SM->MarkPackageDirty();
						}
					}
				}
				Dupes.Add(M);
				Merged++;
			}
			else
			{
				Canon.Add(Name, M);
				if (FPackageName::GetLongPackagePath(M->GetOutermost()->GetName()) != MatDir)
				{
					Renames.Add(FAssetRenameData(M, MatDir, Name));
				}
			}
		}
		// changing a mesh's material starts a background rebuild of that mesh; renaming and deleting assets (both run garbage
		// collection) while those rebuilds are in flight is what crashed the editor, so wait for them between every step
		Trace(FString::Printf(TEXT("sharing materials: %d to move, %d duplicates"), Renames.Num(), Dupes.Num()));
		FinishBuilds();
		FAssetToolsModule& Tools = FModuleManager::LoadModuleChecked<FAssetToolsModule>("AssetTools");
		if (Renames.Num() > 0)
		{
			Tools.Get().RenameAssets(Renames);
			Trace(FString(TEXT("materials moved")));
			FinishBuilds();
		}
		if (Dupes.Num() > 0 && !bKeepOld)
		{
			ObjectTools::DeleteObjects(Dupes, false);
			Trace(FString(TEXT("duplicate materials deleted")));
			FinishBuilds();
		}
		return Canon.Num();
	}

	// The flat colours become instances of one master material: M_TT_Master has a Colour parameter, MI_TT_rrggbb sets it.
	int32 MakeInstances(const TMap<FString, UMaterialInterface*>& Canon, const TArray<UStaticMesh*>& Meshes)
	{
		const FString MatDir = MaterialDir();
		FAssetToolsModule& Tools = FModuleManager::LoadModuleChecked<FAssetToolsModule>("AssetTools");
		UMaterial* Master = nullptr;
		const FString MasterPath = MatDir + TEXT("/M_TT_Master");
		// the master may have been made by an earlier batch in this session and not saved yet, so look in memory before the disk
		// (looking only at the disk made every batch create the master again and overwrite the last one)
		Master = FindObject<UMaterial>(nullptr, *(MasterPath + TEXT(".M_TT_Master")));
		if (!Master && FPackageName::DoesPackageExist(MasterPath))
		{
			Master = LoadObject<UMaterial>(nullptr, *(MasterPath + TEXT(".M_TT_Master")));
		}
		Trace(FString(Master ? TEXT("M_TT_Master found") : TEXT("making M_TT_Master")));
		if (!Master)
		{
			Master = Cast<UMaterial>(Tools.Get().CreateAsset(TEXT("M_TT_Master"), MatDir, UMaterial::StaticClass(), NewObject<UMaterialFactoryNew>()));
			if (!Master)
			{
				return 0;
			}
			UMaterialExpressionVectorParameter* Colour = Cast<UMaterialExpressionVectorParameter>(UMaterialEditingLibrary::CreateMaterialExpression(Master, UMaterialExpressionVectorParameter::StaticClass(), -400, 0));
			Colour->ParameterName = TEXT("Colour");
			Colour->DefaultValue = FLinearColor(0.5f, 0.5f, 0.5f);
			UMaterialEditingLibrary::ConnectMaterialProperty(Colour, TEXT(""), MP_BaseColor);
			UMaterialExpressionConstant* Rough = Cast<UMaterialExpressionConstant>(UMaterialEditingLibrary::CreateMaterialExpression(Master, UMaterialExpressionConstant::StaticClass(), -400, 200));
			Rough->R = 0.9f;
			UMaterialEditingLibrary::ConnectMaterialProperty(Rough, TEXT(""), MP_Roughness);
			UMaterialEditingLibrary::RecompileMaterial(Master);
			Master->MarkPackageDirty();
		}
		// every slot whose slot name or material name holds M_TT_rrggbb gets the instance for that colour, so this works
		// whatever the importer called (or returned) the materials
		auto HexIn = [](const FString& Text) -> FString
		{
			const int32 At = Text.Find(TEXT("M_TT_"));
			if (At == INDEX_NONE || Text.Len() < At + 11)
			{
				return FString();
			}
			const FString Hex = Text.Mid(At + 5, 6).ToLower();
			for (TCHAR C : Hex)
			{
				if (!FChar::IsHexDigit(C))
				{
					return FString();
				}
			}
			return Hex;
		};
		TMap<FString, UMaterialInstanceConstant*> Made;
		TSet<UMaterialInterface*> Replaced;
		for (UStaticMesh* SM : Meshes)
		{
#if ENGINE_MAJOR_VERSION >= 5 || ENGINE_MINOR_VERSION >= 26
			const TArray<FStaticMaterial>& Slots = SM->GetStaticMaterials();
#else
			const TArray<FStaticMaterial>& Slots = SM->StaticMaterials;
#endif
			for (int32 i = 0; i < Slots.Num(); i++)
			{
				UMaterialInterface* Cur = SM->GetMaterial(i);
				FString Hex = HexIn(Slots[i].MaterialSlotName.ToString());
				if (Hex.IsEmpty() && Cur)
				{
					Hex = HexIn(Cur->GetName());
				}
				if (Hex.IsEmpty())
				{
					continue;
				}
				UMaterialInstanceConstant** Have = Made.Find(Hex);
				UMaterialInstanceConstant* Inst = Have ? *Have : nullptr;
				if (!Inst)
				{
					const FString InstName = TEXT("MI_TT_") + Hex;
					const FString InstPath = MatDir + TEXT("/") + InstName;
					Inst = FindObject<UMaterialInstanceConstant>(nullptr, *(InstPath + TEXT(".") + InstName));
					if (!Inst && FPackageName::DoesPackageExist(InstPath))
					{
						Inst = LoadObject<UMaterialInstanceConstant>(nullptr, *(InstPath + TEXT(".") + InstName));
					}
					if (!Inst)
					{
						UMaterialInstanceConstantFactoryNew* Factory = NewObject<UMaterialInstanceConstantFactoryNew>();
						Factory->InitialParent = Master;
						Inst = Cast<UMaterialInstanceConstant>(Tools.Get().CreateAsset(InstName, MatDir, UMaterialInstanceConstant::StaticClass(), Factory));
						if (!Inst)
						{
							continue;
						}
						UMaterialEditingLibrary::SetMaterialInstanceVectorParameterValue(Inst, TEXT("Colour"), FLinearColor(FColor::FromHex(Hex)));
						UMaterialEditingLibrary::UpdateMaterialInstance(Inst);
						Inst->MarkPackageDirty();
					}
					Made.Add(Hex, Inst);
				}
				if (Cur != Inst)
				{
					if (Cur)
					{
						Replaced.Add(Cur);
					}
					SM->SetMaterial(i, Inst);
					SM->MarkPackageDirty();
				}
			}
		}
		Trace(FString::Printf(TEXT("%d colour instances ready"), Made.Num()));
		FinishBuilds();
		// the importer's own copies of these colours are no longer used: remove the ones this import made
		// (the level import keeps them: see bKeepOld)
		TArray<UObject*> Old;
		for (const TPair<FString, UMaterialInterface*>& It : Canon)
		{
			if (Replaced.Contains(It.Value) && !HexIn(It.Key).IsEmpty())
			{
				Old.Add(It.Value);
			}
		}
		if (Old.Num() > 0 && !bKeepOld)
		{
			ObjectTools::DeleteObjects(Old, false);
			Trace(FString(TEXT("importer's own colour materials deleted")));
			FinishBuilds();
		}
		return Made.Num();
	}

	// waits for the editor's background asset builds (static meshes, Nanite, distance fields, textures)
	static void FinishBuilds()
	{
#if ENGINE_MAJOR_VERSION >= 5
		FAssetCompilingManager::Get().FinishAllCompilation();
#endif
	}

	// Files and their destination folders; imports them without dialogs and reports what came in.
	void Import(const TArray<FString>& Files, const TArray<FString>& Folders)
	{
		TArray<UAssetImportTask*> Tasks;
		for (int32 i = 0; i < Files.Num(); i++)
		{
			UAssetImportTask* Task = NewObject<UAssetImportTask>();
			Task->Filename = Files[i];
			Task->DestinationPath = Folders[i];
			if (NamesOverride.IsValidIndex(i) && !NamesOverride[i].IsEmpty())
			{
				Task->DestinationName = NamesOverride[i];
			}
			Task->bAutomated = true;
			Task->bReplaceExisting = true;
			Task->bSave = true;
			Tasks.Add(Task);
		}
		FAssetToolsModule& Tools = FModuleManager::LoadModuleChecked<FAssetToolsModule>("AssetTools");
		Trace(FString::Printf(TEXT("importing %d files"), Files.Num()));
		Tools.Get().ImportAssetTasks(Tasks);
		Trace(FString(TEXT("files imported")));
		// the importer builds Nanite, distance fields and collision in the background; changing the meshes' materials or
		// deleting the importer's own materials while that runs crashed the editor, so let every build finish first
		FinishBuilds();
		int32 Meshes = 0, Failed = 0;
		TArray<UObject*> Imported;
		for (UAssetImportTask* Task : Tasks)
		{
			const TArray<UObject*> Objs = Task->GetObjects();
			if (Objs.Num() == 0)
			{
				Failed++;
			}
			for (UObject* O : Objs)
			{
				Imported.Add(O);
				if (Cast<UStaticMesh>(O))
				{
					Meshes++;
				}
			}
		}
		Status = FString::Printf(TEXT("Imported %d static meshes (%d assets) into %s."), Meshes, Imported.Num(), *Dest);
		if (bShareMaterials && Imported.Num() > 0)
		{
			int32 Merged = 0;
			TMap<FString, UMaterialInterface*> Canon;
			TArray<UStaticMesh*> MeshList;
			const int32 Unique = ShareMaterials(Imported, Merged, Canon, MeshList);
			FinishBuilds();
			Trace(FString::Printf(TEXT("materials shared: %d"), Unique));
			Status += FString::Printf(TEXT(" %d shared materials in %s (%d duplicates merged)."), Unique, *MaterialDir(), Merged);
			if (bMasterMaterial)
			{
				const int32 Inst = MakeInstances(Canon, MeshList);
				FinishBuilds();
				Trace(FString(TEXT("colours are instances of M_TT_Master")));
				Status += FString::Printf(TEXT(" %d colours are now instances of M_TT_Master."), Inst);
			}
			Status += TEXT(" Press Save All to keep the changes.");
		}
		if (Failed > 0)
		{
			Status += FString::Printf(TEXT(" %d file(s) could not be imported; see the Output Log (LogAssetTools, LogFbx, LogInterchange)."), Failed);
		}
		if (Imported.Num() > 0)
		{
			FContentBrowserModule& CB = FModuleManager::LoadModuleChecked<FContentBrowserModule>("ContentBrowser");
			CB.Get().SyncBrowserToAssets(Imported);
		}
	}

	FReply OnImportFolder()
	{
		if (!DestOk())
		{
			return FReply::Handled();
		}
		IDesktopPlatform* Platform = FDesktopPlatformModule::Get();
		FString Folder;
		const void* Parent = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);
		if (!Platform || !Platform->OpenDirectoryDialog(Parent, TEXT("Choose the export folder with the block-out .fbx files"), FString(), Folder))
		{
			return FReply::Handled();
		}
		TArray<FString> Found, Files, Folders;
		IFileManager::Get().FindFilesRecursive(Found, *Folder, TEXT("*.fbx"), true, false);
		for (const FString& F : Found)
		{
			FString Norm = F;
			FPaths::NormalizeFilename(Norm);
			if (Norm.Contains(TEXT("/LODs/")))
			{
				continue;
			}
			Files.Add(Norm);
			// the foliage colour-materials file goes in its own subfolder, like the Python plugin does
			Folders.Add(FPaths::GetCleanFilename(Norm).ToLower().Contains(TEXT("foliage_materials")) ? Dest + TEXT("/Foliage") : Dest);
		}
		if (Files.Num() == 0)
		{
			Status = TEXT("No .fbx files were found in that folder.");
			return FReply::Handled();
		}
		Import(Files, Folders);
		return FReply::Handled();
	}

	FReply OnImportFiles()
	{
		if (!DestOk())
		{
			return FReply::Handled();
		}
		IDesktopPlatform* Platform = FDesktopPlatformModule::Get();
		TArray<FString> Files;
		const void* Parent = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);
		if (!Platform || !Platform->OpenFileDialog(Parent, TEXT("Choose meshes to import"), FString(), TEXT(""), TEXT("Meshes|*.fbx;*.obj;*.glb;*.gltf"), EFileDialogFlags::Multiple, Files) || Files.Num() == 0)
		{
			return FReply::Handled();
		}
		TArray<FString> Folders;
		for (FString& F : Files)
		{
			FPaths::NormalizeFilename(F);
			Folders.Add(Dest);
		}
		Import(Files, Folders);
		return FReply::Handled();
	}

	FReply OnRecolour()
	{
		if (!DestOk())
		{
			return FReply::Handled();
		}
		FAssetRegistryModule& Registry = FModuleManager::LoadModuleChecked<FAssetRegistryModule>("AssetRegistry");
		TArray<FAssetData> Assets;
		Registry.Get().GetAssetsByPath(FName(*Dest), Assets, true);
		TArray<UStaticMesh*> Meshes;
		for (const FAssetData& A : Assets)
		{
			if (UStaticMesh* SM = Cast<UStaticMesh>(A.GetAsset()))
			{
				Meshes.Add(SM);
			}
		}
		const TMap<FString, UMaterialInterface*> None;
		const int32 Colours = MakeInstances(None, Meshes);
		Status = FString::Printf(TEXT("%d meshes in %s checked; %d colours are instances of M_TT_Master in %s/Materials. Save All to keep it."), Meshes.Num(), *Dest, Colours, *Dest);
		return FReply::Handled();
	}
};


class STerrainHelpPanel : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(STerrainHelpPanel) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs)
	{
		ChildSlot
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(14)
			[
				SNew(SScrollBox)
				+ SScrollBox::Slot()
				[
					SNew(STextBlock).AutoWrapText(true).Text(LOCTEXT("HelpText",
						"HOW TO USE THIS WINDOW\n\n"
						"Before you start\n"
						"- In Terrain Studio use Export > Save landscape pack and unzip it.\n"
						"- Set the Unreal content folder in the tool, for example /Game/MyMod/Maps/Environment, before exporting. Everything is imported there. (For an SDK mod it must be inside your mod's folder, because the SDK only packages that.)\n"
						"- Import the landscape from the heightmap in the pack (see import_settings.txt) and fix its Location X and Y.\n\n"
						"LANDSCAPE LAYERS TAB\n"
						"1. Browse to albedo.png from the pack.\n"
						"2. Choose the landscape.\n"
						"3. Choose the landscape material (any material with landscape layers, from your game or an SDK).\n"
						"4. Check which material layer each Terrain Tool layer paints.\n"
						"- 'Show albedo on landscape' gives the blockout look: plain colours showing where each layer goes.\n"
						"- 'Paint with the material layers' paints the landscape with the material you chose. Tick the albedo-colours option to read the picture's colours instead of the exact layer maps.\n\n"
						"FOLIAGE TAB\n"
						"1. Browse to foliage_instances.json from the pack.\n"
						"2. Pick a static mesh per plant type, or leave empty for the block-out mesh. For your own meshes, import them into your mod folder first.\n"
						"3. Place foliage: fills the Foliage tool and places the plants.\n\n"
						"MESHES TAB\n"
						"1. Pick the Content Browser folder the meshes should be saved in (or type a /Game/... path). Right-click a folder to make a new one. It is remembered per project.\n"
						"2. 'Import block-out folder' takes a Terrain Studio or Building Maker export folder and imports every .fbx in it (LODs skipped). 'Import custom meshes' imports your own .fbx / .obj / .glb / .gltf files. No import dialogs appear.\n"
						"3. Colours come across as one master material (M_TT_Master) with an instance per colour (MI_TT_rrggbb) in <folder>/Materials. Meshes that came in grey before: 'Give colours to meshes in this folder'. Edit M_TT_Master once (for example add a texture) to change every block-out.\n\n"
						"IMPORT ASSETS TAB\n"
						"1. Browse to the exported 'Swappable level' folder (the one with level.json).\n"
						"2. Pick the Content Browser folder for the meshes and one for the materials.\n"
						"3. Import and place: press 1 Foliage, 2 Buildings, 3 Details in that order (each takes only its own part of the same level folder), or the all-in-one button on a small map. Imports the meshes and materials, then places every building, wall, rock, bridge, street detail and plant where it is in Terrain Studio. Import the landscape first with the exact Location and Scale from import_settings.txt.\n\n"
						"Hover over the (?) marks for hints. Progress and errors are in the Output Log (filter on LogPython). Save the level afterwards.\n\n"
						"The full step-by-step guide is in Terrain Tool Studio: Help > Unreal / SDK setup guide."))
				]
			]
		];
	}
};

class STerrainLevelPanel : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(STerrainLevelPanel) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs)
	{
		FString Saved;
		if (GConfig && GConfig->GetString(TEXT("TerrainToolStudio"), TEXT("LevelDir"), Saved, GEditorPerProjectIni)) { LevelDir = Saved; }
		MeshDest = ReadFolder(TEXT("LevelMeshFolder"), TEXT("/Game/TerrainToolBlockout"));
		MatDest = ReadFolder(TEXT("LevelMatFolder"), TEXT("/Game/TerrainToolBlockout/Materials"));
		Status = TEXT("Choose the exported level folder and where the meshes and materials should go, then press Import and place.");
		FContentBrowserModule& CB = FModuleManager::LoadModuleChecked<FContentBrowserModule>("ContentBrowser");
		FPathPickerConfig MeshConfig;
		MeshConfig.DefaultPath = MeshDest;
		MeshConfig.bAllowContextMenu = true;
		MeshConfig.OnPathSelected = FOnPathSelected::CreateLambda([this](const FString& P) { SetFolder(MeshDest, MeshBox, TEXT("LevelMeshFolder"), P); });
		FPathPickerConfig MatConfig;
		MatConfig.DefaultPath = MatDest;
		MatConfig.bAllowContextMenu = true;
		MatConfig.OnPathSelected = FOnPathSelected::CreateLambda([this](const FString& P) { SetFolder(MatDest, MatBox, TEXT("LevelMatFolder"), P); });
		ChildSlot
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(14)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(1, LOCTEXT("L1", "The exported level (the 'Swappable level' folder from the Unreal kit)"), LOCTEXT("L1T", "In Terrain Studio use Export > Unreal kit, unzip it, and pick the folder that contains level.json (the folder one level above it also works). It holds every building, wall, rock, bridge, street detail and plant, and where each one goes."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 10)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().FillWidth(1.0f)[SAssignNew(DirBox, SEditableTextBox).Text(FText::FromString(LevelDir)).OnTextCommitted_Lambda([this](const FText& T, ETextCommit::Type) { SetDir(T.ToString()); })]
					+ SHorizontalBox::Slot().AutoWidth().Padding(6, 0, 0, 0)[FTerrainToolStyle::MakeButton("Folder", LOCTEXT("LBrowse", "Browse..."), FText::GetEmpty(), false, FOnClicked::CreateSP(this, &STerrainLevelPanel::OnBrowse))]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(2, LOCTEXT("L2", "Where to save the meshes, and where to save the materials (Content Browser folders)"), LOCTEXT("L2T", "Pick a folder in each tree, or type a /Game/... path. Right-click a folder to make a new one. For an SDK mod both must be inside your mod's own content folder."))]
				+ SVerticalBox::Slot().FillHeight(1.0f).Padding(0, 0, 0, 6)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().FillWidth(1.0f).Padding(0, 0, 4, 0)
					[
						SNew(SVerticalBox)
						+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 2)[SNew(STextBlock).TextStyle(&FTerrainToolStyle::Get().GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).Text(LOCTEXT("LM", "Meshes"))]
						+ SVerticalBox::Slot().FillHeight(1.0f)[SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Card")).Padding(4)[CB.Get().CreatePathPicker(MeshConfig)]]
						+ SVerticalBox::Slot().AutoHeight().Padding(0, 4, 0, 0)[SAssignNew(MeshBox, SEditableTextBox).Text(FText::FromString(MeshDest)).OnTextCommitted_Lambda([this](const FText& T, ETextCommit::Type) { SetFolder(MeshDest, MeshBox, TEXT("LevelMeshFolder"), T.ToString()); })]
					]
					+ SHorizontalBox::Slot().FillWidth(1.0f).Padding(4, 0, 0, 0)
					[
						SNew(SVerticalBox)
						+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 2)[SNew(STextBlock).TextStyle(&FTerrainToolStyle::Get().GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).Text(LOCTEXT("LMat", "Materials"))]
						+ SVerticalBox::Slot().FillHeight(1.0f)[SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Card")).Padding(4)[CB.Get().CreatePathPicker(MatConfig)]]
						+ SVerticalBox::Slot().AutoHeight().Padding(0, 4, 0, 0)[SAssignNew(MatBox, SEditableTextBox).Text(FText::FromString(MatDest)).OnTextCommitted_Lambda([this](const FText& T, ETextCommit::Type) { SetFolder(MatDest, MatBox, TEXT("LevelMatFolder"), T.ToString()); })]
					]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[FTerrainToolStyle::MakeStep(3, LOCTEXT("L3", "Import and place, one batch at a time"), LOCTEXT("L3T", "Every button below reads the same exported level folder from step 1: it holds the data for foliage, buildings and details together, and each button takes only its own part, imports those meshes and places them at the same spot as in Terrain Studio. Import the landscape first with the Location and Scale from import_settings.txt, or nothing will line up. Running it again replaces its own work."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)[SNew(STextBlock).TextStyle(&FTerrainToolStyle::Get().GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).AutoWrapText(true).Text(LOCTEXT("LBatchT", "Recommended: press 1, wait until it says Done, then press 2, then 3. Each one imports and places only its own part, so the editor stays responsive on a big map. Running one again replaces only that part."))]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 4)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().FillWidth(1.0f).Padding(0, 0, 4, 0)[FTerrainToolStyle::MakeButton("Check", LOCTEXT("LB1", "1  Foliage"), LOCTEXT("LB1T", "First: plants and rocks only."), false, FOnClicked::CreateLambda([this]() { return OnGoStages(TEXT("foliage")); }))]
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)[SNew(STextBlock).Text(LOCTEXT("LArrow1", ">"))]
					+ SHorizontalBox::Slot().FillWidth(1.0f).Padding(4, 0, 4, 0)[FTerrainToolStyle::MakeButton("Check", LOCTEXT("LB2", "2  Buildings"), LOCTEXT("LB2T", "Second: buildings only."), false, FOnClicked::CreateLambda([this]() { return OnGoStages(TEXT("buildings")); }))]
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)[SNew(STextBlock).Text(LOCTEXT("LArrow2", ">"))]
					+ SHorizontalBox::Slot().FillWidth(1.0f).Padding(4, 0, 0, 0)[FTerrainToolStyle::MakeButton("Check", LOCTEXT("LB3", "3  Details"), LOCTEXT("LB3T", "Third: walls, blocks, bridges, street details and markers."), false, FOnClicked::CreateLambda([this]() { return OnGoStages(TEXT("details")); }))]
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
				[
					SNew(STextBlock).TextStyle(&FTerrainToolStyle::Get().GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).Text_Lambda([this]()
					{
						return FText::FromString(FString::Printf(TEXT("Batches done: 1 Foliage %s    2 Buildings %s    3 Details %s"), BatchDone[0] ? TEXT("[done]") : TEXT("[ ]"), BatchDone[1] ? TEXT("[done]") : TEXT("[ ]"), BatchDone[2] ? TEXT("[done]") : TEXT("[ ]")));
					})
				]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
				[
					FTerrainToolStyle::MakeButton("Check", LOCTEXT("LGo", "Small map only: import and place all three in one go"), LOCTEXT("LGoT", "Does batches 1, 2 and 3 together. Fine for a small map; on a big map use the three numbered buttons above instead. Imports the meshes and materials into the folders above and places everything in the open level. Plants go in as paintable foliage."), true, FOnClicked::CreateSP(this, &STerrainLevelPanel::OnGo))
				]
				+ SVerticalBox::Slot().AutoHeight()
				[
					FTerrainToolStyle::MakeStatus(TAttribute<FText>::Create(TAttribute<FText>::FGetter::CreateLambda([this]() { return FText::FromString(Status); })))
				]
			]
		];
	}

private:
	FString LevelDir, MeshDest, MatDest, Status;
	bool BatchDone[3] = { false, false, false };   // which of the three batches ran in this window
	TSharedPtr<SEditableTextBox> DirBox, MeshBox, MatBox;

	static FString ReadFolder(const TCHAR* Key, const TCHAR* Default)
	{
		FString V;
		if (GConfig && GConfig->GetString(TEXT("TerrainToolStudio"), Key, V, GEditorPerProjectIni) && !V.IsEmpty()) { return V; }
		return Default;
	}

	void SetFolder(FString& Target, TSharedPtr<SEditableTextBox> Box, const TCHAR* Key, FString Path)
	{
		Path.TrimStartAndEndInline();
		while (Path.Len() > 1 && Path.EndsWith(TEXT("/"))) { Path.LeftChopInline(1); }
		Target = Path;
		if (Box.IsValid()) { Box->SetText(FText::FromString(Target)); }
		if (GConfig)
		{
			GConfig->SetString(TEXT("TerrainToolStudio"), Key, *Target, GEditorPerProjectIni);
			GConfig->Flush(false, GEditorPerProjectIni);
		}
	}

	void SetDir(FString Path)
	{
		Path.TrimStartAndEndInline();
		Path.ReplaceInline(TEXT("\""), TEXT(""));
		LevelDir = Path;
		if (DirBox.IsValid()) { DirBox->SetText(FText::FromString(LevelDir)); }
		if (GConfig)
		{
			GConfig->SetString(TEXT("TerrainToolStudio"), TEXT("LevelDir"), *LevelDir, GEditorPerProjectIni);
			GConfig->Flush(false, GEditorPerProjectIni);
		}
	}

	FReply OnBrowse()
	{
		IDesktopPlatform* Platform = FDesktopPlatformModule::Get();
		FString Folder;
		const void* Parent = FSlateApplication::Get().FindBestParentWindowHandleForDialogs(nullptr);
		if (Platform && Platform->OpenDirectoryDialog(Parent, TEXT("Choose the exported 'Swappable level' folder (the one with level.json)"), LevelDir, Folder))
		{
			SetDir(Folder);
		}
		return FReply::Handled();
	}

	static bool UnderGame(const FString& P)
	{
		return P == TEXT("/Game") || P.StartsWith(TEXT("/Game/"));
	}

	FReply OnGo()
	{
		return OnGoStages(FString());
	}

	// InStages: empty = everything at once; otherwise "foliage", "buildings" or "details" (one batch, so a big map does not clog the PC)
	FReply OnGoStages(const FString& InStages)
	{
		if (LevelDir.IsEmpty() || !IFileManager::Get().DirectoryExists(*LevelDir))
		{
			Status = TEXT("Choose the exported level folder first (the 'Swappable level' folder with level.json in it).");
			return FReply::Handled();
		}
		if (!UnderGame(MeshDest) || !UnderGame(MatDest))
		{
			Status = TEXT("Pick a mesh folder and a material folder under Content (paths that start with /Game).");
			return FReply::Handled();
		}
		// 1. import the meshes with the same code as the Meshes tab (its materials come out right), 2. let Python place everything
		TArray<FString> Found;
		IFileManager::Get().FindFilesRecursive(Found, *LevelDir, TEXT("level.json"), true, false);
		if (Found.Num() == 0)
		{
			Status = TEXT("level.json was not found in that folder. Choose the 'Swappable level' folder from the Unreal kit.");
			return FReply::Handled();
		}
		const FString KitDir = FPaths::GetPath(Found[0]);
		TArray<FString> Fbx, Files, Folders;
		IFileManager::Get().FindFilesRecursive(Fbx, *(KitDir / TEXT("Meshes")), TEXT("*.fbx"), true, false);
		for (const FString& F : Fbx)
		{
			FString Norm = F;
			FPaths::NormalizeFilename(Norm);
			if (Norm.Contains(TEXT("/LODs/")))
			{
				continue;
			}
			Files.Add(Norm);
			Folders.Add(Norm.Contains(TEXT("/Collision/")) ? MeshDest + TEXT("/Collision") : MeshDest);
		}
		// ask Python which of these the project already has: those are not imported again, the level uses what is there
		const FString PlanFile = FPaths::ProjectSavedDir() / TEXT("TerrainToolPlan.json");
		const FString ChoiceFile = FPaths::ProjectSavedDir() / TEXT("TerrainToolLevel.json");
		TArray<FString> Names;
		int32 Reused = 0;
		bool bPlanned = false;
		if (Files.Num() > 0)
		{
			TSharedRef<FJsonObject> Ask = MakeShareable(new FJsonObject());
			Ask->SetStringField(TEXT("dir"), KitDir);
			Ask->SetStringField(TEXT("meshes"), MeshDest);
			Ask->SetStringField(TEXT("materials"), MatDest);
			Ask->SetStringField(TEXT("plan"), PlanFile);
			Ask->SetStringField(TEXT("stages"), InStages);
			FString AskJson;
			FJsonSerializer::Serialize(Ask, TJsonWriterFactory<>::Create(&AskJson));
			IFileManager::Get().Delete(*PlanFile);
			FFileHelper::SaveStringToFile(AskJson, *ChoiceFile);
			FString PlanErr, PlanText;
			if (RunTerrainPython(FString::Printf(TEXT("import terraintool; terraintool.plan_level_from_file(r'%s')"), *ChoiceFile), PlanErr) && FFileHelper::LoadFileToString(PlanText, *PlanFile))
			{
				TSharedPtr<FJsonObject> Plan;
				if (FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(PlanText), Plan) && Plan.IsValid())
				{
					TArray<FString> NewFiles, NewFolders;
					const TArray<TSharedPtr<FJsonValue>>* List = nullptr;
					if (Plan->TryGetArrayField(TEXT("import"), List))
					{
						for (const TSharedPtr<FJsonValue>& V : *List)
						{
							const TSharedPtr<FJsonObject> O = V->AsObject();
							if (O.IsValid())
							{
								FString F = O->GetStringField(TEXT("file"));
								FPaths::NormalizeFilename(F);
								NewFiles.Add(F);
								NewFolders.Add(O->GetStringField(TEXT("folder")));
								Names.Add(O->GetStringField(TEXT("name")));
							}
						}
						Reused = (int32)Plan->GetNumberField(TEXT("reused"));
						Files = NewFiles;
						Folders = NewFolders;
						bPlanned = true;
					}
				}
			}
			if (!bPlanned)
			{
				Names.Empty(); // no plan: import everything, as before
			}
		}
		FString ImportStatus = TEXT("No meshes were found to import.");
		if (Files.Num() > 0)
		{
			TSharedRef<STerrainMeshPanel> Importer = SNew(STerrainMeshPanel);
			ImportStatus = Importer->ImportLevel(MeshDest, MatDest, Files, Folders, Names);
		}
		else if (bPlanned)
		{
			ImportStatus = TEXT("Every mesh was already in the project, so nothing was imported.");
		}
		if (Reused > 0)
		{
			ImportStatus += FString::Printf(TEXT(" %d meshes already in the project were reused."), Reused);
		}
		TSharedRef<FJsonObject> Root = MakeShareable(new FJsonObject());
		Root->SetStringField(TEXT("dir"), KitDir);
		Root->SetBoolField(TEXT("skip_colours"), Files.Num() > 0 || bPlanned);
		Root->SetStringField(TEXT("meshes"), MeshDest);
		Root->SetStringField(TEXT("materials"), MatDest);
		Root->SetStringField(TEXT("stages"), InStages);
		FString Json;
		FJsonSerializer::Serialize(Root, TJsonWriterFactory<>::Create(&Json));
		const FString Temp = ChoiceFile;
		FFileHelper::SaveStringToFile(Json, *Temp);
		FString Err;
		if (!RunTerrainPython(FString::Printf(TEXT("import terraintool; terraintool.place_level_from_file(r'%s')"), *Temp), Err))
		{
			Status = TEXT("Import failed: ") + Err;
			return FReply::Handled();
		}
		FString Order;
		const int32 Which = InStages == TEXT("foliage") ? 0 : InStages == TEXT("buildings") ? 1 : InStages == TEXT("details") ? 2 : -1;
		if (Which >= 0)
		{
			BatchDone[Which] = true;
			for (int32 Before = 0; Before < Which; ++Before)
			{
				if (!BatchDone[Before])
				{
					Order = TEXT(" Tip: the order is 1 Foliage, 2 Buildings, 3 Details; batch ") + FString::FromInt(Before + 1) + TEXT(" has not been done yet.");
					break;
				}
			}
			if (Order.IsEmpty() && Which < 2)
			{
				Order = FString::Printf(TEXT(" Next: batch %d."), Which + 2);
			}
		}
		else
		{
			BatchDone[0] = BatchDone[1] = BatchDone[2] = true;
		}
		Status = FString::Printf(TEXT("Done%s. %s Placed in the open level. Details are in the Output Log (LogPython). Save All to keep it.%s"), InStages.IsEmpty() ? TEXT("") : *FString::Printf(TEXT(" (%s batch)"), *InStages), *ImportStatus, *Order);
		return FReply::Handled();
	}
};


static TWeakPtr<SWindow> GWindow;

void TerrainToolOpenWindow()
{
	if (GWindow.IsValid())
	{
		GWindow.Pin()->BringToFront();
		return;
	}
	TSharedRef<SWidgetSwitcher> Tabs = SNew(SWidgetSwitcher).WidgetIndex(0)
		+ SWidgetSwitcher::Slot()[SNew(STerrainToolPanel)]
		+ SWidgetSwitcher::Slot()[SNew(STerrainFoliagePanel)]
		+ SWidgetSwitcher::Slot()[SNew(STerrainHelpPanel)]
		+ SWidgetSwitcher::Slot()[SNew(STerrainMeshPanel)]
		+ SWidgetSwitcher::Slot()[SNew(STerrainLevelPanel)];
	TFunction<int32()> Active = [Tabs]() { return Tabs->GetActiveWidgetIndex(); };
	TFunction<void(int32)> Select = [Tabs](int32 Index) { Tabs->SetActiveWidgetIndex(Index); };
	TSharedRef<SWindow> Window = SNew(SWindow)
		.Title(LOCTEXT("Title", "Terrain Tool Studio"))
		.ClientSize(FVector2D(620, 720))
		.SupportsMinimize(true)
		.SupportsMaximize(false)
		[
			SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Panel")).Padding(0)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight()[FTerrainToolStyle::MakeHeader()]
				+ SVerticalBox::Slot().AutoHeight()
				[
					SNew(SBorder).BorderImage(FTerrainToolStyle::Get().GetBrush("TT.Header")).Padding(FMargin(10.0f, 0.0f, 10.0f, 0.0f))
					[
						SNew(SHorizontalBox)
						+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 4, 0)[FTerrainToolStyle::MakeTab("Layers", LOCTEXT("TabPaint", "Landscape layers"), LOCTEXT("TabPaintT", "Paint your landscape material's layers from the export"), 0, Active, Select)]
						+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 4, 0)[FTerrainToolStyle::MakeTab("Foliage", LOCTEXT("TabFoliage", "Foliage"), LOCTEXT("TabFoliageT", "Place every plant from the export with the Foliage tool"), 1, Active, Select)]
						+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 4, 0)[FTerrainToolStyle::MakeTab("Level", LOCTEXT("TabLevel", "Import assets"), LOCTEXT("TabLevelT", "Import every mesh and material of the exported level and place it all on the landscape, like in Terrain Studio"), 4, Active, Select)]
						+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, 4, 0)[FTerrainToolStyle::MakeTab("Meshes", LOCTEXT("TabMeshes", "Meshes"), LOCTEXT("TabMeshesT", "Import block-out and custom meshes into a Content Browser folder you choose"), 3, Active, Select)]
						+ SHorizontalBox::Slot().FillWidth(1.0f)[SNullWidget::NullWidget]
						+ SHorizontalBox::Slot().AutoWidth()[FTerrainToolStyle::MakeTab("Help", LOCTEXT("TabHelp", "Help"), LOCTEXT("TabHelpT", "How to set everything up and use this window"), 2, Active, Select)]
					]
				]
				+ SVerticalBox::Slot().AutoHeight()[SNew(SBox).HeightOverride(1)[SNew(SImage).Image(FTerrainToolStyle::Get().GetBrush("TT.Line"))]]
				+ SVerticalBox::Slot().FillHeight(1.0f)[Tabs]
			]
		];
	GWindow = Window;
	FSlateApplication::Get().AddWindow(Window);
}

#undef LOCTEXT_NAMESPACE

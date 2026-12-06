#include "Modules/ModuleManager.h"
#include "Runtime/Launch/Resources/Version.h"
#include "Interfaces/IPluginManager.h"
#include "Styling/SlateStyle.h"
#include "Styling/SlateStyleRegistry.h"
#include "Brushes/SlateImageBrush.h"
#include "Framework/MultiBox/MultiBoxBuilder.h"
#include "Framework/Commands/UIAction.h"
#include "ToolMenus.h"
#include "LevelEditor.h"
#include "TerrainToolPanel.h"

#define LOCTEXT_NAMESPACE "TerrainToolStudio"

class FTerrainToolStudioNativeModule : public IModuleInterface
{
public:
	virtual void StartupModule() override
	{
		TSharedPtr<IPlugin> Plugin = IPluginManager::Get().FindPlugin(TEXT("TerrainToolStudioNative"));
		if (Plugin.IsValid())
		{
			Style = MakeShareable(new FSlateStyleSet("TerrainToolStudioStyle"));
			Style->SetContentRoot(Plugin->GetBaseDir() / TEXT("Resources"));
			Style->Set("TerrainTool.Icon", new FSlateImageBrush(Style->RootToContentDir(TEXT("Icon40"), TEXT(".png")), FVector2D(40.0f, 40.0f)));
			Style->Set("TerrainTool.Icon.Small", new FSlateImageBrush(Style->RootToContentDir(TEXT("Icon40"), TEXT(".png")), FVector2D(20.0f, 20.0f)));
			FSlateStyleRegistry::RegisterSlateStyle(*Style);
		}
#if ENGINE_MAJOR_VERSION >= 5 || ENGINE_MINOR_VERSION >= 26
		UToolMenus::RegisterStartupCallback(FSimpleMulticastDelegate::FDelegate::CreateRaw(this, &FTerrainToolStudioNativeModule::RegisterMenus));
#else
		FLevelEditorModule& LevelEditor = FModuleManager::LoadModuleChecked<FLevelEditorModule>("LevelEditor");
		TSharedPtr<FExtender> Extender = MakeShareable(new FExtender);
		Extender->AddToolBarExtension("Settings", EExtensionHook::After, nullptr, FToolBarExtensionDelegate::CreateRaw(this, &FTerrainToolStudioNativeModule::AddToolbarButton));
		LevelEditor.GetToolBarExtensibilityManager()->AddExtender(Extender);
#endif
	}

	virtual void ShutdownModule() override
	{
#if ENGINE_MAJOR_VERSION >= 5 || ENGINE_MINOR_VERSION >= 26
		UToolMenus::UnRegisterStartupCallback(this);
		UToolMenus::UnregisterOwner(this);
#endif
		if (Style.IsValid())
		{
			FSlateStyleRegistry::UnRegisterSlateStyle(*Style);
			Style.Reset();
		}
	}

private:
	TSharedPtr<FSlateStyleSet> Style;

	void AddToolbarButton(FToolBarBuilder& Builder)
	{
		Builder.AddToolBarButton(FUIAction(FExecuteAction::CreateStatic(&TerrainToolOpenWindow)), NAME_None,
			LOCTEXT("Label", "Terrain Tool"), LOCTEXT("Tip", "Paint a landscape's material layers from a Terrain Tool Studio export"),
			FSlateIcon("TerrainToolStudioStyle", "TerrainTool.Icon", "TerrainTool.Icon.Small"));
	}

#if ENGINE_MAJOR_VERSION >= 5 || ENGINE_MINOR_VERSION >= 26
	void RegisterMenus()
	{
		FToolMenuOwnerScoped Owner(this);
#if ENGINE_MAJOR_VERSION >= 5 && ENGINE_MINOR_VERSION >= 2
		const FName MenuName = "LevelEditor.LevelEditorToolBar.User";
#elif ENGINE_MAJOR_VERSION >= 5
		const FName MenuName = "LevelEditor.LevelEditorToolBar.PlayToolBar";
#else
		const FName MenuName = "LevelEditor.LevelEditorToolBar";
#endif
		UToolMenu* Menu = UToolMenus::Get()->ExtendMenu(MenuName);
		FToolMenuSection& Section = Menu->FindOrAddSection("TerrainToolStudio");
		Section.AddEntry(FToolMenuEntry::InitToolBarButton("TerrainToolStudioButton",
			FUIAction(FExecuteAction::CreateStatic(&TerrainToolOpenWindow)),
			LOCTEXT("Label", "Terrain Tool"), LOCTEXT("Tip", "Paint a landscape's material layers from a Terrain Tool Studio export"),
			FSlateIcon("TerrainToolStudioStyle", "TerrainTool.Icon", "TerrainTool.Icon.Small")));
	}
#endif
};

#undef LOCTEXT_NAMESPACE

IMPLEMENT_MODULE(FTerrainToolStudioNativeModule, TerrainToolStudioNative)

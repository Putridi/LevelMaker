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
#include "TerrainToolStyle.h"

#define LOCTEXT_NAMESPACE "TerrainToolStudio"

class FTerrainToolStudioNativeModule : public IModuleInterface
{
public:
	virtual void StartupModule() override
	{
		FTerrainToolStyle::Initialize();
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
		FTerrainToolStyle::Shutdown();
	}

private:
	void AddToolbarButton(FToolBarBuilder& Builder)
	{
		Builder.AddToolBarButton(FUIAction(FExecuteAction::CreateStatic(&TerrainToolOpenWindow)), NAME_None,
			LOCTEXT("Label", "Terrain Tool"), LOCTEXT("Tip", "Terrain Tool Studio: paint landscape layers, place foliage and import meshes from an export"),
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
			LOCTEXT("Label", "Terrain Tool"), LOCTEXT("Tip", "Terrain Tool Studio: paint landscape layers, place foliage and import meshes from an export"),
			FSlateIcon("TerrainToolStudioStyle", "TerrainTool.Icon", "TerrainTool.Icon.Small")));

		// and under Tools, for people who hide the toolbar
		if (UToolMenu* Tools = UToolMenus::Get()->ExtendMenu("LevelEditor.MainMenu.Tools"))
		{
			FToolMenuSection& ToolsSection = Tools->FindOrAddSection("TerrainToolStudio");
			ToolsSection.Label = LOCTEXT("Section", "Terrain Tool Studio");
			ToolsSection.AddMenuEntry("TerrainToolStudioWindow", LOCTEXT("MenuLabel", "Terrain Tool Studio..."),
				LOCTEXT("Tip2", "Opens the Terrain Tool Studio window"),
				FSlateIcon("TerrainToolStudioStyle", "TerrainTool.Icon.16"),
				FUIAction(FExecuteAction::CreateStatic(&TerrainToolOpenWindow)));
		}
	}
#endif
};

#undef LOCTEXT_NAMESPACE

IMPLEMENT_MODULE(FTerrainToolStudioNativeModule, TerrainToolStudioNative)

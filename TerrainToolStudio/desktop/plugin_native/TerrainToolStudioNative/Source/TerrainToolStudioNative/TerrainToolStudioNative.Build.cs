using UnrealBuildTool;

public class TerrainToolStudioNative : ModuleRules
{
	public TerrainToolStudioNative(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "UnrealEd", "Foliage", "Landscape", "LandscapeEditor", "AssetRegistry", "Slate", "SlateCore", "InputCore", "PropertyEditor", "DesktopPlatform", "Json", "Projects", "LevelEditor", "ToolMenus", "PythonScriptPlugin", "ImageWrapper", "ContentBrowser", "AssetTools", "MaterialEditor" });
	}
}

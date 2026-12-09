#include "TerrainToolStyle.h"
#include "Interfaces/IPluginManager.h"
#include "Styling/SlateStyle.h"
#include "Styling/SlateStyleRegistry.h"
#include "Styling/CoreStyle.h"
#include "Brushes/SlateImageBrush.h"
#include "Brushes/SlateBoxBrush.h"
#include "Brushes/SlateColorBrush.h"
#include "Brushes/SlateNoResource.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Images/SImage.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Text/STextBlock.h"
#include "Widgets/Input/SCheckBox.h"

#define LOCTEXT_NAMESPACE "TerrainToolStyle"

static TSharedPtr<FSlateStyleSet> GStyle;

FName FTerrainToolStyle::GetStyleSetName() { return TEXT("TerrainToolStudioStyle"); }

FLinearColor FTerrainToolStyle::Accent() { return FLinearColor::FromSRGBColor(FColor(0x2F, 0x7C, 0xF6)); }
FLinearColor FTerrainToolStyle::AccentHover() { return FLinearColor::FromSRGBColor(FColor(0x4A, 0x90, 0xFF)); }
FLinearColor FTerrainToolStyle::Panel() { return FLinearColor::FromSRGBColor(FColor(0x1A, 0x1B, 0x1E)); }
FLinearColor FTerrainToolStyle::Card() { return FLinearColor::FromSRGBColor(FColor(0x24, 0x26, 0x2A)); }
FLinearColor FTerrainToolStyle::Header() { return FLinearColor::FromSRGBColor(FColor(0x12, 0x13, 0x15)); }
FLinearColor FTerrainToolStyle::TextMain() { return FLinearColor::FromSRGBColor(FColor(0xE8, 0xEA, 0xED)); }
FLinearColor FTerrainToolStyle::TextDim() { return FLinearColor::FromSRGBColor(FColor(0x9A, 0xA0, 0xA8)); }
FLinearColor FTerrainToolStyle::Good() { return FLinearColor::FromSRGBColor(FColor(0x4C, 0xC3, 0x7A)); }
FLinearColor FTerrainToolStyle::Warn() { return FLinearColor::FromSRGBColor(FColor(0xF0, 0xA0, 0x3C)); }

void FTerrainToolStyle::Initialize()
{
	if (GStyle.IsValid())
	{
		return;
	}
	GStyle = MakeShareable(new FSlateStyleSet(GetStyleSetName()));
	TSharedPtr<IPlugin> Plugin = IPluginManager::Get().FindPlugin(TEXT("TerrainToolStudioNative"));
	if (Plugin.IsValid())
	{
		GStyle->SetContentRoot(Plugin->GetBaseDir() / TEXT("Resources"));
	}
	FSlateStyleSet& S = *GStyle;
	auto Png = [&S](const TCHAR* Name) { return S.RootToContentDir(Name, TEXT(".png")); };

	// logo: toolbar, menus, window title and header
	S.Set("TerrainTool.Icon", new FSlateImageBrush(Png(TEXT("Icon40")), FVector2D(40.0f, 40.0f)));
	S.Set("TerrainTool.Icon.Small", new FSlateImageBrush(Png(TEXT("Icon20")), FVector2D(20.0f, 20.0f)));
	S.Set("TerrainTool.Icon.16", new FSlateImageBrush(Png(TEXT("Icon16")), FVector2D(16.0f, 16.0f)));
	S.Set("TerrainTool.Logo", new FSlateImageBrush(Png(TEXT("Logo64")), FVector2D(40.0f, 40.0f)));

	// white line icons, tinted where they are used
	const TCHAR* Icons[] = { TEXT("Layers"), TEXT("Foliage"), TEXT("Meshes"), TEXT("Help"), TEXT("Folder"), TEXT("Import"), TEXT("Paint"), TEXT("Check"), TEXT("Refresh"), TEXT("Eye") };
	for (const TCHAR* Icon : Icons)
	{
		S.Set(*FString::Printf(TEXT("TT.Icon.%s"), Icon), new FSlateImageBrush(Png(*FString::Printf(TEXT("Icons/%s16"), Icon)), FVector2D(16.0f, 16.0f)));
	}

	// shapes
	const FMargin Round(8.0f / 32.0f);
	S.Set("TT.Panel", new FSlateColorBrush(Panel()));
	S.Set("TT.Header", new FSlateColorBrush(Header()));
	S.Set("TT.Card", new FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, Card()));
	S.Set("TT.Badge", new FSlateImageBrush(Png(TEXT("Shapes/Circle")), FVector2D(20.0f, 20.0f), Accent()));
	S.Set("TT.Status", new FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.05f)));
	S.Set("TT.Line", new FSlateColorBrush(FLinearColor(1.0f, 1.0f, 1.0f, 0.07f)));

	// buttons: a filled blue one for the main action of a tab, quiet grey ones for the rest
	const FButtonStyle Primary = FButtonStyle()
		.SetNormal(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, Accent()))
		.SetHovered(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, AccentHover()))
		.SetPressed(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, Accent() * 0.8f))
		.SetDisabled(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(0.2f, 0.2f, 0.22f)))
		.SetNormalPadding(FMargin(12.0f, 6.0f, 12.0f, 6.0f))
		.SetPressedPadding(FMargin(12.0f, 7.0f, 12.0f, 5.0f));
	S.Set("TT.Button.Primary", Primary);
	const FButtonStyle Secondary = FButtonStyle()
		.SetNormal(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor::FromSRGBColor(FColor(0x34, 0x37, 0x3D))))
		.SetHovered(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor::FromSRGBColor(FColor(0x41, 0x45, 0x4C))))
		.SetPressed(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor::FromSRGBColor(FColor(0x2A, 0x2C, 0x31))))
		.SetDisabled(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(0.15f, 0.15f, 0.16f)))
		.SetNormalPadding(FMargin(10.0f, 6.0f, 10.0f, 6.0f))
		.SetPressedPadding(FMargin(10.0f, 7.0f, 10.0f, 5.0f));
	S.Set("TT.Button", Secondary);

	// tabs along the top: flat until picked, then a blue bar under them
	const FSlateNoResource None;
	const FCheckBoxStyle Tab = FCheckBoxStyle()
		.SetCheckBoxType(ESlateCheckBoxType::ToggleButton)
		.SetUncheckedImage(None)
		.SetUncheckedHoveredImage(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.06f)))
		.SetUncheckedPressedImage(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.10f)))
		.SetCheckedImage(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.09f)))
		.SetCheckedHoveredImage(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.12f)))
		.SetCheckedPressedImage(FSlateBoxBrush(Png(TEXT("Shapes/RoundBox")), Round, FLinearColor(1.0f, 1.0f, 1.0f, 0.12f)))
		.SetPadding(FMargin(10.0f, 6.0f, 10.0f, 6.0f));
	S.Set("TT.Tab", Tab);
	S.Set("TT.TabBar", new FSlateColorBrush(Accent()));

	// text
	const FTextBlockStyle Normal = FCoreStyle::Get().GetWidgetStyle<FTextBlockStyle>("NormalText");
	S.Set("TT.Text.Title", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Bold", 14)).SetColorAndOpacity(FSlateColor(TextMain())));
	S.Set("TT.Text.Subtitle", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Regular", 9)).SetColorAndOpacity(FSlateColor(TextDim())));
	S.Set("TT.Text.Step", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Bold", 10)).SetColorAndOpacity(FSlateColor(TextMain())));
	S.Set("TT.Text.Badge", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Bold", 9)).SetColorAndOpacity(FSlateColor(FLinearColor::White)));
	S.Set("TT.Text.Body", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Regular", 9)).SetColorAndOpacity(FSlateColor(TextMain())));
	S.Set("TT.Text.Dim", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Regular", 9)).SetColorAndOpacity(FSlateColor(TextDim())));
	S.Set("TT.Text.Button", FTextBlockStyle(Normal).SetFont(FCoreStyle::GetDefaultFontStyle("Bold", 9)).SetColorAndOpacity(FSlateColor(FLinearColor::White)));

	FSlateStyleRegistry::RegisterSlateStyle(*GStyle);
}

void FTerrainToolStyle::Shutdown()
{
	if (GStyle.IsValid())
	{
		FSlateStyleRegistry::UnRegisterSlateStyle(*GStyle);
		GStyle.Reset();
	}
}

const ISlateStyle& FTerrainToolStyle::Get()
{
	if (!GStyle.IsValid())
	{
		Initialize();
	}
	return *GStyle;
}

TSharedRef<SWidget> FTerrainToolStyle::MakeHeader()
{
	const ISlateStyle& S = Get();
	return SNew(SBorder).BorderImage(S.GetBrush("TT.Header")).Padding(FMargin(14.0f, 12.0f))
	[
		SNew(SHorizontalBox)
		+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, 12, 0)
		[
			SNew(SBox).WidthOverride(40).HeightOverride(40)[SNew(SImage).Image(S.GetBrush("TerrainTool.Logo"))]
		]
		+ SHorizontalBox::Slot().FillWidth(1.0f).VAlign(VAlign_Center)
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight()[SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Title")).Text(LOCTEXT("Title", "Terrain Tool Studio"))]
			+ SVerticalBox::Slot().AutoHeight().Padding(0, 2, 0, 0)[SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Subtitle")).Text(LOCTEXT("Subtitle", "Bring landscapes, foliage and meshes from your exports into this level"))]
		]
		+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
		[
			SNew(SBorder).BorderImage(S.GetBrush("TT.Status")).Padding(FMargin(8.0f, 3.0f))
			[
				SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Dim")).Text(LOCTEXT("Version", "v1.1"))
			]
		]
	];
}

TSharedRef<SWidget> FTerrainToolStyle::MakeStep(int32 Number, const FText& Title, const FText& Tip)
{
	const ISlateStyle& S = Get();
	return SNew(SHorizontalBox).ToolTipText(Tip)
		+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, 8, 0)
		[
			SNew(SBox).WidthOverride(20).HeightOverride(20)
			[
				SNew(SBorder).BorderImage(S.GetBrush("TT.Badge")).Padding(0).HAlign(HAlign_Center).VAlign(VAlign_Center)
				[
					SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Badge")).Text(FText::AsNumber(Number))
				]
			]
		]
		+ SHorizontalBox::Slot().FillWidth(1.0f).VAlign(VAlign_Center)
		[
			SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Step")).Text(Title).AutoWrapText(true)
		]
		+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(6, 0, 0, 0)
		[
			SNew(SImage).Image(S.GetBrush("TT.Icon.Help")).ColorAndOpacity(FSlateColor(TextDim())).Visibility(Tip.IsEmpty() ? EVisibility::Collapsed : EVisibility::Visible)
		];
}

TSharedRef<SWidget> FTerrainToolStyle::MakeCard(const TSharedRef<SWidget>& Content)
{
	return SNew(SBorder).BorderImage(Get().GetBrush("TT.Card")).Padding(FMargin(12.0f, 10.0f))[Content];
}

TSharedRef<SWidget> FTerrainToolStyle::MakeStatus(const TAttribute<FText>& Text)
{
	const ISlateStyle& S = Get();
	// the colour follows what the message says: a problem in amber, a finished job in green
	auto Tone = [Text]() -> FSlateColor
	{
		const FString T = Text.Get().ToString();
		if (T.IsEmpty()) return FSlateColor(TextDim());
		if (T.Contains(TEXT("not ")) || T.Contains(TEXT("No ")) || T.Contains(TEXT("fail")) || T.Contains(TEXT("Could")) || T.Contains(TEXT("error")) || T.Contains(TEXT("Pick ")) || T.Contains(TEXT("Choose "))) return FSlateColor(Warn());
		if (T.Contains(TEXT("Done")) || T.Contains(TEXT("Imported")) || T.Contains(TEXT("Painted")) || T.Contains(TEXT("Placed")) || T.Contains(TEXT("placed"))) return FSlateColor(Good());
		return FSlateColor(TextDim());
	};
	return SNew(SBorder).BorderImage(S.GetBrush("TT.Status")).Padding(FMargin(10.0f, 7.0f))
		.Visibility_Lambda([Text]() { return Text.Get().IsEmpty() ? EVisibility::Collapsed : EVisibility::Visible; })
	[
		SNew(SHorizontalBox)
		+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Top).Padding(0, 1, 8, 0)
		[
			SNew(SBox).WidthOverride(4).HeightOverride(14)[SNew(SBorder).BorderImage(S.GetBrush("TT.TabBar")).BorderBackgroundColor_Lambda(Tone)]
		]
		+ SHorizontalBox::Slot().FillWidth(1.0f)
		[
			SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Body")).AutoWrapText(true).Text(Text).ColorAndOpacity_Lambda(Tone)
		]
	];
}

TSharedRef<SButton> FTerrainToolStyle::MakeButton(FName Icon, const FText& Label, const FText& Tip, bool bPrimary, const FOnClicked& OnClicked)
{
	const ISlateStyle& S = Get();
	TSharedRef<SHorizontalBox> Row = SNew(SHorizontalBox);
	if (!Icon.IsNone())
	{
		Row->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, 6, 0)
		[
			SNew(SImage).Image(S.GetBrush(*FString::Printf(TEXT("TT.Icon.%s"), *Icon.ToString()))).ColorAndOpacity(FSlateColor(FLinearColor::White))
		];
	}
	Row->AddSlot().AutoWidth().VAlign(VAlign_Center)
	[
		SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Button")).Text(Label)
	];
	return SNew(SButton)
		.ButtonStyle(&S.GetWidgetStyle<FButtonStyle>(bPrimary ? "TT.Button.Primary" : "TT.Button"))
		.ToolTipText(Tip)
		.HAlign(HAlign_Center)
		.VAlign(VAlign_Center)
		.OnClicked(OnClicked)
		[Row];
}

TSharedRef<SWidget> FTerrainToolStyle::MakeTab(FName Icon, const FText& Label, const FText& Tip, int32 Index, TFunction<int32()> Active, TFunction<void(int32)> Select)
{
	const ISlateStyle& S = Get();
	auto Colour = [Active, Index]() { return FSlateColor(Active() == Index ? TextMain() : TextDim()); };
	return SNew(SVerticalBox)
		+ SVerticalBox::Slot().AutoHeight()
		[
			SNew(SCheckBox)
			.Style(&S.GetWidgetStyle<FCheckBoxStyle>("TT.Tab"))
			.ToolTipText(Tip)
			.IsChecked_Lambda([Active, Index]() { return Active() == Index ? ECheckBoxState::Checked : ECheckBoxState::Unchecked; })
			.OnCheckStateChanged_Lambda([Select, Index](ECheckBoxState) { Select(Index); })
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, 6, 0)
				[
					SNew(SImage).Image(S.GetBrush(*FString::Printf(TEXT("TT.Icon.%s"), *Icon.ToString()))).ColorAndOpacity_Lambda(Colour)
				]
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
				[
					SNew(STextBlock).TextStyle(&S.GetWidgetStyle<FTextBlockStyle>("TT.Text.Step")).Text(Label).ColorAndOpacity_Lambda(Colour)
				]
			]
		]
		+ SVerticalBox::Slot().AutoHeight().Padding(6, 3, 6, 0)
		[
			SNew(SBox).HeightOverride(2)
			[
				SNew(SImage).Image(S.GetBrush("TT.TabBar")).Visibility_Lambda([Active, Index]() { return Active() == Index ? EVisibility::Visible : EVisibility::Hidden; })
			]
		];
}

#undef LOCTEXT_NAMESPACE

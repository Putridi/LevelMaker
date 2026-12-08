#pragma once

#include "CoreMinimal.h"
#include "Styling/ISlateStyle.h"
#include "Styling/SlateTypes.h"
#include "Widgets/SWidget.h"
#include "Widgets/Input/SButton.h"

/**
 * The look of the Terrain Tool window: logo, icons, colours, fonts, and a few ready-made pieces
 * (header, step titles, cards, buttons, status line) so every tab looks the same.
 * Only uses Slate core classes and PNG brushes, so it builds on UE 4.26 to UE 5.x alike.
 */
class FTerrainToolStyle
{
public:
	static void Initialize();
	static void Shutdown();
	static const ISlateStyle& Get();
	static FName GetStyleSetName();

	// colours
	static FLinearColor Accent();       // blue, as the logo
	static FLinearColor AccentHover();
	static FLinearColor Panel();        // window background
	static FLinearColor Card();         // a group of settings
	static FLinearColor Header();
	static FLinearColor TextMain();
	static FLinearColor TextDim();
	static FLinearColor Good();
	static FLinearColor Warn();

	// pieces
	static TSharedRef<SWidget> MakeHeader();
	static TSharedRef<SWidget> MakeStep(int32 Number, const FText& Title, const FText& Tip);
	static TSharedRef<SWidget> MakeCard(const TSharedRef<SWidget>& Content);
	static TSharedRef<SWidget> MakeStatus(const TAttribute<FText>& Text);
	static TSharedRef<SButton> MakeButton(FName Icon, const FText& Label, const FText& Tip, bool bPrimary, const FOnClicked& OnClicked);
	static TSharedRef<SWidget> MakeTab(FName Icon, const FText& Label, const FText& Tip, int32 Index, TFunction<int32()> Active, TFunction<void(int32)> Select);
};

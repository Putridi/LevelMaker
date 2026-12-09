; Uninstalling takes the Unreal plugins we put into engines and projects out again.
; Not on an update (the updater runs the old uninstaller silently first), so the plugin stays through updates.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    ExecWait '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --remove-plugins'
  ${endIf}
!macroend

f=kwinrulesrc
id=qutm-keep-above

set_key() { kwriteconfig6 --file "$f" --group "$id" --key "$1" "$2"; }

set_key Description "Qutm Rule - Keep above other windows"
# Regex: the class is "qutm Qutm" under XWayland and "qutm qutm" under Wayland.
set_key wmclass "^qutm [Qq]utm$"
set_key wmclassmatch 3
set_key wmclasscomplete true
set_key above true
set_key aboverule 2
set_key layer overlay
set_key layerrule 2
# Wayland ignores the window's skipTaskbar hint, so force it here.
set_key skiptaskbar true
set_key skiptaskbarrule 2
set_key skippager true
set_key skippagerrule 2

rules=$(kreadconfig6 --file "$f" --group General --key rules)
[[ ",$rules," == *",$id,"* ]] || rules="${rules:+$rules,}$id"
kwriteconfig6 --file "$f" --group General --key rules "$rules"
kwriteconfig6 --file "$f" --group General --key count "$(awk -F, '{print NF}' <<<"$rules")"

dbus-send --session --type=method_call --dest=org.kde.KWin /KWin org.kde.KWin.reconfigure

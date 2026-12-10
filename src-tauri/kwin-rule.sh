f=kwinrulesrc
id=qutm-keep-above

set_key() { kwriteconfig6 --file "$f" --group "$id" --key "$1" "$2"; }

set_key Description "Qutm Rule - Keep above other windows"
set_key wmclass "qutm qutm"
set_key wmclassmatch 1
set_key wmclasscomplete true
set_key above true
set_key aboverule 2
set_key layer overlay
set_key layerrule 2

rules=$(kreadconfig6 --file "$f" --group General --key rules)
[[ ",$rules," == *",$id,"* ]] || rules="${rules:+$rules,}$id"
kwriteconfig6 --file "$f" --group General --key rules "$rules"
kwriteconfig6 --file "$f" --group General --key count "$(awk -F, '{print NF}' <<<"$rules")"

dbus-send --session --type=method_call --dest=org.kde.KWin /KWin org.kde.KWin.reconfigure

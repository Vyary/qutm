use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use serde::Serialize;
use std::process::Command;
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::AppHandle;
use tauri::{Emitter, PhysicalSize, WebviewWindow, Window};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_log::log::{info, warn};
use tokio::fs::File;
use tokio::io::{AsyncBufReadExt, AsyncSeekExt, BufReader, SeekFrom};

// ---------------------------------------------------------------------------
// tail_file: track Client.txt and emit signals
// ---------------------------------------------------------------------------

#[derive(Clone, Serialize)]
struct AreaInfo {
    level: u32,
    code: String,
}

fn parse_area(line: &str) -> Option<AreaInfo> {
    let rest = line.split_once("Generating level ")?.1;
    let (level, rest) = rest.split_once(" area \"")?;
    let code = rest.split_once('"')?.0;

    if code.is_empty() {
        return None;
    }

    Some(AreaInfo {
        level: level.parse().ok()?,
        code: code.to_string(),
    })
}

#[derive(Clone, Serialize)]
struct LevelUp {
    name: String,
    class: String,
    level: u32,
}

fn parse_level_up(line: &str) -> Option<LevelUp> {
    let (before, after) = line.split_once(" is now level ")?;
    let who = before.rsplit_once(": ")?.1; // "Name (Class)"
    let (name, class) = who.split_once(" (")?;
    let class = class.strip_suffix(')')?;
    let level = after.split_whitespace().next()?.parse().ok()?;

    Some(LevelUp {
        name: name.to_string(),
        class: class.to_string(),
        level,
    })
}

#[derive(Clone, Serialize)]
struct OverlayFocus {
    show: bool,
    source: String,
}

fn parse_overlay(line: &str) -> Option<OverlayFocus> {
    if line.contains("[STARTUP] Loading Start") {
        Some(OverlayFocus {
            show: true,
            source: "start".to_string(),
        })
    } else if line.contains("[WINDOW] Gained focus") {
        Some(OverlayFocus {
            show: true,
            source: "gained".to_string(),
        })
    } else if line.contains("Set Source") && !line.contains("unknown") {
        Some(OverlayFocus {
            show: true,
            source: "menuClosed".to_string(),
        })
    } else if line.contains("[WINDOW] Lost focus") {
        Some(OverlayFocus {
            show: false,
            source: "lost".to_string(),
        })
    } else if line.contains("Closing game gracefully") {
        Some(OverlayFocus {
            show: false,
            source: "close".to_string(),
        })
    } else if line.contains("Set Source [(unknown)]") {
        Some(OverlayFocus {
            show: false,
            source: "menu".to_string(),
        })
    } else {
        None
    }
}

fn parse_quote(line: &str) -> Option<&str> {
    let quote = line.trim_end().rsplit_once(": ")?.1;
    (!quote.is_empty()).then_some(quote)
}

#[tauri::command]
async fn tail_file(window: Window, file_path: String) -> Result<(), String> {
    let mut reader = BufReader::new(File::open(&file_path).await.map_err(|e| e.to_string())?);
    reader
        .seek(SeekFrom::End(0))
        .await
        .map_err(|e| e.to_string())?;

    let mut line = String::new();
    loop {
        let n = reader
            .read_line(&mut line)
            .await
            .map_err(|e| e.to_string())?;

        // EOF or a half-written line: wait, then keep appending to `line`.
        if n == 0 || !line.ends_with('\n') {
            tokio::time::sleep(Duration::from_millis(50)).await;
            continue;
        }

        if let Some(show) = parse_overlay(&line) {
            let _ = window.emit("show-overlay", show);
        } else if let Some(level_up) = parse_level_up(&line) {
            let _ = window.emit("character-level-up", level_up);
        } else if let Some(area) = parse_area(&line) {
            let _ = window.emit("area-entered", area);
        } else if let Some(quote) = parse_quote(&line) {
            let _ = window.emit("log-quote", quote);
        }

        line.clear();
    }
}

// ---------------------------------------------------------------------------
// os_copy: auto-tuning copy
// ---------------------------------------------------------------------------

#[cfg(target_os = "macos")]
const MODIFIER: Key = Key::Meta;
#[cfg(not(target_os = "macos"))]
const MODIFIER: Key = Key::Control;

#[cfg(target_os = "macos")]
const C_KEY: Key = Key::Other(8); // kVK_ANSI_C
#[cfg(target_os = "windows")]
const C_KEY: Key = Key::Other(0x43); // VK_C
#[cfg(not(any(target_os = "macos", target_os = "windows")))]
const C_KEY: Key = Key::Unicode('c');

const PRE_DELAY: Duration = Duration::from_millis(50);
const MID_DELAY: Duration = Duration::from_millis(50);
const COPY_TIMEOUT: Duration = Duration::from_millis(500);

static COPY_LOCK: std::sync::Mutex<()> = std::sync::Mutex::new(());

fn ms(d: Duration) -> f64 {
    d.as_secs_f64() * 1000.0
}

fn send_copy(enigo: &mut Enigo) -> Result<(), String> {
    let _ = enigo.key(Key::Shift, Direction::Release);
    let _ = enigo.key(Key::Alt, Direction::Release);

    enigo
        .key(MODIFIER, Direction::Press)
        .map_err(|e| e.to_string())?;
    thread::sleep(PRE_DELAY);

    let pressed_c = (|| {
        enigo.key(C_KEY, Direction::Press)?;
        thread::sleep(MID_DELAY);
        enigo.key(C_KEY, Direction::Release)
    })();

    let released = enigo.key(MODIFIER, Direction::Release);

    pressed_c.map_err(|e| e.to_string())?;
    released.map_err(|e| e.to_string())
}

fn wait_for_copy(app: &AppHandle, sentinel: &str, timeout: Duration) -> Option<(String, Duration)> {
    let start = Instant::now();
    let mut poll = Duration::from_millis(5);

    while start.elapsed() < timeout {
        if let Ok(text) = app.clipboard().read_text() {
            if !text.is_empty() && text != sentinel {
                return Some((text, start.elapsed()));
            }
        }
        thread::sleep(poll);
        poll = (poll * 2).min(Duration::from_millis(40));
    }
    None
}

#[tauri::command(async)]
fn os_copy(app: AppHandle) -> Result<String, String> {
    let _guard = match COPY_LOCK.try_lock() {
        Ok(guard) => guard,
        Err(std::sync::TryLockError::Poisoned(p)) => p.into_inner(),
        Err(std::sync::TryLockError::WouldBlock) => {
            return Err("Copy already in progress".into());
        }
    };

    let total_start = Instant::now();
    let mut enigo = Enigo::new(&Settings::default()).map_err(|e| e.to_string())?;
    let clipboard = app.clipboard();

    let original = clipboard.read_text().ok();
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let sentinel = format!("__os_copy_sentinel_{nanos}__");

    clipboard
        .write_text(sentinel.clone())
        .map_err(|e| e.to_string())?;

    info!("os_copy: sending copy");
    let result = send_copy(&mut enigo).and_then(|_| {
        wait_for_copy(&app, &sentinel, COPY_TIMEOUT).ok_or_else(|| {
            "Copy didn't register (nothing selected, or the app is too slow)".to_string()
        })
    });

    let restored = match original {
        Some(orig) => clipboard.write_text(orig),
        None => clipboard.clear(),
    };
    if let Err(e) = restored {
        warn!("os_copy: clipboard restore failed: {e}");
    }

    match result {
        Ok((text, waited)) => {
            info!(
                "os_copy: ok | clipboard changed after {:.1}ms | total {:.1}ms",
                ms(waited),
                ms(total_start.elapsed())
            );
            Ok(text)
        }
        Err(e) => {
            warn!("os_copy: {e}, total {:.1}ms", ms(total_start.elapsed()));
            Err(e)
        }
    }
}

// ---------------------------------------------------------------------------
// alt_tab: automate alt+tab
// ---------------------------------------------------------------------------

#[tauri::command]
async fn alt_tab() -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(|| -> Result<(), String> {
        let mut enigo = Enigo::new(&Settings::default()).map_err(|e| e.to_string())?;

        #[cfg(target_os = "macos")]
        let modifier = Key::Meta; // Cmd
        #[cfg(not(target_os = "macos"))]
        let modifier = Key::Alt;

        let err = |e: enigo::InputError| e.to_string();

        enigo.key(modifier, Direction::Press).map_err(err)?;

        let result = enigo.key(Key::Tab, Direction::Click).map_err(err);

        thread::sleep(Duration::from_millis(5));
        let _ = enigo.key(modifier, Direction::Release);

        result
    })
    .await
    .map_err(|e| e.to_string())?
}

// ---------------------------------------------------------------------------
// cover_monitor: stretch the overlay over the game without losing "on top"
// ---------------------------------------------------------------------------

fn is_x11() -> bool {
    cfg!(target_os = "linux") && std::env::var("XDG_SESSION_TYPE").is_ok_and(|t| t == "x11")
}

// Muffin (Cinnamon) and Mutter ignore "always on top" for maximized windows, so
// on X11 the window is sized by hand instead. They also make a window of exactly
// the monitor's size fullscreen, which hides the panel: hence one pixel less.
#[tauri::command]
fn cover_monitor(window: WebviewWindow) -> Result<(), String> {
    let err = |e: tauri::Error| e.to_string();
    let monitor = if is_x11() {
        window.current_monitor().map_err(err)?
    } else {
        None
    };
    let Some(monitor) = monitor else {
        return window.maximize().map_err(err);
    };

    let size = PhysicalSize::new(monitor.size().width, monitor.size().height - 1);
    window.set_position(*monitor.position()).map_err(err)?;
    window.set_size(size).map_err(err)
}

// ---------------------------------------------------------------------------
// apply kwin rule for Arch so they overlay is on top
// ---------------------------------------------------------------------------

const SCRIPT: &str = include_str!("../kwin-rule.sh");

fn is_kde_wayland() -> bool {
    let var = |k: &str| std::env::var(k).unwrap_or_default();
    var("XDG_CURRENT_DESKTOP").split(':').any(|d| d == "KDE")
        && var("XDG_SESSION_TYPE") == "wayland"
}

// The AppImage puts its bundled libraries on LD_LIBRARY_PATH, which breaks
// system tools like dbus-send.
fn system_command(program: &str) -> Command {
    let mut command = Command::new(program);
    command.env_remove("LD_LIBRARY_PATH");
    command
}

fn rule_installed() -> bool {
    system_command("kreadconfig6")
        .args([
            "--file",
            "kwinrulesrc",
            "--group",
            "qutm-keep-above",
            "--key",
            "layer",
        ])
        .output()
        .map(|o| o.stdout.starts_with(b"overlay"))
        .unwrap_or(false)
}

#[tauri::command]
fn should_offer_kwin_rule() -> bool {
    is_kde_wayland() && !rule_installed()
}

#[tauri::command]
fn install_kwin_rule() -> Result<(), String> {
    let out = system_command("bash")
        .args(["-euc", SCRIPT])
        .output()
        .map_err(|e| e.to_string())?;
    if out.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&out.stderr).into_owned())
    }
}

// ---------------------------------------------------------------------------

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|_| {
            if let Ok(duration) = SystemTime::now().duration_since(UNIX_EPOCH) {
                info!("tauri start: {}", duration.as_millis());
            }
            Ok(())
        })
        .plugin(tauri_plugin_single_instance::init(|_app, _args, _cwd| {}))
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(tauri_plugin_log::log::LevelFilter::Info)
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            tail_file,
            os_copy,
            alt_tab,
            cover_monitor,
            should_offer_kwin_rule,
            install_kwin_rule
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

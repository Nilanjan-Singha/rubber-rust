use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use tauri::Manager;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VaultInfo {
    pub vault_path: String,
    pub export_dir: String,
    pub is_desktop: bool,
}

fn vault_file_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app data dir: {e}"))?;
    Ok(dir.join("rubber-vault.json"))
}

fn export_dir_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .download_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|e| format!("Failed to resolve export dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create export dir: {e}"))?;
    Ok(dir)
}

#[tauri::command]
fn get_vault_info(app: tauri::AppHandle) -> Result<VaultInfo, String> {
    let vp = vault_file_path(&app)?;
    let ed = export_dir_path(&app)?;
    Ok(VaultInfo {
        vault_path: vp.to_string_lossy().to_string(),
        export_dir: ed.to_string_lossy().to_string(),
        is_desktop: true,
    })
}

#[tauri::command]
fn load_vault(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = vault_file_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Failed to read vault: {e}"))?;
    Ok(Some(raw))
}

#[tauri::command]
fn save_vault(app: tauri::AppHandle, payload: String) -> Result<(), String> {
    let path = vault_file_path(&app)?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, payload.as_bytes()).map_err(|e| format!("Failed to write temp vault: {e}"))?;
    fs::rename(&tmp, &path).map_err(|e| format!("Failed to finalize vault write: {e}"))?;
    Ok(())
}

#[tauri::command]
fn export_text_file(
    app: tauri::AppHandle,
    filename: String,
    content: String,
) -> Result<String, String> {
    let safe_name = PathBuf::from(&filename)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "export.txt".to_string());
    let dest = export_dir_path(&app)?.join(safe_name);
    fs::write(&dest, content.as_bytes()).map_err(|e| format!("Failed to export file: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
fn export_binary_file(
    app: tauri::AppHandle,
    filename: String,
    bytes: Vec<u8>,
) -> Result<String, String> {
    let safe_name = PathBuf::from(&filename)
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "export.png".to_string());
    let dest = export_dir_path(&app)?.join(safe_name);
    fs::write(&dest, &bytes).map_err(|e| format!("Failed to export binary file: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

#[tauri::command]
fn show_main_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.show().map_err(|e| format!("Failed to show main window: {e}"))?;
        let _ = win.set_focus();
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_vault_info,
            load_vault,
            save_vault,
            export_text_file,
            export_binary_file,
            show_main_window,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Rubber Tauri application");
}

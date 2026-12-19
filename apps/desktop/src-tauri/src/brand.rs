//! Product names used by the shell (D-31). Rename together with `backend/app/core/brand.py`,
//! `packages/shared/src/brand.ts` and `tauri.conf.json` (`productName`, `identifier`); the full list:
//! `python backend/scripts/brand_places.py` (SPEC-P7.4).

/// Shown to people: menus and error messages.
pub const DISPLAY_NAME: &str = "AtomCrew";
/// Prefix of the backend's environment variables (`ATOMCREW_MODE`, `ATOMCREW_SIDECAR`; older prefixes: brand.py).
pub const ENV_PREFIX: &str = "ATOMCREW";
/// The backend CLI on PATH (development, `pip install -e backend`).
pub const CLI_NAME: &str = "atomcrew";
/// The frozen backend shipped next to the shell executable (P1.4).
pub const SIDECAR_NAME: &str = "atomcrewd";

/// `MODE` -> `ATOMCREW_MODE`.
pub fn env_name(suffix: &str) -> String {
    format!("{ENV_PREFIX}_{suffix}")
}

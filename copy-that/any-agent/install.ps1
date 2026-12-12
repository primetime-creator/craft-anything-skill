# Copy That "any-agent" bootstrap (Windows).
# Copies the copy-that skill into every known host skill directory. No host is
# started or modified beyond the skill folder; nothing else is installed.
$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$src = Join-Path $repo "copy-that"
if (-not (Test-Path (Join-Path $src "SKILL.md"))) {
  Write-Error "copy-that\SKILL.md not found next to this script"
}

foreach ($h in @(".claude", ".qoder", ".agents", ".codex", ".cursor")) {
  $skillsDir = Join-Path $HOME "$h\skills"
  $dst = Join-Path $skillsDir "copy-that"
  New-Item -ItemType Directory -Force -Path $skillsDir | Out-Null
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Path $src -Destination $dst -Recurse -Force
  Write-Host "installed: $dst"
}
Write-Host "Done. Restart/reconnect your AI host so it picks up the copy-that skill."

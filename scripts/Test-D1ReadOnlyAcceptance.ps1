$ErrorActionPreference='Stop'
$oldToken=$env:CLOUDFLARE_API_TOKEN
$oldAccount=$env:CLOUDFLARE_ACCOUNT_ID
try {
 Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
 Remove-Item Env:CLOUDFLARE_ACCOUNT_ID -ErrorAction SilentlyContinue
 $rejected=$false
 try { & (Join-Path $PSScriptRoot 'Invoke-D1ReadOnlyAcceptance.ps1') -Selection 'missing.json' -OutputDirectory 'missing' } catch { if ($_.Exception.Message -notmatch 'Existing read-only credentials required') { throw }; $rejected=$true }
 if (-not $rejected) { throw 'Missing credentials accepted' }
 Write-Output 'PASS missing credentials rejected before scan'
} finally { $env:CLOUDFLARE_API_TOKEN=$oldToken; $env:CLOUDFLARE_ACCOUNT_ID=$oldAccount }

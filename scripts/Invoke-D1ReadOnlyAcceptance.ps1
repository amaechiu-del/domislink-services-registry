param([Parameter(Mandatory=$true)][string]$Selection,[Parameter(Mandatory=$true)][string]$OutputDirectory)
$ErrorActionPreference='Stop'
if (-not $env:CLOUDFLARE_API_TOKEN -or -not $env:CLOUDFLARE_ACCOUNT_ID) { throw 'Existing read-only credentials required' }
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dir=(Resolve-Path -LiteralPath $OutputDirectory).Path
$selectionPath=(Resolve-Path -LiteralPath $Selection).Path
if ($dir.StartsWith($root,[StringComparison]::OrdinalIgnoreCase) -or $selectionPath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)) { throw 'Use private paths outside repository' }
$target=Join-Path $dir ('d1-scan-'+[Guid]::NewGuid().ToString('N')+'.json')
$result=& node (Join-Path $PSScriptRoot 'd1-inventory-cli.mjs') --account-scan $selectionPath
if ($LASTEXITCODE -ne 0) { throw 'Read-only scan failed' }
$parsed=($result -join "`n") | ConvertFrom-Json
if ($parsed.executionAuthorized -ne $false -or $parsed.accountCoverageComplete -ne $false) { throw 'Unexpected readiness state' }
$stream=[IO.File]::Open($target,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try { $bytes=[Text.UTF8Encoding]::new($false).GetBytes(($result -join "`n")); $stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }
Write-Output 'Private scan saved locally; no infrastructure changes authorized.'

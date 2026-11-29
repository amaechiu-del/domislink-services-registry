$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dir=Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $dir | Out-Null
try {
 if ($env:OS -ne 'Windows_NT') { & chmod 700 $dir; if ($LASTEXITCODE -ne 0) { throw 'chmod failed' } }
 $report='{"executionAuthorized":false,"accountCoverageComplete":false}'
 $report | & node (Join-Path $PSScriptRoot 'd1-private-export.mjs') $dir $root
 if ($LASTEXITCODE -ne 0) { throw 'Export failed' }
 $files=@(Get-ChildItem -LiteralPath $dir -Filter '*.json')
 if ($files.Count -ne 1) { throw 'Expected one report' }
 $parsed=Get-Content -LiteralPath $files[0].FullName -Raw | ConvertFrom-Json
 if ($parsed.executionAuthorized -ne $false) { throw 'Unexpected report' }
 $report | & node (Join-Path $PSScriptRoot 'd1-private-export.mjs') $root $root
 if ($LASTEXITCODE -eq 0) { throw 'Repository export accepted' }
 $global:LASTEXITCODE=0
 Write-Output 'PASS private export and repository rejection'
} finally { Remove-Item -LiteralPath $dir -Recurse -Force }

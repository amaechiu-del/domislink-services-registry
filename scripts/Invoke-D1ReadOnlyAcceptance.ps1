param([Parameter(Mandatory=$true)][string]$Selection,[Parameter(Mandatory=$true)][string]$OutputDirectory)
$ErrorActionPreference='Stop'
if (-not $env:CLOUDFLARE_API_TOKEN -or -not $env:CLOUDFLARE_ACCOUNT_ID) { throw 'Existing read-only credentials required' }
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dir=(Resolve-Path -LiteralPath $OutputDirectory).Path
$selectionPath=(Resolve-Path -LiteralPath $Selection).Path
if ($dir.StartsWith($root,[StringComparison]::OrdinalIgnoreCase) -or $selectionPath.StartsWith($root,[StringComparison]::OrdinalIgnoreCase)) { throw 'Use private paths outside repository' }
if ($env:OS -eq 'Windows_NT') {
 $acl=Get-Acl -LiteralPath $dir
 $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
 $allowed=@($sid,'S-1-5-18','S-1-5-32-544')
 if (-not $acl.AreAccessRulesProtected) { throw 'Private directory must disable inherited ACLs' }
 foreach ($rule in $acl.Access) {
  if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin $allowed) { throw 'Unexpected directory ACL principal' }
 }
}
$result=& node (Join-Path $PSScriptRoot 'd1-inventory-cli.mjs') --account-scan $selectionPath
if ($LASTEXITCODE -ne 0) { throw 'Read-only scan failed' }
$parsed=($result -join "`n") | ConvertFrom-Json
if ($parsed.executionAuthorized -ne $false -or $parsed.accountCoverageComplete -ne $false) { throw 'Unexpected readiness state' }
($result -join "`n") | & node (Join-Path $PSScriptRoot 'd1-private-export.mjs') $dir $root
if ($LASTEXITCODE -ne 0) { throw 'Private export refused' }
Write-Output 'Private scan saved locally; no infrastructure changes authorized.'

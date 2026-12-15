# Publishes the ORASCRIBE site and release assets to GitHub.
#
# Usage:
#   $env:GH_TOKEN = "<token with repo + pages scope for the ORASCRIBE org>"
#   powershell -ExecutionPolicy Bypass -File publish.ps1
#
# What it does, in order:
#   1. creates ORASCRIBE/orascribe.github.io if it does not exist
#   2. pushes the current branch to main
#   3. enables GitHub Pages from the repository root
#   4. creates the release and uploads the installer, the portable zip and SHA256SUMS.txt
#
# The token is read from the environment only. It is never printed, never written to a
# file, and never stored in the repository's git config.

param(
    [string]$Org = "ORASCRIBE",
    [string]$Repo = "orascribe.github.io",
    [string]$Tag = "v1.0.0",
    [string]$ReleaseName = "ORASCRIBE 1.0.0",
    [string]$ReleaseDir = (Join-Path (Split-Path -Parent $PSScriptRoot) "cadence\release"),
    [string]$SiteUrl = "https://orascribe.github.io",
    [switch]$SkipSite,
    [switch]$SkipRelease
)

$ErrorActionPreference = "Stop"

# The token comes from GH_TOKEN, or from a local .token file that is never committed.
# A .token file is removed as soon as the publish run ends, whether it succeeded or not.
$tokenFile = Join-Path $PSScriptRoot ".token"
$tokenFromFile = $false
$token = $env:GH_TOKEN
if ([string]::IsNullOrWhiteSpace($token) -and (Test-Path $tokenFile)) {
    $token = (Get-Content $tokenFile -Raw).Trim()
    $tokenFromFile = $true
}
if ([string]::IsNullOrWhiteSpace($token)) {
    Write-Error "No token. Set `$env:GH_TOKEN, or save the token in .token beside this script (it is ignored by git and deleted after the run)."
    exit 1
}

try {

$failure = $null
$api = "https://api.github.com"
$headers = @{
    Authorization          = "Bearer $token"
    Accept                 = "application/vnd.github+json"
    "X-GitHub-Api-Version" = "2022-11-28"
    "User-Agent"           = "orascribe-publish"
}

function Mask([string]$text) {
    if (-not $text) { return $text }
    return ($text -replace [regex]::Escape($token), "***")
}

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        $Body
    )
    $args = @{
        Method  = $Method
        Uri     = "$api$Path"
        Headers = $headers
        TimeoutSec = 120
    }
    if ($null -ne $Body) {
        $args.Body = ($Body | ConvertTo-Json -Depth 6)
        $args.ContentType = "application/json"
    }
    try {
        return Invoke-RestMethod @args
    } catch {
        $detail = $_.ErrorDetails.Message
        throw ("GitHub API $Method $Path failed: " + (Mask "$($_.Exception.Message) $detail"))
    }
}

function Test-Repo {
    try {
        $null = Invoke-Api -Method GET -Path "/repos/$Org/$Repo"
        return $true
    } catch {
        return $false
    }
}

# ---------------------------------------------------------------- repository
if (-not (Test-Repo)) {
    Write-Output "creating $Org/$Repo"
    $null = Invoke-Api -Method POST -Path "/orgs/$Org/repos" -Body @{
        name        = $Repo
        description = "ORASCRIBE - a native Windows transcript studio. Local models, word-level timing, twelve export formats."
        homepage    = $SiteUrl
        private     = $false
        has_issues  = $true
        has_wiki    = $false
        has_projects = $false
    }
} else {
    Write-Output "$Org/$Repo already exists"
}

# ---------------------------------------------------------------- git push
if (-not $SkipSite) {
    Push-Location $PSScriptRoot
    try {
        if (-not (Test-Path ".git")) {
            & git init -q -b main
        }
        & git add -A
        $dirty = & git status --porcelain
        if ($dirty) {
            & git -c user.name="ORASCRIBE" -c user.email="orascribe@users.noreply.github.com" commit -q -m "ORASCRIBE site"
        }
        $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
        if ($branch -ne "main") {
            & git branch -M main
        }
        # Push without putting the token in the URL or on the process command line.
        # Git reads this one-off header from its environment-backed config.
        $basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("x-access-token:$token"))
        $oldCount = $env:GIT_CONFIG_COUNT
        $oldKey = $env:GIT_CONFIG_KEY_0
        $oldValue = $env:GIT_CONFIG_VALUE_0
        $oldEap = $ErrorActionPreference
        try {
            $env:GIT_CONFIG_COUNT = "1"
            $env:GIT_CONFIG_KEY_0 = "http.https://github.com/.extraheader"
            $env:GIT_CONFIG_VALUE_0 = "Authorization: Basic $basic"
            # git writes its normal progress to stderr; Stop would turn that into a failure.
            $ErrorActionPreference = "Continue"
            $push = & git -c credential.helper= push "https://github.com/$Org/$Repo.git" "main:main" 2>&1
            $pushExit = $LASTEXITCODE
            $ErrorActionPreference = $oldEap
            if ($pushExit -ne 0) {
                throw ("git push failed: " + (Mask ($push | Out-String)))
            }
        } finally {
            $ErrorActionPreference = $oldEap
            $env:GIT_CONFIG_COUNT = $oldCount
            $env:GIT_CONFIG_KEY_0 = $oldKey
            $env:GIT_CONFIG_VALUE_0 = $oldValue
        }
        Write-Output "pushed main"
    } finally {
        Pop-Location
    }

    # ------------------------------------------------------------ pages
    try {
        $pages = Invoke-Api -Method GET -Path "/repos/$Org/$Repo/pages"
        if ($pages.source.branch -ne "main" -or $pages.source.path -ne "/") {
            $null = Invoke-Api -Method PUT -Path "/repos/$Org/$Repo/pages" -Body @{
                source = @{ branch = "main"; path = "/" }
            }
        }
        Write-Output "Pages already enabled: $($pages.html_url)"
    } catch {
        $null = Invoke-Api -Method POST -Path "/repos/$Org/$Repo/pages" -Body @{
            source = @{ branch = "main"; path = "/" }
        }
        Write-Output "Pages enabled from main:/"
    }
}

# ---------------------------------------------------------------- release
if (-not $SkipRelease) {
    if (-not (Test-Path $ReleaseDir)) {
        Write-Error "release folder not found: $ReleaseDir"
        exit 1
    }
    $assets = @("Orascribe-1.0.0-Setup.exe", "orascribe-1.0.0-windows-x64.zip", "SHA256SUMS.txt")
    foreach ($asset in $assets) {
        if (-not (Test-Path (Join-Path $ReleaseDir $asset))) {
            Write-Error "missing release asset: $asset"
            exit 1
        }
    }

    $release = $null
    try {
        $release = Invoke-Api -Method GET -Path "/repos/$Org/$Repo/releases/tags/$Tag"
        Write-Output "release $Tag already exists"
    } catch {
        $notes = @"
ORASCRIBE 1.0.0 for Windows x64.

- Orascribe-1.0.0-Setup.exe: per-user installer, no administrator prompt.
  Installs to %LOCALAPPDATA%\Programs\Orascribe and adds a Start menu entry.
- orascribe-1.0.0-windows-x64.zip: portable folder. Unzip, keep models beside
  Orascribe.exe, run it.
- SHA256SUMS.txt: verify either download with Get-FileHash.

Windows 10 or 11, 64-bit, AVX2 and FMA. CPU-only inference. The Whisper Small
and Faster Whisper Small models are bundled, so the first transcription works
offline.
"@
        $release = Invoke-Api -Method POST -Path "/repos/$Org/$Repo/releases" -Body @{
            tag_name         = $Tag
            target_commitish = "main"
            name             = $ReleaseName
            body             = $notes
            draft            = $false
            prerelease       = $false
        }
        Write-Output "created release $Tag"
    }

    $uploadBase = ($release.upload_url -replace "\{\?name,label\}", "")
    $existing = @()
    if ($release.assets) { $existing = $release.assets }
    foreach ($asset in $assets) {
        $already = $existing | Where-Object { $_.name -eq $asset } | Select-Object -First 1
        if ($already) {
            $null = Invoke-Api -Method DELETE -Path "/repos/$Org/$Repo/releases/assets/$($already.id)"
            Write-Output "replacing $asset"
        }
        $path = Join-Path $ReleaseDir $asset
        $sizeMb = [math]::Round((Get-Item $path).Length / 1MB, 1)
        Write-Output "uploading $asset ($sizeMb MB)"
        # Pass the Authorization header through stdin so the token is not in
        # curl's command line or in any log.
        $curlConfig = "header = `"Authorization: Bearer $token`"`r`n"
        $out = $curlConfig | & curl.exe -sS --retry 3 --retry-delay 5 --config - -X POST `
            -H "Content-Type: application/octet-stream" `
            -H "Accept: application/vnd.github+json" `
            -H "User-Agent: orascribe-publish" `
            --data-binary "@$path" "$uploadBase?name=$asset" 2>&1
        if ($LASTEXITCODE -ne 0) {
            throw ("upload failed for ${asset}: " + (Mask ($out | Out-String)))
        }
        $json = $out | ConvertFrom-Json
        if (-not $json.id) {
            throw ("upload rejected for ${asset}: " + (Mask ($out | Out-String)))
        }
        Write-Output "  uploaded $($json.name) ($([math]::Round($json.size / 1MB, 1)) MB)"
    }
}

} catch {
    $failure = Mask("$($_.Exception.Message)")
} finally {
    if ($tokenFromFile) {
        Remove-Item $tokenFile -Force -ErrorAction SilentlyContinue
        Write-Output "removed .token; the token was never written to git or to a log"
    }
}

if ($failure) {
    Write-Output ""
    Write-Output "PUBLISH FAILED"
    Write-Output $failure
    if ($failure -match "admin access to the organization") {
        Write-Output ""
        Write-Output "The token cannot create repositories in ORASCRIBE."
        Write-Output "GitHub requires the token to have the organization permission"
        Write-Output "'Repository creation: Read and write' (or 'Administration: Read and write'),"
        Write-Output "and the organization has to approve the token."
        Write-Output ""
        Write-Output "Recommended: create the empty repository by hand, then use a fine-grained"
        Write-Output "token restricted to it."
        Write-Output "  https://github.com/organizations/ORASCRIBE/repositories/new"
        Write-Output "Name it orascribe.github.io, make it public, and add no README."
        Write-Output "Token permissions: Contents Read and write, Administration Read and write,"
        Write-Output "Pages Read and write."
        Write-Output "  https://github.com/settings/tokens?type=beta"
        Write-Output "Then run this script again; it will push, enable Pages and publish the release."
    }
    exit 1
}

Write-Output ""
Write-Output "site:     $SiteUrl"
Write-Output "releases: https://github.com/$Org/$Repo/releases"

# Prefer JDK 21 so student javac output matches the thin worker (Temurin 21).
# Fall back to JDK 17+ when 21 is absent — matches backend pom.xml <java.version>.
$ErrorActionPreference = "Stop"

function Test-JdkHome([string]$JdkHome) {
    if (-not $JdkHome) { return $false }
    $java = Join-Path $JdkHome "bin\java.exe"
    $javac = Join-Path $JdkHome "bin\javac.exe"
    return (Test-Path $java) -and (Test-Path $javac)
}

function Find-JdkInRoots([string]$majorPattern) {
    $roots = @(
        "${env:ProgramFiles}\Eclipse Adoptium",
        "${env:ProgramFiles}\Java",
        "${env:ProgramFiles}\java",
        "${env:ProgramFiles}\Microsoft",
        "${env:LocalAppData}\Programs\Eclipse Adoptium"
    )
    foreach ($root in $roots) {
        if (-not (Test-Path $root)) { continue }
        $match = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match $majorPattern } |
            Sort-Object Name -Descending |
            Select-Object -First 1
        if ($match -and (Test-JdkHome $match.FullName)) {
            return $match.FullName
        }
    }
    return $null
}

function Find-Jdk21 {
    $fromEnv = $env:JAVA_HOME_21
    if (Test-JdkHome $fromEnv) { return $fromEnv }
    return (Find-JdkInRoots '^jdk-?21')
}

function Find-Jdk17 {
    if (Test-JdkHome $env:JAVA_HOME) {
        $ver = & (Join-Path $env:JAVA_HOME "bin\java.exe") -version 2>&1 | Out-String
        if ($ver -match 'version "1[789]\.' -or $ver -match 'version "(1[7-9]|[2-9][0-9])\.') {
            return $env:JAVA_HOME
        }
    }
    return (Find-JdkInRoots '^jdk-?17')
}

$jdk21 = Find-Jdk21
$jdk = $jdk21
$jdkLabel = "21 (preferred for OT worker parity)"

if (-not $jdk) {
    $jdk = Find-Jdk17
    $jdkLabel = "17 (fallback — install Temurin 21 for worker/classfile parity)"
}

if (-not $jdk) {
    Write-Error @"
No suitable JDK found (need 17+ with javac).
Install JDK 17 or 21 (e.g. winget install EclipseAdoptium.Temurin.17.JDK)
or set JAVA_HOME / JAVA_HOME_21.
"@
}

$env:JAVA_HOME = $jdk
$env:PATH = "$(Join-Path $jdk 'bin');$env:PATH"
Write-Host "Using JAVA_HOME=$env:JAVA_HOME ($jdkLabel)"
if (-not $jdk21) {
    Write-Warning "JDK 21 not found; OT invoke may differ from production. winget install EclipseAdoptium.Temurin.21.JDK"
}
& (Join-Path $jdk "bin\java.exe") -version

$repoRoot = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $repoRoot "backend"
Set-Location $backend
mvn package -DskipTests -q
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
mvn spring-boot:run
exit $LASTEXITCODE
# Run the Spring Boot API on JDK 21 so student javac output matches the
# sandbox worker (Temurin 21). Prefer Temurin/Oracle jdk-21* over PATH Java 23+.
$ErrorActionPreference = "Stop"

function Find-Jdk21 {
    $roots = @(
        "${env:ProgramFiles}\Eclipse Adoptium",
        "${env:ProgramFiles}\Java",
        "${env:ProgramFiles}\Microsoft",
        "${env:LocalAppData}\Programs\Eclipse Adoptium"
    )
    foreach ($root in $roots) {
        if (-not (Test-Path $root)) { continue }
        $match = Get-ChildItem -Path $root -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -match '^jdk-?21' -or $_.Name -match 'jdk-21' } |
            Sort-Object Name -Descending |
            Select-Object -First 1
        if ($match -and (Test-Path (Join-Path $match.FullName "bin\java.exe"))) {
            return $match.FullName
        }
    }
    if ($env:JAVA_HOME_21 -and (Test-Path (Join-Path $env:JAVA_HOME_21 "bin\java.exe"))) {
        return $env:JAVA_HOME_21
    }
    return $null
}

$jdk21 = Find-Jdk21
if (-not $jdk21) {
    Write-Error "JDK 21 not found. Install Temurin 21 (e.g. winget install EclipseAdoptium.Temurin.21.JDK) or set JAVA_HOME_21."
}

$env:JAVA_HOME = $jdk21
$env:PATH = "$(Join-Path $jdk21 'bin');$env:PATH"
Write-Host "Using JAVA_HOME=$env:JAVA_HOME"
& (Join-Path $jdk21 "bin\java.exe") -version

$repoRoot = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $repoRoot "backend"
Set-Location $backend
mvn package -DskipTests -q
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
mvn spring-boot:run
exit $LASTEXITCODE

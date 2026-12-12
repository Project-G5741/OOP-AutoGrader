# Measure upload-to-result time (HTTP wall clock) for thesis Table 4.6 (Local only).
# Default: 2 warmups + 5 timed runs; table reports median (ms).
param(
  [string]$ApiBase = "http://localhost:8002",
  [string]$RepoRoot = (Split-Path -Parent $PSScriptRoot),
  [int]$Runs = 5,
  [int]$WarmupRuns = 2,
  [string]$OutDir = ""
)

$ErrorActionPreference = "Stop"
if (-not $OutDir) {
  $OutDir = Join-Path $RepoRoot "docs/measurements/grading-time-local"
}

$fixturesRoot = Join-Path $OutDir "fixtures"
$manifestPath = Join-Path $OutDir "manifest.json"
if (-not (Test-Path $manifestPath)) { throw "Missing $manifestPath" }

$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
if ($manifest.runsPerSize) { $Runs = [int]$manifest.runsPerSize }
if ($manifest.warmupRuns) { $WarmupRuns = [int]$manifest.warmupRuns }

$envFile = Join-Path $RepoRoot "backend/.env"
$mint = Join-Path $RepoRoot "scripts/mint-benchmark-jwt.js"

function Get-Median([double[]]$vals) {
  $sorted = @($vals | Sort-Object)
  $n = $sorted.Count
  if ($n -eq 0) { return $null }
  $mid = [math]::Floor(($n - 1) / 2)
  if ($n % 2 -eq 1) { return [math]::Round($sorted[$mid], 0) }
  return [math]::Round(($sorted[$mid] + $sorted[$mid + 1]) / 2, 0)
}

function Get-Stats([double[]]$vals) {
  $sorted = @($vals | Sort-Object)
  $n = $sorted.Count
  if ($n -eq 0) { return $null }
  $mean = ($sorted | Measure-Object -Average).Average
  $p95Idx = [math]::Min($n - 1, [math]::Ceiling(0.95 * $n) - 1)
  return [ordered]@{
    Median = Get-Median $vals
    Mean   = [math]::Round($mean, 0)
    P95    = [math]::Round($sorted[$p95Idx], 0)
    Min    = [math]::Round($sorted[0], 0)
    Max    = [math]::Round($sorted[$n - 1], 0)
  }
}

function Invoke-Upload([string]$token, [string]$labId, [string]$folderPath, [int]$attempt) {
  $files = Get-ChildItem -Path $folderPath -Recurse -File |
    Where-Object { $_.Extension -in ".java", ".mmd" }
  if ($files.Count -eq 0) { throw "No .java/.mmd under $folderPath" }

  $boundary = [guid]::NewGuid().ToString()
  $bodyStream = New-Object System.IO.MemoryStream
  $writer = New-Object System.IO.StreamWriter($bodyStream, [System.Text.Encoding]::UTF8)
  $writer.NewLine = "`r`n"

  $rootName = Split-Path -Leaf $folderPath
  foreach ($f in $files) {
    $tail = $f.FullName.Substring($folderPath.Length).TrimStart("\", "/") -replace "\\", "/"
    $rel = "$rootName/$tail"
    $writer.Write("--$boundary")
    $writer.WriteLine()
    $writer.WriteLine("Content-Disposition: form-data; name=`"files`"; filename=`"$rel`"")
    $writer.WriteLine("Content-Type: application/octet-stream")
    $writer.WriteLine()
    $writer.Flush()
    $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
    $bodyStream.Write($bytes, 0, $bytes.Length)
    $writer.WriteLine()
  }
  $writer.Write("--$boundary--")
  $writer.WriteLine()
  $writer.Flush()
  $bodyBytes = $bodyStream.ToArray()
  $writer.Dispose()
  $bodyStream.Dispose()

  $uri = "$ApiBase/api/submissions/$labId/$attempt/upload"
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  try {
    $resp = Invoke-WebRequest -Uri $uri -Method POST `
      -Headers @{ Authorization = "Bearer $token" } `
      -ContentType "multipart/form-data; boundary=$boundary" `
      -Body $bodyBytes -UseBasicParsing
    $sw.Stop()
    if ($resp.StatusCode -ne 200) { throw "HTTP $($resp.StatusCode)" }
    return $sw.ElapsedMilliseconds
  } catch {
    $sw.Stop()
    throw "Upload failed after $($sw.ElapsedMilliseconds) ms: $_"
  }
}

$rawDir = Join-Path $OutDir "raw"
New-Item -ItemType Directory -Force -Path $rawDir | Out-Null

$allRows = @()
$summary = @()

foreach ($size in $manifest.sizes) {
  $folder = Join-Path $fixturesRoot $size.fixtureDir
  if (-not (Test-Path $folder)) { throw "Fixture folder missing: $folder" }

  $bench = $size.benchmarkStudent
  $token = node $mint $envFile $bench.email $bench.name $bench.irn $bench.roles $bench.sessionVersion
  if (-not $token) { throw "JWT mint failed for $($size.id)" }

  Write-Host "`n=== $($size.id) ($($size.label)) labId=$($size.labId) ===" -ForegroundColor Cyan
  for ($w = 1; $w -le $WarmupRuns; $w++) {
    Write-Host "  warmup $w..."
    [void](Invoke-Upload $token $size.labId $folder (9000 + $w))
    Start-Sleep -Milliseconds 500
  }

  $times = @()
  for ($i = 1; $i -le $Runs; $i++) {
    $ms = Invoke-Upload $token $size.labId $folder (10000 + $i)
    $times += [double]$ms
    Write-Host ("  run {0,2}: {1,5} ms" -f $i, $ms)
    Start-Sleep -Milliseconds 300
  }

  $stats = Get-Stats $times
  $csvPath = Join-Path $rawDir "$($size.id)-local-$(Get-Date -Format 'yyyy-MM-dd').csv"
  "run,elapsed_ms" | Set-Content -Path $csvPath -Encoding utf8
  for ($i = 0; $i -lt $times.Count; $i++) {
    "{0},{1}" -f ($i + 1), [int]$times[$i] | Add-Content -Path $csvPath -Encoding utf8
  }
  "median_ms,mean_ms,p95_ms,min_ms,max_ms" | Add-Content -Path $csvPath -Encoding utf8
  "{0},{1},{2},{3},{4}" -f $stats.Median, $stats.Mean, $stats.P95, $stats.Min, $stats.Max | Add-Content -Path $csvPath -Encoding utf8

  $allRows += [pscustomobject]@{
    LabSize     = $size.label
    Environment = "Local"
    Mean        = $stats.Mean
    Median      = $stats.Median
    P95         = $stats.P95
    Min         = $stats.Min
    Max         = $stats.Max
  }
  $summary += [pscustomobject]@{ id = $size.id; stats = $stats; csv = $csvPath }
}

$tablePath = Join-Path $OutDir ("TABLE-4.6-local-$(Get-Date -Format 'yyyy-MM-dd').md")
$lines = @(
  "# Table 4.6: Grading Time by Lab Size and Environment (milliseconds)",
  "",
  "Local: **2 warmups** (not recorded) + **5 timed runs** per lab size. Statistics below are computed from those 5 runs only.",
  "",
  "| Lab size | Environment | Mean | Median | P95 | Min | Max |",
  "| --- | --- | ---: | ---: | ---: | ---: | ---: |"
)
foreach ($row in $allRows) {
  $lines += "| **$($row.LabSize)** | $($row.Environment) | $($row.Mean) | $($row.Median) | $($row.P95) | $($row.Min) | $($row.Max) |"
}
$lines += ""
$lines += "_Generated by ``scripts/measure-grading-time-local.ps1`` on $(Get-Date -Format 'yyyy-MM-dd HH:mm')._"
$lines | Set-Content -Path $tablePath -Encoding utf8

Write-Host "`nWrote $tablePath" -ForegroundColor Green
$summary | ConvertTo-Json -Depth 5 | Write-Host
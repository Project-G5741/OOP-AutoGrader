# Build a full Lab 3 upload tree (all 5 challenges) for end-to-end grading benchmarks.
# Challenge 1: golden perfect solution; challenges 2-5: compile-ready stubs per rubric class names.
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$destRoot = Join-Path $RepoRoot "docs/measurements/grading-time-local/fixtures/small/2331200002_Benchmark_small_lab3_full"
$goldenCh1 = Join-Path $RepoRoot "docs/measurements/grading-time-local/fixtures/small/2331200002_Benchmark_small_lab3/challenge_1"
if (-not (Test-Path $goldenCh1)) {
  $goldenCh1 = "D:\EIU\Submission\0000000000_Perfect_Solution_Lab_3\challenge_1"
}

$classesByChallenge = [ordered]@{
  1 = @("CashRegister", "RetailItem")
  2 = @("Shape")
  3 = @("Shape", "Circle", "Cylinder", "Rectangle")
  4 = @("Const", "FuelGauge", "Odometer")
  5 = @("Const", "ParkedCar", "ParkingMeter", "ParkingTicket", "PoliceOfficer")
}

if (Test-Path $destRoot) { Remove-Item $destRoot -Recurse -Force }
New-Item -ItemType Directory -Force -Path $destRoot | Out-Null

Copy-Item $goldenCh1 (Join-Path $destRoot "challenge_1") -Recurse -Force

function New-StubClass([string]$name) {
  if ($name -eq "Const") {
    return @"
public final class Const {
    private Const() {}
    public static final double GALLONS_PER_LITER = 0.264172;
    public static final double LITERS_PER_GALLON = 3.78541;
}
"@
  }
  return "public class $name {`n    public $name() {}`n}"
}

function New-Mmd([string[]]$names) {
  $lines = @("classDiagram")
  foreach ($n in $names) {
    $lines += "    class $n {`n        +$n()`n    }"
  }
  return ($lines -join "`n")
}

foreach ($entry in $classesByChallenge.GetEnumerator()) {
  $n = [int]$entry.Key
  if ($n -eq 1) { continue }
  $dir = Join-Path $destRoot "challenge_$n"
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  foreach ($cls in $entry.Value) {
    $path = Join-Path $dir "$cls.java"
    Set-Content -Path $path -Encoding utf8 -Value (New-StubClass $cls)
  }
  Set-Content -Path (Join-Path $dir "diagram.mmd") -Encoding utf8 -Value (New-Mmd $entry.Value)
}

Write-Host "Wrote full Lab 3 fixture: $destRoot"
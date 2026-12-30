# Frames + COLMAP camera poses for Brush. CPU-only (no CUDA needed).
param([Parameter(Mandatory)][string]$Video,[string]$Colmap="colmap",[string]$Out="splat-data",[double]$Fps=2)
$ErrorActionPreference="Stop"
Write-Host "Spacegen track B: frames + COLMAP camera poses (CPU only; no CUDA, no API)."
Write-Host "  Video:  $Video"
Write-Host "  Output: $((Resolve-Path -LiteralPath . ).Path)\$Out  (images\ and sparse\0\ for Brush)"
Write-Host "  Assumes: Windows on an AMD Ryzen AI laptop; COLMAP release without CUDA; ffmpeg on PATH."
if(-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)){ throw "ffmpeg not found: install it with 'winget install Gyan.FFmpeg', then open a new PowerShell window" }
New-Item -ItemType Directory -Force "$Out\images","$Out\sparse" | Out-Null
Write-Host "1/4 Extracting frames at $Fps per second"
ffmpeg -loglevel error -y -i $Video -vf "fps=$Fps,scale='min(1920,iw)':-2" -q:v 2 "$Out\images\f_%05d.jpg"
$n=(Get-ChildItem "$Out\images").Count; Write-Host "    $n frames"
function Run-Colmap($cmd,$args1,$args2){ & $Colmap $cmd @args1 @args2; if($LASTEXITCODE -ne 0){ return $false }; return $true }
Write-Host "2/4 Finding features (CPU)"
$common=@("--database_path","$Out\database.db","--image_path","$Out\images","--ImageReader.single_camera","1","--ImageReader.camera_model","OPENCV")
# COLMAP renamed the GPU flag between versions; try the older name, then the newer one.
if(-not (Run-Colmap "feature_extractor" $common @("--SiftExtraction.use_gpu","0"))){
  if(-not (Run-Colmap "feature_extractor" $common @("--FeatureExtraction.use_gpu","0"))){ throw "feature_extractor failed: run '$Colmap feature_extractor --help' and send me the output" } }
Write-Host "3/4 Matching neighbouring frames (CPU, slow)"
$m=@("--database_path","$Out\database.db")
if(-not (Run-Colmap "sequential_matcher" $m @("--SiftMatching.use_gpu","0"))){
  if(-not (Run-Colmap "sequential_matcher" $m @("--FeatureMatching.use_gpu","0"))){ throw "sequential_matcher failed: run '$Colmap sequential_matcher --help' and send me the output" } }
Write-Host "4/4 Solving camera positions"
& $Colmap mapper --database_path "$Out\database.db" --image_path "$Out\images" --output_path "$Out\sparse"
if($LASTEXITCODE -ne 0 -or -not (Test-Path "$Out\sparse\0")){ throw "mapper found no model: film again with slower turns and more overlap" }
$models=(Get-ChildItem "$Out\sparse" -Directory).Count
if($models -gt 1){ Write-Warning "COLMAP split the flat into $models pieces; sparse\0 is the largest. Re-film the doorways if rooms are missing." }
Write-Host "Done. Open the '$Out' folder in Brush, train, then export a .ply."

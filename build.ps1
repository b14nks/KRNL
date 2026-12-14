param([switch]$VerifyOnly)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:JAVA_HOME=(Get-Item .tools/jdk*/bin/java.exe).Directory.Parent.FullName
$env:Path="$env:JAVA_HOME\bin;$PWD\.tools\android-15;$env:Path"
$platform="$PWD\.tools\android-35\android.jar"
function Invoke-CheckedTool {
  $tool,$parameters=$args
  & $tool @parameters
  if ($LASTEXITCODE) {throw "$tool failed"}
}
$out="build/"+[guid]::NewGuid().ToString()
New-Item -ItemType Directory "$out/classes" | Out-Null
foreach($script in (Get-ChildItem assets/*.js)){
  Invoke-CheckedTool node --check $script.FullName
}
$sources=(Get-ChildItem -File src/*.java).FullName
Invoke-CheckedTool javac -encoding UTF-8 --release 8 -classpath $platform -d "$out/classes" @sources
Invoke-CheckedTool jar cf "$out/code.jar" -C "$out/classes" .
Invoke-CheckedTool d8.bat --min-api 26 --lib $platform --output $out "$out/code.jar"
Invoke-CheckedTool aapt package -f -M AndroidManifest.xml -A assets -S res -I $platform -F "$out/base.apk"
Push-Location $out
try {Invoke-CheckedTool aapt add base.apk classes.dex} finally {Pop-Location}
Invoke-CheckedTool zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
if ($VerifyOnly) {
 Invoke-CheckedTool zipalign -c 4 "$out/aligned.apk"
 Write-Host "Verified unsigned build in $out"
 return
}
if (!(Test-Path .tools/krnl.jks)) {
 throw "Missing signing key. Refusing to create a replacement."
}
Invoke-CheckedTool apksigner.bat sign --ks .tools/krnl.jks --ks-pass pass:android --out "$out/KRNL.apk" "$out/aligned.apk"
Invoke-CheckedTool apksigner.bat verify --verbose "$out/KRNL.apk"
Copy-Item "$out/KRNL.apk" KRNL.apk -Force

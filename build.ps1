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
Invoke-CheckedTool python -I scripts/scan_release.py --self-test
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
 Invoke-CheckedTool python -I scripts/scan_release.py --apk "$out/aligned.apk"
 Write-Host "Verified unsigned build in $out"
 return
}
if (!(Test-Path .tools/krnl.jks)) {
 throw "Missing signing key. Refusing to create a replacement."
}
# Use the Windows account's protected password only for the signer process.
$secretFile=Join-Path $env:LOCALAPPDATA 'KRNL-Signing/krnl.dpapi'
try {
 if(!(Test-Path -LiteralPath $secretFile)){throw 'Missing Windows-protected signing password. Restore the existing key and password. Do not generate a replacement.'}
 $bytes=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($secretFile),$null,'CurrentUser')
 $env:KRNL_SIGNING_TEMP=[Text.Encoding]::UTF8.GetString($bytes)
 Invoke-CheckedTool apksigner.bat sign --ks .tools/krnl.jks --ks-pass env:KRNL_SIGNING_TEMP --out "$out/KRNL.apk" "$out/aligned.apk"
} finally {
 Remove-Item Env:KRNL_SIGNING_TEMP -ErrorAction SilentlyContinue
 if($bytes){[Array]::Clear($bytes,0,$bytes.Length)}
}
$cert=apksigner.bat verify --print-certs "$out/KRNL.apk"
if($LASTEXITCODE -or $cert -notcontains 'Signer #1 certificate SHA-256 digest: c4077766e066c1263317eace98c29e9dffc4de67689d2ad2ba5a2fcec4615c7e'){throw 'KRNL release signer mismatch'}
Invoke-CheckedTool python -I scripts/scan_release.py --apk "$out/KRNL.apk"
Copy-Item "$out/KRNL.apk" KRNL.apk -Force

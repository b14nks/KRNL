param([string]$Previous='build/public1.22.1.apk',[string]$Candidate='KRNL.apk')
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/../.."
try {
 $env:JAVA_HOME=(Get-Item .tools/jdk*/bin/java.exe).Directory.Parent.FullName
 $env:Path="$env:JAVA_HOME/bin;$PWD/.tools/android-15;$env:Path"
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $folder=New-Item -ItemType Directory -Path ("build/upgrade-"+[guid]::NewGuid())
 function Read-LauncherApk($file,$label) {
  $cert=apksigner.bat verify --print-certs $file
  if($LASTEXITCODE){throw "Invalid signature on $label"}
  $signer=@($cert | Select-String '^Signer #\d+ certificate SHA-256 digest: ')
  if($signer.Count -ne 1){throw 'Expected exactly one certificate'}
  $info=aapt dump badging $file
  if($LASTEXITCODE -or $info[0] -notmatch "package: name='app.krnl.home' versionCode='(\d+)' versionName='([^']+)'"){throw "Unexpected package on $label"}
  $code=[int]$Matches[1]
  $version=$Matches[2]
  $perms=aapt dump permissions $file
  if($LASTEXITCODE){throw 'Permission inspection failed'}
  $dir=New-Item -ItemType Directory -Path "$folder/$label"
  $zip=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $file).Path)
  try{
   foreach($entry in $zip.Entries){
    if($entry.FullName -match '^assets/([a-zA-Z0-9_-]+\.(html|js|css))$'){
     [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $dir.FullName $Matches[1]))
    }
   }
  }finally{$zip.Dispose()}
  Write-Host "$label app.krnl.home $version ($code) $signer"
  return @{Code=$code;Signer=$signer[0].Line;Permissions=$perms;Dir=$dir.FullName}
 }
 $old=Read-LauncherApk $Previous 'old'
 $new=Read-LauncherApk $Candidate 'new'
 if($new.Code -le $old.Code -or $old.Signer -ne $new.Signer){throw 'Update path changed'}
 if(Compare-Object $old.Permissions $new.Permissions){throw 'Review permission changes before release'}
 & zipalign -c 4 $Candidate
 if($LASTEXITCODE){throw 'APK alignment check failed'}
 node tests/android/upgrade.cjs $old.Dir $new.Dir
 if($LASTEXITCODE){throw 'Launcher preference upgrade failed'}
 Get-FileHash $Candidate | Format-List Hash
} finally {Pop-Location}

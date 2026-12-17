param([Parameter(Mandatory)][string]$RobolectricLibs)
# Run after build.ps1 -VerifyOnly. Uses the local unsigned APK and synthetic notifications.
Push-Location (Join-Path $PSScriptRoot '../..')
try{
$ErrorActionPreference='Stop'
$jdk=(Get-Item .tools/jdk*/bin/java.exe).Directory.FullName
$libs=(Resolve-Path $RobolectricLibs).Path
$out='build/notice-tests'
New-Item -ItemType Directory -Force "$out/com/android/tools" | Out-Null
$apk=(Get-ChildItem build/*/aligned.apk | Sort-Object LastWriteTime -Descending|Select-Object -First 1).FullName.Replace('\','/')
Set-Content "$out/com/android/tools/test_config.properties" @"
android_resource_apk=$apk
android_merged_manifest=AndroidManifest.xml
android_merged_resources=res
android_custom_package=app.krnl.home
"@
& "$jdk/javac.exe" -encoding UTF-8 -cp ".tools/android-35/android.jar;$libs/*" -d $out tests/android/NoticeCenterTest.java tests/android/DevicePanelsTest.java tests/android/QueueTest.java tests/android/BackupFilesTest.java tests/android/LocalVaultTest.java (Get-ChildItem src/*.java).FullName
if($LASTEXITCODE){throw 'compile'}
& "$jdk/java.exe" -Xmx768m '-Drobolectric.offline=true' "-Drobolectric.dependency.dir=$libs" -cp "$out;$libs/*" org.junit.runner.JUnitCore app.krnl.home.NoticeCenterTest app.krnl.home.DevicePanelsTest app.krnl.home.QueueTest app.krnl.home.BackupFilesTest app.krnl.home.LocalVaultTest
if($LASTEXITCODE){throw 'notification tests'}
}finally{Pop-Location}

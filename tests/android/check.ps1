param([Parameter(Mandatory)][string]$OdmtFolder,[Parameter(Mandatory)][string]$RobolectricLibs,[string]$ZeroHourFolder)
# Run from KRNL with ODMT 1.3 resources and an offline Robolectric 4.14.1 dependency folder.
$ErrorActionPreference='Stop'
$provider=(Resolve-Path $OdmtFolder).Path.Replace('\','/')
$libs=(Resolve-Path $RobolectricLibs).Path
Push-Location (Join-Path $PSScriptRoot '../..')
try{
$jdk=(Get-Item .tools/jdk*/bin/java.exe).Directory.FullName
$out='build/trip-tests'
New-Item -ItemType Directory -Force "$out/com/android/tools" | Out-Null
Set-Content "$out/com/android/tools/test_config.properties" @"
android_resource_apk=$provider/ODMT.apk
android_merged_manifest=$provider/AndroidManifest.xml
android_merged_resources=$provider/res
android_custom_package=local.odmt.trips
"@
& "$jdk/javac.exe" -encoding UTF-8 -cp ".tools/android-35/android.jar;$libs/*" -d $out tests/android/HostedTripTest.java (Get-ChildItem src/*.java).FullName
if($LASTEXITCODE){throw 'test compile'}
& "$jdk/java.exe" -Xmx768m '-Drobolectric.offline=true' "-Drobolectric.dependency.dir=$libs" -cp "$out;$libs/*" org.junit.runner.JUnitCore app.krnl.home.HostedTripTest
if($LASTEXITCODE){throw 'host tests'}
if($ZeroHourFolder){
 $provider=(Resolve-Path $ZeroHourFolder).Path.Replace('\','/')
 Set-Content "$out/com/android/tools/test_config.properties" @"
android_resource_apk=$provider/ZeroHour.apk
android_merged_manifest=$provider/AndroidManifest.xml
android_merged_resources=$provider/res
android_custom_package=app.zerohour.android
"@
 & "$jdk/java.exe" -Xmx768m '-Drobolectric.offline=true' "-Drobolectric.dependency.dir=$libs" -cp "$out;$libs/*" org.junit.runner.JUnitCore app.krnl.home.HostedTripTest
 if($LASTEXITCODE){throw 'ZeroHour host tests'}
}
}finally{Pop-Location}

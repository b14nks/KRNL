# Run the offline JVM and launcher tests. No signing credentials or connected phone needed.
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
  $jdk=(Get-Item .tools/jdk*/bin/java.exe).Directory.FullName
  $classes='build/test-classes'
  New-Item -ItemType Directory -Force $classes | Out-Null
  $tests=Get-ChildItem tests/*Test.java
  $sources='BackupCipher','UsageDay','AgendaWindow','SurfaceColors','ZeroTarget','SpacePolicy','MediaPolicy','NoticePolicy','SearchPolicy','Weather','ProtonLink' |
    ForEach-Object { "src/$_.java" }
  & "$jdk/javac.exe" --release 8 -encoding UTF-8 -cp .tools/json.jar -d $classes @sources $tests.FullName
  if($LASTEXITCODE){throw 'Java test compilation failed'}
  foreach($test in $tests){
    & "$jdk/java.exe" -ea -cp "$classes;.tools/json.jar" "app.krnl.home.$($test.BaseName)"
    if($LASTEXITCODE){throw "$($test.Name) failed"}
  }
  foreach($test in (Get-ChildItem tests/*.cjs,test.cjs)){
    node $test.FullName
    if($LASTEXITCODE){throw "$($test.Name) failed"}
  }
} finally { Pop-Location }

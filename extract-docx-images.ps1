$base = "d:\Ahmed\Freelance_Work\PharmaCeris_Ecommerce\pharmaceris_frontend"
$out = Join-Path $base "images\docx-imports"

if (!(Test-Path $out)) {
  New-Item -ItemType Directory -Path $out | Out-Null
}

Add-Type -AssemblyName System.IO.Compression.FileSystem

Get-ChildItem -Path $base -Filter *.docx | ForEach-Object {
  $name = [IO.Path]::GetFileNameWithoutExtension($_.Name).ToLower().Replace(" ", "-")
  $targetDir = Join-Path $out $name

  if (Test-Path $targetDir) {
    Remove-Item -Recurse -Force $targetDir
  }
  New-Item -ItemType Directory -Path $targetDir | Out-Null

  $zip = [System.IO.Compression.ZipFile]::OpenRead($_.FullName)
  try {
    $entries = $zip.Entries | Where-Object { $_.FullName -like "word/media/*" }
    $i = 1
    foreach ($entry in $entries) {
      $ext = [IO.Path]::GetExtension($entry.Name)
      if ([string]::IsNullOrWhiteSpace($ext)) { $ext = ".png" }
      $target = Join-Path $targetDir ("{0:D3}{1}" -f $i, $ext)
      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $true)
      $i++
    }
  }
  finally {
    $zip.Dispose()
  }
}

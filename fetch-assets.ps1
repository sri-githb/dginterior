# Windows PowerShell alternative:  powershell -ExecutionPolicy Bypass -File fetch-assets.ps1
$base = "https://dg-interiors.lovable.app/__l5e/assets-v1/"
$files = @(
 @("1c441cda-1fb1-4980-8629-00913da1a787","dg_work_9.jpg","assets/images"),
 @("2643bc3a-2c3b-41e9-8ec5-fe4aeb9f45fc","dg_work_1.jpg","assets/images"),
 @("d6497117-81f1-41aa-99aa-ae5b435fe3b4","dg_work_2.jpg","assets/images"),
 @("1e02f009-9744-4f77-a5aa-e0ab53f22f93","dg_work_3.jpg","assets/images"),
 @("23dcd6fd-5d00-4a4d-828a-d4545322995a","dg_work_4.jpg","assets/images"),
 @("6b8c3233-e559-4bb4-8beb-3cef66c277fc","dg_work_5.jpg","assets/images"),
 @("bf6ee823-7ee1-406d-973f-a9178092fa60","dg_work_6.jpg","assets/images"),
 @("fe53cd10-abd1-4aa9-bebb-5d2d53ffe540","dg_work_7.jpg","assets/images"),
 @("caf92531-9de3-4809-99a2-aa1b8eda2a0f","dg_work_8.jpg","assets/images"),
 @("90139140-113e-4aec-be6b-1a1fd508675e","dg_couch.glb","assets/models")
)
foreach ($f in $files) {
  $url = "$base$($f[0])/$($f[1])"
  try { Invoke-WebRequest $url -OutFile (Join-Path $f[2] $f[1]); Write-Host "OK  $($f[1])" }
  catch { Write-Host "FAILED $($f[1]) - download manually: $url" }
}

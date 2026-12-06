param([Parameter(Mandatory)][string]$Name)
if ([Threading.Thread]::CurrentThread.GetApartmentState() -ne 'STA') { powershell.exe -STA -File $PSCommandPath $Name; exit }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$img = [Windows.Forms.Clipboard]::GetImage()
if (-not $img) { Write-Host 'No image in clipboard. In Gemini: right-click the image > Copy image, then run again.' -ForegroundColor Yellow; exit 1 }
New-Item -ItemType Directory -Force "$PSScriptRoot\..\ml\data\styled\in" | Out-Null
$dst = Join-Path (Resolve-Path "$PSScriptRoot\..\ml\data\styled\in") "$Name.png"
$img.Save($dst, [Drawing.Imaging.ImageFormat]::Png)
"saved $dst ($($img.Width)x$($img.Height))"
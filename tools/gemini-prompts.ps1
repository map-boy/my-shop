# usage: .\tools\gemini-prompts.ps1            (all)   |   .\tools\gemini-prompts.ps1 -From 5
param([int]$From = 1)
Set-Location (Split-Path $PSScriptRoot -Parent)
python ml\tools\styled_send.py | Out-Null
$send = Resolve-Path ml\data\styled\send; $inn = Resolve-Path ml\data\styled\in
$base = "Use my photo as the ONLY reference. Create a professional e-commerce product photo of this exact garment on an invisible ghost mannequin, so it keeps a natural worn 3D shape (shoulders, chest and sleeves filled out, not flat). Fully steamed and wrinkle-free. Centered, whole garment visible with a small margin, portrait 4:5, soft even studio lighting with a gentle natural shadow, no hanger, no strings, no props, no model, no hands, no added text or logos. Copy EXACTLY the fabric, colour, print, lettering, buttons, collar, seams and proportions from my photo. Do not redesign, recolour, add or remove anything."
$g = @(
 @{n='Black short-sleeve tee with a small gathered knot at the hem'; bg='plain pure white'; d='keep the gathered knot at the lower left hem and the dull black cotton look'},
 @{n='Black sheer chiffon cropped cardigan with flared sleeves and long front ties'; bg='plain pure white'; d='keep it see-through sheer chiffon, the flared ruffled hem and both long hanging ties'},
 @{n='Light blue and white plaid short-sleeve shirt with a chest pocket, tied at the front hem'; bg='plain pure white'; d='keep the exact plaid pattern scale, white buttons, chest pocket and the knotted hem'},
 @{n='Pastel pink fitted short-sleeve knit tee with a high rounded neck and raglan sleeves'; bg='plain pure white'; d='keep the soft ribbed knit texture and the raw hem'},
 @{n='Cream and brown tie-dye tank top with black graffiti-style lettering and side ruching'; bg='plain pure white'; d='keep the dyed brown/cream/pink patches and the black lettering shapes exactly, do not rewrite or fix the letters'},
 @{n='Lilac knit crop tank top with black leopard print and wide straps'; bg='plain pure white'; d='keep the exact leopard spots, the lilac binding on the neckline and straps'},
 @{n='Sky blue short-sleeve blouse with a wide pointed collar and four round mother-of-pearl buttons'; bg='plain pure white'; d='keep the oversized collar shape, the four buttons and the small woven label at the neck'},
 @{n='Cream sleeveless fitted top with a square neckline and ruched side seam'; bg='plain light grey (#E8E8E8)'; d='keep the square neckline and the side ruching, keep the cream colour with no brightening'},
 @{n='Light blue short-sleeve tee with a small red cherry print all over'; bg='plain pure white'; d='keep the exact cherry print placement and scale on the pale blue cotton'},
 @{n='Tan straight-leg trousers with front pockets and a zip fly'; bg='plain pure white'; d='keep the straight leg, the pockets, belt loops and the soft tan suede-like fabric'},
 @{n='Heather grey short-sleeve tee with a silver glitter butterfly graphic and ruched side'; bg='plain pure white'; d='keep the butterfly graphic exactly, the small studs on the shoulders and the side ruching'},
 @{n='Cream sleeveless wide-leg jumpsuit with a keyhole back opening and side pockets'; bg='plain light grey (#E8E8E8)'; d='keep the full length, the wide legs, the pockets and the cream colour'},
 @{n='White quilted puffer jacket with a high collar, snap-button front, zip and a small logo patch on the lower left'; bg='plain light grey (#E8E8E8)'; d='keep the quilted channels, the snap buttons, the zip, the logo patch and the large black DKNY lettering across the back exactly as in the photo'}
)
for ($i = $From - 1; $i -lt $g.Count; $i++) {
  $id = 'g{0:00}' -f ($i + 1); $x = $g[$i]
  $pf = "$base The garment: $($x.n). Background: $($x.bg). FRONT view. Extra: $($x.d)."
  $pb = "$base The garment: $($x.n). Background: $($x.bg). This is the BACK view: attach the back photo first, copy its back details exactly. Attach the front photo second, only as colour and fabric reference. Extra: $($x.d)."
  foreach ($s in @(@{k='f'; p=$pf; t='FRONT'}, @{k='b'; p=$pb; t='BACK'})) {
    Set-Clipboard $s.p; Start-Process explorer.exe "/select,`"$send\${id}_$($s.k).jpg`""
    Write-Host "`n[$id $($s.t)] prompt is in your clipboard. In Gemini: attach ${id}_$($s.k).jpg$(if($s.k -eq 'b'){' then ' + $id + '_f.jpg'}), paste, send." -ForegroundColor Cyan
    Write-Host "Save the result as: $inn\${id}_$($s.k).png  (open image > download). Check lettering/colour vs the photo." 
    Read-Host 'Enter = next prompt'
  }
}
Write-Host "`nDone. Now run: python ml\tools\styled_import.py" -ForegroundColor Green
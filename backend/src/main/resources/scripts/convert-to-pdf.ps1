# backend/src/main/resources/scripts/convert-to-pdf.ps1
#
# Convertit un fichier Office (docx/doc/xlsx/xls/pptx/ppt) en PDF en pilotant
# directement Word/Excel/PowerPoint via COM automation (fidelite native, puisque
# c'est le vrai moteur de rendu Office qui produit le PDF).
#
# Prerequis : Microsoft Office installe sur la machine qui execute le backend.
# Doit etre execute depuis une session utilisateur normale (pas un service Windows
# sans session interactive), sinon l'automation COM d'Office peut echouer.

param(
    [Parameter(Mandatory=$true)][string]$InputPath,
    [Parameter(Mandatory=$true)][string]$OutputPath
)

$ErrorActionPreference = "Stop"
$ext = [System.IO.Path]::GetExtension($InputPath).ToLower()

function Release-Com($obj) {
    if ($obj -ne $null) {
        [System.Runtime.InteropServices.Marshal]::ReleaseComObject($obj) | Out-Null
    }
}

try {
    switch -Regex ($ext) {
        '\.(docx|doc|rtf|odt)$' {
            $word = New-Object -ComObject Word.Application
            $word.Visible = $false
            $word.DisplayAlerts = 0

            $doc = $word.Documents.Open($InputPath, $false, $true)
            # wdFormatPDF = 17
            $doc.SaveAs([ref]$OutputPath, [ref]17)
            $doc.Close([ref]$false)
            $word.Quit()

            Release-Com $doc
            Release-Com $word
        }
        '\.(xlsx|xls|ods)$' {
            $excel = New-Object -ComObject Excel.Application
            $excel.Visible = $false
            $excel.DisplayAlerts = $false

            $wb = $excel.Workbooks.Open($InputPath, 0, $true)

            # 🔥 Forcer "Ajuster a la largeur d'une page" sur chaque feuille : sans ca,
            # Excel utilise la mise en page/zone d'impression du fichier source et peut
            # decouper les colonnes sur plusieurs pages meme si elles tiendraient sur une
            # seule largeur. FitToPagesWide=1 garde toutes les colonnes sur une page en
            # largeur ; FitToPagesTall=$false laisse la pagination verticale libre
            # (autant de pages que necessaire en hauteur, pas de contrainte).
            foreach ($ws in $wb.Worksheets) {
                try {
                    $ws.PageSetup.Zoom = $false
                    $ws.PageSetup.FitToPagesWide = 1
                    $ws.PageSetup.FitToPagesTall = $false
                    # xlLandscape = 2 : le mode paysage aide a faire tenir plus de colonnes
                    $ws.PageSetup.Orientation = 2
                } catch {
                    # Certaines feuilles (graphiques, etc.) n'ont pas de PageSetup exploitable : on ignore
                }
            }

            # xlTypePDF = 0
            $wb.ExportAsFixedFormat(0, $OutputPath)
            $wb.Close($false)
            $excel.Quit()

            Release-Com $wb
            Release-Com $excel
        }
        '\.(pptx|ppt|odp)$' {
            $ppt = New-Object -ComObject PowerPoint.Application
            # PowerPoint.Application.Visible est en lecture seule sur certaines versions :
            # on ne le force pas pour eviter une exception.

            $pres = $ppt.Presentations.Open($InputPath, $true, $false, $false)
            # ppSaveAsPDF = 32
            $pres.SaveAs($OutputPath, 32)
            $pres.Close()
            $ppt.Quit()

            Release-Com $pres
            Release-Com $ppt
        }
        default {
            Write-Error "Extension non supportee: $ext"
            exit 1
        }
    }

    if (-not (Test-Path $OutputPath)) {
        Write-Error "Le fichier PDF de sortie n'a pas ete cree: $OutputPath"
        exit 1
    }

    exit 0
} catch {
    Write-Error $_.Exception.Message
    exit 1
}

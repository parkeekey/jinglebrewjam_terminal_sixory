param(
    [switch]$Build,
    [switch]$Agent,
    [string]$File = "",
    [string]$Lines = ""
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Continue"
$Output = New-Object System.Text.StringBuilder

function Append-Line($text) {
    [void]$Output.AppendLine($text)
}

Append-Line "=== PROJECT AID DIAGNOSTIC ($(Split-Path -Leaf (Get-Location))) ==="
Append-Line "Timestamp: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Append-Line ""

if ($File -ne "") {
    if (Test-Path $File) {
        $allLines = Get-Content $File -Encoding UTF8
        $start = 1
        $end = $allLines.Count
        if ($Lines -match "^(\d+)-(\d+)$") {
            $start = [Math]::Max(1, [int]$Matches[1])
            $end = [Math]::Min($allLines.Count, [int]$Matches[2])
        }
        Append-Line "--- TARGET SLICE: $File (Lines $start-$end of $($allLines.Count)) ---"
        for ($i = $start; $i -le $end; $i++) {
            Append-Line ("{0,4} | {1}" -f $i, $allLines[$i - 1])
        }
    } else {
        Append-Line "[ERROR] File not found: $File"
    }
}
else {
    $tscRaw = npx tsc --noEmit --pretty false 2>&1 | Out-String
    $errorLines = $tscRaw -split "`r?`n" | Where-Object { $_ -match "^(.+?)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$" }

    if ($errorLines.Count -gt 0) {
        Append-Line "--- TYPESCRIPT ERRORS ($($errorLines.Count) found) ---"
        foreach ($err in $errorLines) {
            if ($err -match "^(.+?)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$") {
                $errFile = $Matches[1].Trim()
                $errLine = [int]$Matches[2]
                $errCol  = $Matches[3]
                $errCode = $Matches[4]
                $errMsg  = $Matches[5]

                Append-Line "ERROR [$errCode] at $errFile : Line $errLine, Col $errCol"
                Append-Line "Message: $errMsg"

                if (Test-Path $errFile) {
                    $fileContent = Get-Content $errFile -Encoding UTF8
                    $s = [Math]::Max(1, $errLine - 8)
                    $e = [Math]::Min($fileContent.Count, $errLine + 8)
                    Append-Line "Code Context ($errFile lines $s-$e):"
                    for ($i = $s; $i -le $e; $i++) {
                        $marker = if ($i -eq $errLine) { ">>" } else { "  " }
                        Append-Line ("$marker {0,4} | {1}" -f $i, $fileContent[$i - 1])
                    }
                }
                Append-Line ""
            }
        }
    } else {
        Append-Line "[OK] Zero TypeScript errors found via tsc."
    }

    if ($Build) {
        $buildRaw = npm run build 2>&1 | Out-String
        $trimmedBuild = ($buildRaw -split "`r?`n" | Select-Object -Last 35) -join "`n"
        Append-Line "--- NEXT.JS BUILD TAIL ---"
        Append-Line $trimmedBuild
    }
}

$finalText = $Output.ToString()

if ($Agent) {
    Write-Output $finalText
} else {
    $finalText | Set-Clipboard
    Write-Host "`nDone! UTF-8 packet copied to clipboard ($($finalText.Length) chars)." -ForegroundColor Green
}

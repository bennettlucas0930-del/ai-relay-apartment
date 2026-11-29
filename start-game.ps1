$ErrorActionPreference = 'SilentlyContinue'
$projectDir = 'd:\antigravity\ai-relay-apartment'
$url = 'http://127.0.0.1:5179/'
$logOut = Join-Path $projectDir 'server.out.log'
$logErr = Join-Path $projectDir 'server.err.log'

function Test-ServerReady {
    try {
        $req = [System.Net.HttpWebRequest]::Create($url)
        $req.Timeout = 1500
        $resp = $req.GetResponse()
        $code = [int]$resp.StatusCode
        $resp.Close()
        return ($code -eq 200)
    } catch {
        return $false
    }
}

if (-not (Test-ServerReady)) {
    $nodeExe = (Get-Command 'node.exe' -ErrorAction SilentlyContinue).Source
    if (-not $nodeExe) { $nodeExe = 'C:\Program Files\nodejs\node.exe' }
    $viteBin = Join-Path $projectDir 'node_modules\vite\bin\vite.js'

    Start-Process -FilePath $nodeExe `
        -ArgumentList @($viteBin, 'preview', '--host', '127.0.0.1', '--port', '5179', '--strictPort') `
        -WorkingDirectory $projectDir `
        -RedirectStandardOutput $logOut `
        -RedirectStandardError $logErr `
        -WindowStyle Hidden

    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 250
        if (Test-ServerReady) { break }
    }
}

# Launch desktop browser reliably
$opened = $false
$browsers = @(
    'C:\Program Files\Google\Chrome\Application\chrome.exe',
    'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    'C:\Program Files\Microsoft\Edge\Application\msedge.exe'
)
foreach ($b in $browsers) {
    if (Test-Path $b) {
        Start-Process -FilePath $b -ArgumentList $url
        $opened = $true
        break
    }
}
if (-not $opened) {
    Start-Process -FilePath 'explorer.exe' -ArgumentList $url
}

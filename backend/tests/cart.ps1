param([string]$BaseUrl = 'http://127.0.0.1:8080')

$ErrorActionPreference = 'Stop'
$cookies = [IO.Path]::GetTempFileName()
$outputFile = [IO.Path]::GetTempFileName()
$watermelon = '44130700-0000-4000-8000-000000000003'
$ultraWhite = '44130700-0000-4000-8000-000000000002'
$username = 'cart_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$password = 'example-passphrase-123'

function Invoke-CartCheck {
    param([string]$Method, [string]$Path, [int]$Expected, [hashtable]$Body,
        [string]$Form, [switch]$Restart)

    $flags = @('-sS', '--max-time', '15', '-b', $cookies, '-c', $cookies,
        '-X', $Method, '-o', $outputFile, '-w', '%{http_code}', "$BaseUrl/api/$Path")
    if ($Restart) { $flags += '--junk-session-cookies' }
    if ($Method -ne 'GET' -and $csrfHeader) { $flags += @('-H', $csrfHeader) }
    if ($Form) { $flags += @('-d', $Form) }
    if ($Body) {
        $status = $Body | ConvertTo-Json -Compress | curl.exe @flags --json '@-'
    } else {
        $status = curl.exe @flags
    }
    if ($LASTEXITCODE -ne 0 -or $status -ne $Expected) {
        throw "$Method $Path expected HTTP $Expected, got $status"
    }
    Write-Host "PASS $Method $Path HTTP $status"
    $json = Get-Content -LiteralPath $outputFile -Raw -Encoding UTF8
    if ($json) { return ($json | ConvertFrom-Json) }
}

function Get-CartCsrfHeader {
    $csrf = Invoke-CartCheck GET auth/csrf 200
    return "$($csrf.headerName): $($csrf.token)"
}

function Assert-Cart {
    param($Cart, [int]$Count, [decimal]$Subtotal)
    if ($Cart.itemCount -ne $Count -or [decimal]$Cart.subtotal -ne $Subtotal) {
        throw "Expected $Count items with subtotal $Subtotal"
    }
}

try {
    $csrfHeader = $null
    Assert-Cart (Invoke-CartCheck GET cart 200) 0 0
    $add = @{ itemId = $watermelon; quantity = 1 }
    $null = Invoke-CartCheck POST cart/items 403 $add
    $csrfHeader = Get-CartCsrfHeader
    $null = Invoke-CartCheck POST cart/items 404 @{ itemId = [guid]::Empty.ToString(); quantity = 1 }
    $null = Invoke-CartCheck POST cart/items 400 @{ itemId = $watermelon; quantity = 0 }
    Assert-Cart (Invoke-CartCheck POST cart/items 200 $add) 1 3.79
    Assert-Cart (Invoke-CartCheck POST cart/items 200 $add) 2 7.58

    # Drop session cookies as a browser restart would, retaining the seven-day cart.
    Assert-Cart (Invoke-CartCheck GET cart 200 -Restart) 2 7.58
    $csrfHeader = Get-CartCsrfHeader
    $null = Invoke-CartCheck POST auth/register 201 @{ username = $username; password = $password }
    $null = Invoke-CartCheck POST auth/login 200 -Form "username=$username&password=$password"
    $csrfHeader = Get-CartCsrfHeader
    Assert-Cart (Invoke-CartCheck GET cart 200) 2 7.58
    Assert-Cart (Invoke-CartCheck PUT "cart/items/$watermelon" 200 @{ quantity = 3 }) 3 11.37
    $null = Invoke-CartCheck PUT "cart/items/$watermelon" 400 @{ quantity = -1 }
    $null = Invoke-CartCheck PUT "cart/items/$ultraWhite" 404 @{ quantity = 1 }
    Assert-Cart (Invoke-CartCheck POST cart/items 200 @{ itemId = $ultraWhite; quantity = 1 }) 4 14.86

    $null = Invoke-CartCheck POST auth/logout 204
    $null = Invoke-CartCheck GET auth/me 401
    Assert-Cart (Invoke-CartCheck GET cart 200) 4 14.86
    $csrfHeader = Get-CartCsrfHeader
    Assert-Cart (Invoke-CartCheck DELETE "cart/items/$watermelon" 200) 1 3.49
    $null = Invoke-CartCheck DELETE "cart/items/$watermelon" 404
    Assert-Cart (Invoke-CartCheck DELETE "cart/items/$ultraWhite" 200) 0 0
    Assert-Cart (Invoke-CartCheck GET cart 200) 0 0
} finally {
    Remove-Item -LiteralPath $cookies, $outputFile
}

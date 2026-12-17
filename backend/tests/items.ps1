param([string]$BaseUrl = 'http://127.0.0.1:8080')

$ErrorActionPreference = 'Stop'

function Invoke-ItemCheck {
    param([string]$Suffix = '', [int]$Expected = 200)

    $result = curl.exe -sS --max-time 15 -w '\n%{http_code}' "$BaseUrl/api/items$Suffix"
    if ($LASTEXITCODE -ne 0 -or $result[-1] -ne $Expected) {
        throw "GET /api/items$Suffix expected HTTP $Expected, got $result"
    }
    $body = ($result[0..($result.Count - 2)] -join '') | ConvertFrom-Json
    if ($Expected -ge 400 -and !$body.message) { throw 'Missing error message' }
    Write-Host "PASS GET /api/items$Suffix HTTP $Expected"
    return $body
}

function Assert-Models {
    param([string]$Query, [string]$Expected)
    $items = @(Invoke-ItemCheck $Query)
    if (($items.model -join ',') -ne $Expected) { throw "Unexpected products for $Query" }
}

$all = @(Invoke-ItemCheck)
if ($all.Count -ne 20 -or $all[0].name -ne 'Mango Loco') { throw 'Unexpected default catalogue' }

Assert-Models '?brand=Monster&sort=name&direction=desc' 'Ultra White,Ultra Watermelon,Original,Mango Loco'
Assert-Models '?brand=Monster&sort=price&direction=asc' 'Ultra White,Ultra Watermelon,Mango Loco,Original'
Assert-Models '?brand=Monster&sort=price&direction=desc' 'Mango Loco,Original,Ultra Watermelon,Ultra White'
Assert-Models '?category=classic&category=Energy%20drinks&brand=Monster&sort=price' 'Ultra White,Ultra Watermelon,Mango Loco,Original'
Assert-Models '?category=Energy%20drinks&brand=monster&model=ultra%20white' 'Ultra White'
Assert-Models '?brand=Ghost&model=Ultra%20White' ''
Assert-Models '?search=MaNgo&brand=Monster' 'Mango Loco'
Assert-Models '?q=mango' 'Mango Loco,Tropical Mango'
Assert-Models '?search=silver&q=mango' 'Pure Zero Silver Ice'
Assert-Models '?q=%25' ''

foreach ($item in $all) {
    if (!$item.drink.flavour -or $null -eq $item.stock -or
        $item.imageUrl -notlike '/images/products/*' -or
        !(Test-Path -LiteralPath "$PSScriptRoot/../../frontend/public$($item.imageUrl)")) {
        throw "Missing flavour, image or stock for $($item.name)"
    }
}
foreach ($path in '/api/images/classic.svg','/api/images/juice.svg','/api/images/zero-sugar.svg') {
    $result = curl.exe -sS --max-time 15 -w '\n%{http_code}' "$BaseUrl$path"
    if ($LASTEXITCODE -ne 0 -or $result[-1] -ne 200 -or $result[0] -notmatch '<svg') {
        throw "Missing SVG at $path"
    }
    Write-Host "PASS GET $path HTTP 200"
}

$details = Invoke-ItemCheck "/$($all[0].id)"
if (!$details.description -or $details.id -ne $all[0].id -or $details.price -ne 3.99 -or
    $details.brand -ne 'Monster' -or $details.model -ne 'Mango Loco' -or
    $details.stock -ne $all[0].stock -or $details.imageUrl -ne '/images/products/monster/monster-mango-loco.jpg') {
    throw 'Unexpected product details'
}

$null = Invoke-ItemCheck '?sort=rating' 400
$null = Invoke-ItemCheck '?direction=sideways' 400
$null = Invoke-ItemCheck '/bad-id' 400
$null = Invoke-ItemCheck '/00000000-0000-0000-0000-000000000000' 404

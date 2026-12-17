# Run after mvnw verify. Only the disposable database receives the test administrator.
param([int]$Port = 18080, [switch]$All, [switch]$Browser)

$ErrorActionPreference = 'Stop'
$backend = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$jar = Get-Item (Join-Path $backend 'target\backend-0.0.1-SNAPSHOT.jar')
$java = Join-Path $env:JAVA_HOME 'bin\java.exe'
$base = "http://127.0.0.1:$Port/api"
$owner = [IO.Path]::GetTempFileName()
$buyer = [IO.Path]::GetTempFileName()
$bodyFile = [IO.Path]::GetTempFileName()
$tokens = @{}
$server = $null
$container = $null
$previousPassword = $env:SPRING_DATASOURCE_PASSWORD
$previousPostgres = $env:POSTGRES_PASSWORD

function Invoke-StoreCheck {
    param([string]$JarFile, [string]$Method, [string]$Path, [int]$Expected,
        [hashtable]$Body, [string]$Form)

    $flags = @('-sS', '--max-time', '15', '-b', $JarFile, '-c', $JarFile,
        '-X', $Method, '-o', $bodyFile, '-w', '%{http_code}', "$base/$Path")
    if ($Method -ne 'GET') { $flags += @('-H', $tokens[$JarFile]) }
    if ($Form) { $flags += @('-d', $Form) }
    if ($Body) {
        $status = $Body | ConvertTo-Json -Compress -Depth 4 | curl.exe @flags --json '@-'
    } else {
        $status = curl.exe @flags
    }
    if ($LASTEXITCODE -ne 0 -or $status -ne $Expected) {
        $reason = (Get-Content -LiteralPath $bodyFile -Raw -Encoding UTF8 | ConvertFrom-Json).message
        throw "$Method $Path expected HTTP $Expected, got $status $reason"
    }
    Write-Host "PASS $Method $Path HTTP $Expected"
    $json = Get-Content -LiteralPath $bodyFile -Raw -Encoding UTF8
    if ($json) { return ($json | ConvertFrom-Json) }
}

function Set-StoreToken([string]$JarFile) {
    $csrf = Invoke-StoreCheck $JarFile GET auth/csrf 200
    $tokens[$JarFile] = "$($csrf.headerName): $($csrf.token)"
}

try {
    if (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue) {
        throw "Test port $Port is busy"
    }
    $env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString('N')
    $container = docker run --rm -d -p 127.0.0.1::5432 -e POSTGRES_USER=ecommerce -e POSTGRES_PASSWORD postgres:18-alpine
    if ($LASTEXITCODE -ne 0 -or $container -notmatch '^[0-9a-f]{64}$') { throw 'Test database failed' }
    $dbPort = (docker port $container 5432/tcp).Split(':')[-1]
    if ($dbPort -notmatch '^\d+$') { throw 'Missing PostgreSQL port' }
    $env:SPRING_DATASOURCE_PASSWORD = $env:POSTGRES_PASSWORD
    $server = Start-Process -FilePath $java -WindowStyle Hidden -WorkingDirectory $backend -PassThru -ArgumentList @(
        '-jar', "target/$($jar.Name)", '--server.address=127.0.0.1', "--server.port=$Port", '--DEMO_ADMIN=true',
        "--spring.datasource.url=jdbc:postgresql://127.0.0.1:$dbPort/ecommerce", '--spring.datasource.username=ecommerce')
    for ($i = 0; $i -lt 50; $i++) {
        if ($server.HasExited) { throw 'Test backend exited' }
        $health = curl.exe -s -o NUL -w '%{http_code}' --max-time 1 "$base/health"
        if ($health -eq 204) { break }
        Start-Sleep -Milliseconds 300
    }
    if ($server.HasExited -or $health -ne 204) { throw 'Test backend unavailable' }

    $password = 'test-only-passphrase'
    $null = Invoke-StoreCheck $buyer GET admin/users 401
    $null = Invoke-StoreCheck $buyer GET profile 401
    $null = Invoke-StoreCheck $buyer GET orders 401
    Set-StoreToken $owner
    Set-StoreToken $buyer
    $null = Invoke-StoreCheck $owner POST auth/login 401 -Form "username=admin&password=$password"
    $profile = @{
        fullName='Alex Chen'
        shipping=@{recipientName='Alex';addressLine1='1 Test';city='Toronto';postalCode='M3J 1P3';country='Canada'}
        payment=@{token='TEST_DECLINE';expiryMonth=12;expiryYear=2099}
    }
    $null = Invoke-StoreCheck $buyer POST auth/register 400 @{ username='buyer'; password=$password; profile=@{fullName=''} }
    $customer = Invoke-StoreCheck $buyer POST auth/register 201 @{
        username='buyer'; password=$password; role='ADMIN'; profile=$profile
    }
    if ($customer.profile) { throw 'Registration exposed the private profile' }
    $null = Invoke-StoreCheck $owner POST auth/login 200 -Form 'username=admin&password=Canopy-Admin-4413'
    $null = Invoke-StoreCheck $buyer POST auth/login 200 -Form "username=buyer&password=$password"
    Set-StoreToken $owner
    Set-StoreToken $buyer

    $admin = Invoke-StoreCheck $owner GET auth/me 200
    if ($admin.username -ne 'admin' -or $admin.role -ne 'ADMIN' -or
        (Invoke-StoreCheck $buyer GET auth/me 200).role -ne 'USER') { throw 'Incorrect session role' }

    foreach ($area in 'users','inventory','sales') {
        $null = Invoke-StoreCheck $buyer GET "admin/$area" 403
    }
    $accounts = Invoke-StoreCheck $owner GET admin/users 200
    if ($accounts.Count -ne 2) { throw "Expected two accounts, got $($accounts.Count)" }
    foreach ($account in $accounts) {
        if ($account.PSObject.Properties.Name -contains 'passwordHash') { throw 'Password hash exposed' }
    }
    $null = Invoke-StoreCheck $owner PATCH "admin/users/$($admin.id)" 409 @{enabled=$false}
    $accountPath = "admin/users/$($customer.id)"
    $null = Invoke-StoreCheck $owner PATCH $accountPath 200 @{enabled=$false}
    $null = Invoke-StoreCheck $buyer GET auth/me 403
    $null = Invoke-StoreCheck $buyer POST auth/login 401 -Form "username=buyer&password=$password"
    $null = Invoke-StoreCheck $owner PATCH $accountPath 200 @{enabled=$true}
    $null = Invoke-StoreCheck $buyer POST auth/login 200 -Form "username=buyer&password=$password"
    Set-StoreToken $buyer

    $profilePath = "$accountPath/profile"
    $null = Invoke-StoreCheck $owner GET profile 404
    $null = Invoke-StoreCheck $buyer GET $profilePath 403
    $null = Invoke-StoreCheck $buyer PUT $profilePath 403 $profile
    $null = Invoke-StoreCheck $owner PUT 'admin/users/00000000-0000-0000-0000-000000000000/profile' 404 $profile
    $null = Invoke-StoreCheck $buyer PUT profile 400 @{fullName=''}
    if ((Invoke-StoreCheck $buyer GET profile 200).fullName -ne 'Alex Chen') { throw 'Profile was not saved' }
    $profile.fullName = 'Alex Li'
    $null = Invoke-StoreCheck $buyer PUT profile 200 $profile
    if ((Invoke-StoreCheck $owner GET $profilePath 200).fullName -ne 'Alex Li') { throw 'Profile edit missing' }

    $product = @{name='Peach Fizz 8-Pack'; brand='Orbit'; model='PF8'; category='Classic'
        price=20; stock=-1; description='Eight cans of peach energy drink'}
    $null = Invoke-StoreCheck $owner POST admin/inventory 400 $product
    $product.stock = 4
    $product.drink = @{flavour='Peach'; sizeMl=-1; image='/images/can-placeholder.svg'}
    $null = Invoke-StoreCheck $owner POST admin/inventory 400 $product
    $product.drink.sizeMl = 355
    $item = Invoke-StoreCheck $owner POST admin/inventory 201 $product
    if ($item.drink.flavour -ne 'Peach') { throw 'Missing drink details' }
    $inventoryPath = "admin/inventory/$($item.id)"
    $product.price = 25
    $null = Invoke-StoreCheck $owner PUT $inventoryPath 200 $product
    if ((Invoke-StoreCheck $buyer GET "items/$($item.id)" 200).drink.sizeMl -ne 355) { throw 'Missing size' }
    $null = Invoke-StoreCheck $buyer POST cart/items 200 @{itemId=$item.id;quantity=2}
    $saved = @{useSavedShipping=$true;useSavedPayment=$true}
    $null = Invoke-StoreCheck $buyer POST cart/checkout 400 ($saved + @{shipping=$profile.shipping})
    $decline = Invoke-StoreCheck $buyer POST cart/checkout 402 $saved
    if ($decline.message -ne 'Credit Card Authorization Failed.' -or
        (Invoke-StoreCheck $buyer GET cart 200).itemCount -ne 2 -or
        @(Invoke-StoreCheck $buyer GET orders 200).Count -ne 0) { throw 'Unexpected decline result' }
    $profile.payment.token = 'TEST_APPROVE'
    $null = Invoke-StoreCheck $owner PUT $profilePath 200 $profile
    $receipt = Invoke-StoreCheck $buyer POST cart/checkout 201 $saved
    if ($receipt.total -ne 50 -or $receipt.status -ne 'PLACED' -or $receipt.items[0].itemId -ne $item.id -or
        $receipt.items[0].quantity -ne 2 -or (Invoke-StoreCheck $buyer GET cart 200).itemCount -ne 0) {
        throw 'Incorrect sale receipt or cart'
    }
    $orders = @(Invoke-StoreCheck $buyer GET orders 200)
    if ($orders.Count -ne 1 -or $orders[0].id -ne $receipt.orderId) { throw 'Purchase missing' }
    $purchasePath = "orders/$($receipt.orderId)"
    $null = Invoke-StoreCheck $owner GET $purchasePath 404
    if (@(Invoke-StoreCheck $owner GET "orders?userId=$($customer.id)" 200).Count) { throw 'Order list leaked' }
    $stock = Invoke-StoreCheck $owner GET admin/inventory 200
    if (($stock | Where-Object id -eq $item.id).stock -ne 2) { throw 'Stock was not deducted' }
    $null = Invoke-StoreCheck $owner GET 'admin/sales?productId=invalid' 400
    if (@(Invoke-StoreCheck $owner GET 'admin/sales?productId=00000000-0000-0000-0000-000000000000' 200).Count) {
        throw 'Unexpected sales for unknown product'
    }
    $sales = Invoke-StoreCheck $owner GET "admin/sales?status=PLACED&userId=$($customer.id)&productId=$($item.id)" 200
    if ($sales.id -ne $receipt.orderId) { throw 'Order missing from sales' }
    $path = "admin/sales/$($receipt.orderId)"
    $null = Invoke-StoreCheck $owner DELETE $inventoryPath 204
    $null = Invoke-StoreCheck $buyer GET "items/$($item.id)" 404
    $null = Invoke-StoreCheck $owner PATCH $path 200 @{status='CANCELLED'}
    $null = Invoke-StoreCheck $owner PATCH $path 409 @{status='CANCELLED'}
    $details = Invoke-StoreCheck $owner GET $path 200
    if ($details.sale.status -ne 'CANCELLED' -or $details.items[0].name -ne 'Peach Fizz 8-Pack' -or
        $details.history[0].changedBy -ne 'admin') { throw 'Missing sales history' }
    $stock = Invoke-StoreCheck $owner GET admin/inventory 200
    if (($stock | Where-Object id -eq $item.id).stock -ne 4) { throw 'Stock was not restored exactly once' }
    $purchase = Invoke-StoreCheck $buyer GET $purchasePath 200
    if ($purchase.sale.status -ne 'CANCELLED' -or $purchase.shipping.city -ne 'Toronto' -or
        $purchase.items[0].unitPrice -ne 25 -or $purchase.PSObject.Properties.Name -contains 'history') {
        throw 'Incorrect customer order details'
    }
    $null = Invoke-StoreCheck $buyer GET "$inventoryPath/history" 403
    $null = Invoke-StoreCheck $owner GET 'admin/inventory/00000000-0000-0000-0000-000000000000/history' 404
    $history = @(Invoke-StoreCheck $owner GET "$inventoryPath/history" 200)
    if (($history.stock -join ',') -ne '4,2,2,4' -or $history[0].previousStock -ne 2 -or $history[0].active) {
        throw 'Incorrect history for checkout, archive and cancellation'
    }

    if ($All) {
        foreach ($suite in 'items','auth','cart','checkout') {
            & (Join-Path $PSScriptRoot "$suite.ps1") -BaseUrl "http://127.0.0.1:$Port"
        }
    }
    if ($Browser) {
        node "$PSScriptRoot/../../frontend/tests/storefront.cjs" $Port
        if ($LASTEXITCODE -ne 0) { throw 'Storefront browser checks failed' }
    }
} finally {
    if ($server -and !$server.HasExited) { $server.Kill(); $server.WaitForExit() }
    if ($container -match '^[0-9a-f]{64}$') { docker stop --time 5 $container | Out-Null }
    $env:POSTGRES_PASSWORD = $previousPostgres
    $env:SPRING_DATASOURCE_PASSWORD = $previousPassword
    Remove-Item -LiteralPath $owner, $buyer, $bodyFile
}

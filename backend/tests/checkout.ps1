param([string]$BaseUrl = 'http://127.0.0.1:8080')

$ErrorActionPreference = 'Stop'
$cookies = [IO.Path]::GetTempFileName()
$outputFile = [IO.Path]::GetTempFileName()
$username = 'buyer_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$password = 'example-passphrase-123'
$checkoutKey = [guid]::NewGuid().ToString()
$watermelon = @{ itemId = '44130700-0000-4000-8000-000000000003'; quantity = 2 }
$checkout = @{
    shipping = @{
        recipientName = 'Test Recipient'; addressLine1 = '10 Example Road'
        city = 'Toronto'; region = 'ON'; postalCode = 'M3J 1P3'; country = 'Canada'
    }
    card = @{
        cardholderName = 'Test Cardholder'; number = '4242424242424242'
        expiryMonth = 12; expiryYear = (Get-Date).Year + 2; cvv = '837'
    }
}

function Invoke-CheckoutCheck {
    param([string]$Path, [int]$Expected, [hashtable]$Body, [string]$Form, [switch]$SkipCsrf)

    $flags = @('-sS', '--max-time', '15', '-b', $cookies, '-c', $cookies,
        '-o', $outputFile, '-w', '%{http_code}', "$BaseUrl/api/$Path")
    if (($Body -or $Form) -and !$SkipCsrf) {
        $flags += @('-H', "$($csrf.headerName): $($csrf.token)")
    }
    if ($Path -eq 'cart/checkout') { $flags += @('-H', "Idempotency-Key: $checkoutKey") }
    if ($Form) { $flags += @('-d', $Form) }
    if ($Body) {
        $status = $Body | ConvertTo-Json -Depth 4 -Compress | curl.exe @flags --json '@-'
    } else {
        $status = curl.exe @flags
    }
    if ($LASTEXITCODE -ne 0 -or $status -ne $Expected) {
        throw "$Path expected HTTP $Expected, got $status"
    }
    $json = Get-Content -LiteralPath $outputFile -Raw -Encoding UTF8
    if ($Path -eq 'cart/checkout' -and $json -match '4242424242424242|4000000000000002|cvv|Test Cardholder') {
        throw 'Checkout response exposed card data'
    }
    Write-Host "PASS $Path HTTP $status"
    if ($json) { return ($json | ConvertFrom-Json) }
}

try {
    $csrf = Invoke-CheckoutCheck auth/csrf 200
    $null = Invoke-CheckoutCheck cart/items 200 $watermelon
    $null = Invoke-CheckoutCheck cart/checkout 401 $checkout
    $null = Invoke-CheckoutCheck auth/register 201 @{ username = $username; password = $password }
    $null = Invoke-CheckoutCheck auth/login 200 -Form "username=$username&password=$password"
    $csrf = Invoke-CheckoutCheck auth/csrf 200
    $null = Invoke-CheckoutCheck cart/checkout 403 $checkout -SkipCsrf
    $checkout.shipping.city = ''
    $null = Invoke-CheckoutCheck cart/checkout 400 $checkout
    $checkout.shipping.city = 'Toronto'
    $checkout.card.number = '4000000000000002'
    $null = Invoke-CheckoutCheck cart/checkout 402 $checkout
    $cart = Invoke-CheckoutCheck cart 200
    if ($cart.itemCount -ne 2) { throw 'Checkout failure changed the cart' }

    $checkout.card.number = '4242424242424242'
    $receipt = Invoke-CheckoutCheck cart/checkout 201 $checkout
    if (!$receipt.orderId -or [decimal]$receipt.total -ne 7.58 -or $receipt.paymentStatus -ne 'SIMULATED_APPROVED') {
        throw 'Unexpected order receipt'
    }
    if ((Invoke-CheckoutCheck cart 200).itemCount -ne 0) { throw 'Successful checkout did not clear the cart' }
    $null = Invoke-CheckoutCheck cart/checkout 400 $checkout
    $null = Invoke-CheckoutCheck cart/items 200 $watermelon
    $null = Invoke-CheckoutCheck cart/checkout 409 $checkout
    if ((Invoke-CheckoutCheck cart 200).itemCount -ne 2) { throw 'Duplicate request cleared the new cart' }
} finally {
    Remove-Item -LiteralPath $cookies, $outputFile
}

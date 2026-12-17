param([string]$BaseUrl = 'http://127.0.0.1:8080')

$ErrorActionPreference = 'Stop'
$cookies = [IO.Path]::GetTempFileName()
$outputFile = [IO.Path]::GetTempFileName()
$username = 'test_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$password = 'example-passphrase-123'

function Invoke-AuthCheck {
    param([string]$Endpoint, [int]$Expected, [string[]]$Options = @(), [string]$Json)

    $flags = @('-sS', '--max-time', '15', '-b', $cookies, '-c', $cookies,
        '-o', $outputFile, '-w', '%{http_code}', "$BaseUrl/api/auth/$Endpoint") + $Options
    if ($Json) {
        $status = $Json | curl.exe @flags --json '@-'
    } else {
        $status = curl.exe @flags
    }
    if ($LASTEXITCODE -ne 0 -or $status -ne $Expected) {
        throw "$Endpoint expected HTTP $Expected, got $status"
    }
    Write-Host "PASS $Endpoint HTTP $status"
    $body = Get-Content -LiteralPath $outputFile -Raw -Encoding UTF8
    if ($body) { return ($body | ConvertFrom-Json) }
}

function Get-CsrfHeader {
    $csrf = Invoke-AuthCheck csrf 200
    if (!$csrf.token -or !$csrf.headerName) { throw 'Missing CSRF token or header name' }
    return "$($csrf.headerName): $($csrf.token)"
}

function Assert-Account {
    param($Account)
    if ($Account.username -ne $username -or !$Account.id -or !$Account.createdAt -or
        ($Account.PSObject.Properties.Name -join ',') -match 'password') {
        throw 'Unexpected account response'
    }
}

try {
    $registration = @{username = $username; password = $password} | ConvertTo-Json -Compress
    $invalid = @{username = $username; password = 'short'} | ConvertTo-Json -Compress
    $null = Invoke-AuthCheck me 401
    $null = Invoke-AuthCheck register 403 -Json $registration
    $headers = @('-H', (Get-CsrfHeader))
    $null = Invoke-AuthCheck register 400 $headers $invalid
    $account = Invoke-AuthCheck register 201 $headers $registration
    Assert-Account $account
    $null = Invoke-AuthCheck register 409 $headers $registration
    $null = Invoke-AuthCheck me 401

    $wrong = Invoke-AuthCheck login 401 ($headers + @('-d', "username=$username&password=wrong"))
    $unknown = Invoke-AuthCheck login 401 ($headers + @('-d', "username=missing_$username&password=$password"))
    if (!$wrong.message -or $wrong.message -ne $unknown.message) { throw 'Inconsistent login errors' }
    $null = Invoke-AuthCheck login 200 ($headers + @('-d', "username=$username&password=$password"))
    $current = Invoke-AuthCheck me 200
    Assert-Account $current
    if ($current.id -ne $account.id) { throw 'Unexpected session identity' }

    # Login rotates the CSRF token. The old token must not end the new session.
    $null = Invoke-AuthCheck logout 403 ($headers + @('-X', 'POST'))
    $null = Invoke-AuthCheck logout 204 @('-X', 'POST', '-H', (Get-CsrfHeader))
    $null = Invoke-AuthCheck me 401
} finally {
    Remove-Item -LiteralPath $cookies, $outputFile
}

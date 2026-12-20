$body = @{
    email = "test@example.com"
    username = "testuser123"
    password = "TestPass123!"
    conPassword = "TestPass123!"
    phone = "1234567890"
    work = "Developer"
    role = "mentee"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "http://localhost:5000/register" -Method Post -Body $body -ContentType "application/json"
    Write-Host "Success:" -ForegroundColor Green
    $response | ConvertTo-Json
} catch {
    Write-Host "Error:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.Exception.Response) {
        $streamReader = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
        $errorBody = $streamReader.ReadToEnd()
        Write-Host "Error Body: $errorBody"
    }
}

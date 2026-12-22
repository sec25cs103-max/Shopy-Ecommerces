@echo off
echo Checking Shopy API...
powershell -NoProfile -Command "try { $r=Invoke-RestMethod 'http://127.0.0.1:5000/api/health' -TimeoutSec 5; Write-Host 'API OK:' ($r | ConvertTo-Json -Compress) -ForegroundColor Green } catch { Write-Host 'API NOT REACHABLE. Start MongoDB and run START-BACKEND-WINDOWS.bat.' -ForegroundColor Red; Write-Host $_.Exception.Message; exit 1 }"
pause

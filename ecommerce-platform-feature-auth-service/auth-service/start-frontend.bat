@echo off
cd /d "C:\Users\issam\Downloads\my-full-stack\full-stack-fastapi-template\frontend"
echo Installing npm dependencies...
call npm install
echo.
echo Starting React Frontend Dev Server on http://localhost:5173
echo.
call npm run dev
pause

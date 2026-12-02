@echo off
setlocal
cd /d "%~dp0"

echo ===================================================
echo  TodoFlow AI Rules - Windows Link Setup (Cách 1)
echo  Dong bo CLAUDE.md & .claude\skills cho Antigravity
echo ===================================================
echo.

if not exist "CLAUDE.md" (
    echo [LOI] Khong tim thay CLAUDE.md trong thu muc hien tai!
    pause
    exit /b 1
)

if exist ".antigravityrules" (
    del /f /q ".antigravityrules"
)
mklink /H ".antigravityrules" "CLAUDE.md"

if not exist ".agent" (
    mkdir ".agent"
)
if exist ".agent\skills" (
    rmdir ".agent\skills"
)
mklink /J ".agent\skills" ".claude\skills"

echo.
echo [THANH CONG] Da tao lien ket xong!
echo  - .antigravityrules  <===>  CLAUDE.md (Hard Link)
echo  - .agent\skills      <===>  .claude\skills (Directory Junction)
echo.
echo Ban chi can sua file trong CLAUDE.md hoac .claude\skills,
echo ca Claude va Google Antigravity IDE deu tu dong doc ban moi nhat.
pause


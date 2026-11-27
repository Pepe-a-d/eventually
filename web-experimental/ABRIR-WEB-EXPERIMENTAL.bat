@echo off
title Eventually - web experimental
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 goto con_py
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" goto con_312
if exist "%LOCALAPPDATA%\Programs\Python\Python314\python.exe" goto con_314
where python >nul 2>nul
if %errorlevel%==0 goto con_python
echo.
echo   No encuentro Python en este ordenador.
echo   Dile a Claude: "el .bat de la web experimental no encuentra Python".
goto fin

:con_py
py -3 servidor.py
goto fin

:con_312
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" servidor.py
goto fin

:con_314
"%LOCALAPPDATA%\Programs\Python\Python314\python.exe" servidor.py
goto fin

:con_python
python servidor.py
goto fin

:fin
echo.
pause

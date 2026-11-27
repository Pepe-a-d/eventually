@echo off
title Eventually - web experimental A DISTANCIA (cierra esta ventana para cortar el enlace)
cd /d "%~dp0"

where py >nul 2>nul
if %errorlevel%==0 goto con_py
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" goto con_312
if exist "%LOCALAPPDATA%\Programs\Python\Python314\python.exe" goto con_314
where python >nul 2>nul
if %errorlevel%==0 goto con_python
echo.
echo   No encuentro Python en este ordenador.
echo   Dile a Claude: "el .bat de la web a distancia no encuentra Python".
goto fin

:con_py
py -3 a_distancia.py
goto fin

:con_312
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" a_distancia.py
goto fin

:con_314
"%LOCALAPPDATA%\Programs\Python\Python314\python.exe" a_distancia.py
goto fin

:con_python
python a_distancia.py
goto fin

:fin
echo.
pause

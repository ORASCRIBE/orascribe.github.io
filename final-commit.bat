@echo off
cd "D:\Ohidur's Project\ORASCRIBE\Website\orascribe.github.io"
echo Checking git status...
git status
echo.
echo Adding all changed files...
git add --all
echo.
echo Creating commit...
git commit -m "fix: ORASCRIBE website layout regressions - hero padding, header z-index, GSAP/ScrollTrigger/Lenis init, #clients anchors, build-lint pipeline"
echo.
echo Push origin main...
git push origin main
echo.
echo Commit complete!
pause
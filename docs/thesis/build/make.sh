#!/usr/bin/env bash
# Builds the thesis docx, lets Word update the TOC/lists and export a PDF, then rebuilds with the page count.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-Master_Thesis_Ustemirov_draft_v4}"
VBS=/mnt/c/Users/O.Ustemirov/AppData/Local/Temp/thesisbuild/word.vbs
[ -d node_modules ] || npm install docx marked@12 --no-audit --no-fund --silent
word() { cscript.exe //nologo "$(wslpath -w "$VBS")" "$(wslpath -w "$PWD/../$OUT.docx")" "$(wslpath -w "$PWD/../$OUT.pdf")" | tr -d '\r'; }
node build-thesis.js "../$OUT.docx"
P=$(word | sed -n 's/^PAGES=\([0-9]*\).*/\1/p')
PAGES_TOTAL=$P node build-thesis.js "../$OUT.docx"
word > word.out; head -1 word.out

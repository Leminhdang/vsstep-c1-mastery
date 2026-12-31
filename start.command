#!/bin/bash
cd "$(dirname "$0")"
echo "Đang khởi động VSTEP C1 Mastery (OU/ELO) tại http://localhost:8080 ..."
(sleep 1 && open "http://localhost:8080") &
python3 -m http.server 8080

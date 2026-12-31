#!/bin/bash
# Записать всё, чего ещё нет, одной программой: bash tools/voice/night.sh   (остановить: bash tools/voice/night.sh stop; за компьютером никого: bash tools/voice/night.sh fast)
# Работает и без присмотра: при нехватке памяти выгружается, ждёт и продолжает с того же места. PY = python с пакетами mlx-audio
cd "$(dirname "$0")"; mkdir -p master; export HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1
[ "$1" = en ] && export EN=1 && shift   # английская очередь: bash tools/voice/night.sh en [fast]
if [ "$1" = stop ]; then kill $(cat master/night.pid) $(cat master/work.pid) 2>/dev/null; pkill -f 'python (record.py all|design.py)'; echo остановлено; exit; fi
echo $$ > master/night.pid; [ -f master/py ] && PY=$(cat master/py); PY=${PY:-python3}
RUN='caffeinate -i taskpolicy -c utility'; [ "$1" = fast ] && export FAST=1 && RUN='caffeinate -i'   # fast: за компьютером никого
free() { memory_pressure -Q | grep -o '[0-9]*%' | tr -d %; }
go() { while :; do
  while [ "$(free)" -lt 65 ]; do sleep 60; done   # Drama 3 просит 24 ГБ
  $RUN "$PY" "$@" >> master/night.log 2>&1 & echo $! > master/work.pid; wait $!; [ $? = 75 ] || break; sleep 300; done; }
NEED=$("$PY" -c "import json,os;print(','.join(v for v,c in json.load(open('script.json'))['cast'].items() if not os.path.exists(f'master/ref/{v}.wav') and not os.path.exists(f'cast/{v}.mp3')))")
[ -n "$NEED" ] && go design.py "$NEED" 5
go record.py all 2
echo конец >> master/night.log

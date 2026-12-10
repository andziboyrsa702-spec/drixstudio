#!/usr/bin/env bash
set -euo pipefail

container="drix-rtmp-ingest-ci"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$container" -p 1935:1935 alfg/nginx-rtmp:latest >/dev/null
for attempt in $(seq 1 30); do
  if nc -z 127.0.0.1 1935; then break; fi
  sleep 1
done
nc -z 127.0.0.1 1935

publish_fixture() {
  ffmpeg -hide_banner -loglevel error -re \
    -f lavfi -i "testsrc2=size=320x180:rate=24" \
    -f lavfi -i "sine=frequency=440:sample_rate=48000" \
    -t 3 -c:v libx264 -preset ultrafast -pix_fmt yuv420p -g 48 \
    -c:a aac -b:a 96k -f flv "rtmp://127.0.0.1/stream/drix-ci"
}

publish_fixture
docker restart "$container" >/dev/null
for attempt in $(seq 1 30); do
  if nc -z 127.0.0.1 1935; then break; fi
  sleep 1
done
nc -z 127.0.0.1 1935
publish_fixture

logs="$(docker logs "$container" 2>&1)"
printf '%s\n' "$logs"
printf '%s' "$logs" | grep -qi "publish"
echo "RTMP INGEST SMOKE PASS: two fresh FFmpeg publishing sessions accepted around an ingest restart."

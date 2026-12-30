FROM caddy:2.11-alpine
RUN addgroup -g 10001 ledger && adduser -D -H -G ledger -u 10001 ledger && mkdir -p /config/caddy /data/caddy && chown -R ledger:ledger /config /data
COPY deploy/Caddyfile /etc/caddy/Caddyfile
USER 10001:10001

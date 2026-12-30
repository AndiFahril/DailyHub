FROM postgres:17-bookworm
RUN mkdir -p /backups && chown postgres:postgres /backups && chmod 700 /backups
COPY deploy/*.sh /opt/ledger/
USER postgres
ENTRYPOINT ["sh","/opt/ledger/schedule.sh"]

# nginx-prometheus-exporter sobre busybox.
# La imagen oficial no tiene shell ni wget, así que no admite healthcheck.
# Aquí solo se copia el mismo binario oficial a una base mínima que sí trae wget.
FROM nginx/nginx-prometheus-exporter:1.4.2 AS exporter

FROM busybox:1.37
COPY --from=exporter /usr/bin/nginx-prometheus-exporter /usr/bin/nginx-prometheus-exporter
USER 1001:1001
EXPOSE 9113
ENTRYPOINT ["/usr/bin/nginx-prometheus-exporter"]

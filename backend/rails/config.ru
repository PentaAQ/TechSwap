# This file is used by Rack-based servers to start the application.
require_relative "config/environment"

# Prometheus: Exporter responde GET /metrics (Nginx no enruta esta ruta: solo es
# interna) y Collector mide latencia, req/s y códigos HTTP del resto de peticiones.
# Puma corre en modo single (un proceso con hilos), así que basta el store en memoria.
require "prometheus/middleware/collector"
require "prometheus/middleware/exporter"
use Prometheus::Middleware::Exporter
use Prometheus::Middleware::Collector

run Rails.application
Rails.application.load_server

# TechSwap – Rails API (auth JWT, perfiles, foro, solicitudes de hardware)

# ---------- Etapa 1: compilar gems ----------
FROM ruby:3.3-slim AS build

ENV BUNDLE_DEPLOYMENT=1 \
    BUNDLE_WITHOUT="development:test" \
    BUNDLE_PATH=/usr/local/bundle

RUN apt-get update -qq \
    && apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev pkg-config \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /rails

COPY Gemfile Gemfile.lock ./
RUN gem install bundler -v "$(tail -1 Gemfile.lock | tr -d ' ')" --no-document \
    && bundle install \
    && rm -rf "${BUNDLE_PATH}"/ruby/*/cache

COPY . .
RUN bundle exec bootsnap precompile app/ config/ || true

# ---------- Etapa 2: imagen final ----------
FROM ruby:3.3-slim

ENV RAILS_ENV=production \
    BUNDLE_DEPLOYMENT=1 \
    BUNDLE_WITHOUT="development:test" \
    BUNDLE_PATH=/usr/local/bundle \
    PORT=3001

# libpq5: librería cliente de PostgreSQL que necesita la gem pg en tiempo de ejecución.
RUN apt-get update -qq \
    && apt-get install -y --no-install-recommends libpq5 libyaml-0-2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /rails

COPY --from=build /usr/local/bundle /usr/local/bundle
COPY --from=build /rails /rails

# Usuario sin privilegios con permiso de escritura solo donde Rails lo necesita.
RUN useradd --create-home --uid 1000 rails \
    && mkdir -p tmp/pids log storage \
    && chown -R rails:rails tmp log storage

USER rails

EXPOSE 3001

# Healthcheck sin curl: GET /health
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
    CMD ruby -rnet/http -e 'exit(Net::HTTP.get_response(URI("http://127.0.0.1:3001/health")).is_a?(Net::HTTPSuccess) ? 0 : 1)'

CMD ["bin/rails", "server", "-b", "0.0.0.0", "-p", "3001"]

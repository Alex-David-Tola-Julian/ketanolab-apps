FROM php:8.4-cli
RUN apt-get update && apt-get install -y --no-install-recommends libsqlite3-dev && docker-php-ext-install pdo_sqlite && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY apps/chiqui-market/ apps/chiqui-market/
RUN mkdir -p /app/runtime && chown -R 1000:1000 /app/runtime
USER 1000:1000
CMD ["php","-S","0.0.0.0:8081","-t","apps/chiqui-market/public","apps/chiqui-market/router.php"]

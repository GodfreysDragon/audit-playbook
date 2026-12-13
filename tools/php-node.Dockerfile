# The audit's image for PHP projects (tools.json, images.php): PHP 8.4 with the extensions a current Laravel
# project's locked packages ask for, Composer, and Node with npm for a front end built beside it.
# Built by hand, never by an audit run:  docker build -t <the tag in tools.json> -f php-node.Dockerfile <this folder>
# PHP's command-line memory limit is lifted, as the official Composer image does, so that a static analyser
# in a project's test script is not stopped at PHP's 128 MB default.
# Its three base images are the official ones and must already be present (docker pull, by hand).
FROM composer:2 AS composer
FROM node:24-slim AS node
FROM php:8.4-cli
RUN apt-get update \
 && apt-get install -y --no-install-recommends git unzip libzip-dev libicu-dev \
 && docker-php-ext-install -j"$(nproc)" sockets pcntl zip intl bcmath pdo_mysql \
 && rm -rf /var/lib/apt/lists/* \
 && echo "memory_limit=-1" > /usr/local/etc/php/conf.d/audit-tools.ini
COPY --from=composer /usr/bin/composer /usr/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
ENV COMPOSER_ALLOW_SUPERUSER=1
WORKDIR /work

FROM php:8.3-cli
# The install output is long, so it is printed only when a step fails.
RUN { pecl install pcov && docker-php-ext-enable pcov && apt-get update -qq && apt-get install -y -qq git unzip libicu-dev && docker-php-ext-install intl; } >/tmp/build.log 2>&1 || { cat /tmp/build.log; exit 1; }

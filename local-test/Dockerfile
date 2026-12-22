FROM php:8.3-apache

# msmtp relays PHP's mail() to the Mailpit container (local fake inbox).
RUN apt-get update \
 && apt-get install -y --no-install-recommends msmtp \
 && rm -rf /var/lib/apt/lists/*

COPY msmtprc /etc/msmtprc
RUN chmod 644 /etc/msmtprc \
 && echo 'sendmail_path = "/usr/bin/msmtp -t -i"' > /usr/local/etc/php/conf.d/mail.ini

# waitlist.php stores signups one level above the web root (/var/www/waitlist-data),
# like the home folder next to public_html on cPanel.
RUN mkdir -p /var/www/waitlist-data && chown www-data:www-data /var/www/waitlist-data

# Behave like cPanel: honour .htaccess files.
RUN sed -i 's/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf

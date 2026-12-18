#!/bin/bash
A=/var/www/espocrm
sudo cp ~/p54/auth.php /tmp/p54-auth.php; sudo chmod 644 /tmp/p54-auth.php
sudo -u www-data php /tmp/p54-auth.php $A

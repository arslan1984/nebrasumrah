#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p153; B=$HOME/p153-bak
R=$A/client/custom/src/views/c-package-booking/receipt6.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  case "$(sha $R)" in
    5eb28f0ddcdf6cb11e392080e96c0bff50bcff652bda4183484cae72003688f0|586dd26c134f7772613d922704e483fe5a6df963edddbb99f77647b66b1ac5da|fdab8df9a7e37ec9bd70b01e9db69c3751ac999df913bf4ee9c8159f45b06e7f|a082eb90dc7fef0c1bfc69c05f9360f11c7b4f1375ab9c45a169bdff78f804cd|82de15752ee9b1ef2fe2e614472db889108cee2ebf84e6036406f047f4456d0a|4ac3f3ec1c809c105a1e7028fdfbf1a468b9190344a6d4f2349fd29bd80c875a|ae412d0e30ad144396c389e03e052f14da9bec9406f15245c79fb11c8b3d7b29) ;;
    *) echo "STOP: receipt6.js on the server is not the p146 to p152 version. Nothing changed."; exit 1;;
  esac
fi
mkdir -p $B
[ -f $B/receipt6.js ] || sudo cp -p $R $B/
sudo cp $S/receipt6.js $R
sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P153-DEPLOYED

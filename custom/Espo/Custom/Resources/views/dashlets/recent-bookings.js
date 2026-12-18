Espo.define('custom:views/dashlets/recent-bookings', 'views/dashlets/abstract/base', function (Dep) {

```
return Dep.extend({

    template: 'custom:dashlets/recent-bookings',

    setup: function () {
        Dep.prototype.setup.call(this);
    }

});
```

});

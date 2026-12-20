// Applied before any model is compiled: expose `id` and hide __v in every JSON response.
require('mongoose').set('toJSON', { virtuals: true, versionKey: false });

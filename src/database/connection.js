const mongoose = require('mongoose')

mongoose.connect(process.env.DATABASE)
    .then(() => { console.log('Database connection successful')})
    .catch((err) => { console.log('Database connection error: ', err)})
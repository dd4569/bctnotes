const express = require('express');
require('dotenv').config()
require("./src/database/connection")

const UserRoute = require('./src/routes/userRoutes')

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const port = process.env.PORT

app.use("/api",UserRoute)

app.listen(port, ()=>{
    console.log(`SERVER HAS STARTED ON PORT ${port}`)
})
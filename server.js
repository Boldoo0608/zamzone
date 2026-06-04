const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.json());
app.use(cors());

// MongoDB connect
mongoose.connect("mongodb://127.0.0.1:27017/mydb");

// User schema
const User = mongoose.model("User", {
    username: String,
    password: String
});

// REGISTER
app.post("/register", async (req, res) => {
    const hashed = await bcrypt.hash(req.body.password, 10);

    const user = new User({
        username: req.body.username,
        password: hashed
    });

    await user.save();
    res.send("Registered successfully");
});

// LOGIN
app.post("/login", async (req, res) => {
    const user = await User.findOne({ username: req.body.username });

    if (!user) return res.send("User not found");

    const ok = await bcrypt.compare(req.body.password, user.password);

    if (ok) {
        res.send("Login success");
    } else {
        res.send("Wrong password");
    }
});

app.listen(3000, () => {
    console.log("Server running http://localhost:3000");
});
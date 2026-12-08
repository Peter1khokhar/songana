const userModel = require ("../models/user.model");
const jwt = require ("jsonwebtoken");
const bcrypt = require ("bcryptjs")
const { getToken } = require("../utils/token")

// In production the frontend and API live on different sites, so the cookie
// must be cross-site. The token is also returned in the body for Bearer auth.
const isProd = process.env.NODE_ENV === "production"
const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
}


async function registerUser(req,res){
    const {username, email, password, role ='user'} = req.body;

    const isUserAllreadyExists = await userModel.findOne({
        $or:[
            {username},
            {email}
        ]  
    })

    if(isUserAllreadyExists){
        return res.status(401).json({
            message: "user is allready exists"
        })
    }

    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username,
        email,
        password:hash,
        role
    })

    const token = jwt.sign({
        id : user._id,
        role: user.role,
    },process.env.JWT_SECRET, { expiresIn: "7d" })

    res.cookie("token", token, cookieOptions)

    res.status(201).json({
        message: "user created successfulle",
        token,
        user:{
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
        }
    })
}

async function loginUser(req,res){
    const {username, email, password} = req.body;

    const user = await userModel.findOne({
        $or:[
            {username},
            {email}
        ]
    })

    if(!user){
        return res.status(401).json({
            message:"invalid cardentials"
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if(!isPasswordValid){
        return res.status(401).json({ message : "invalid cardentials"})
    }

    const token = jwt.sign({
        id: user._id,
        role: user.role
    },process.env.JWT_SECRET, { expiresIn: "7d" })

    res.cookie("token", token, cookieOptions)

    res.status(200).json({
        message: "logged in successfully",
        token,
        user:{
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }
    })

}

async function logoutUser(req,res){

    res.clearCookie("token", { ...cookieOptions, maxAge: undefined })

    res.status(200).json({message: "user logged out successfully"})
}

async function getCurrentUser(req, res) {

    const token = getToken(req);

    if (!token) {
        return res.status(401).json({
            message: "user is not logged in"
        });
    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await userModel.findById(decoded.id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                message: "user not found"
            });
        }

        return res.status(200).json({
            message: "current user fetched successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {

        console.log(error);

        return res.status(401).json({
            message: "invalid or expired token"
        });
    }
}

module.exports = {registerUser, loginUser, logoutUser, getCurrentUser}
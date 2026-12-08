const jwt = require("jsonwebtoken")
const { getToken } = require("../utils/token")


async function authArtist( req, res, next){

    const token = getToken(req);

    if(!token){
        return res.status(401).json({message: "unaurthorized"})
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        if(decoded.role !== "artist"){
            return res.status(401).json({message: "you have not access to create album"})
        }
        req.user = decoded;
        next()

    }catch (err){
        console.log(err);

        return res.status(401).json({message: "unaurthorized nnn"})
    }
}

async function authUser(req,res,next){

   const token = getToken(req)

    if(!token){
        return res.status(401).json({
            message: "unaurthorized user"
        })
    }

    try{

        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        // listeners and artists can both browse the catalog
        if(decoded.role !== "user" && decoded.role !== "artist"){
           return res.status(403).json({
                 message:"you dont have access"
            })
        }
        req.user = decoded;

        next()

    }catch(err){
        console.log(err)
        return res.status(401).json({
            message: "unaurthorized user"
        })
    }
}


module.exports = {authArtist, authUser}
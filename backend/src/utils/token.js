// Read the JWT from the "Authorization: Bearer <token>" header or the "token" cookie
function getToken(req) {
    const header = req.headers.authorization || ""
    if (header.startsWith("Bearer ")) return header.slice(7).trim()
    return req.cookies?.token
}

module.exports = { getToken }

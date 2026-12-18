import {prisma} from "../config/db.js"
import {generateToken} from '../utils/generateToken.js'

const register = async(req, res) =>{
    const {name, email, password} = req.body;

    //check if user already exists
    const userExists = await prisma.user.findUnique({
        where: {email: email}
    })

    if(userExists){
        return res.status(400).json({error: "user already exists with this email"})
    }

    //Hash Password
    const salt = await bcript.genSalt(10)
    const hashPassword = await bcript.hash(password,salt)

    //Create User
    const user = await prisma.user.create({
        data:{
            name, email, password: hashPassword
        }
    });

    //Generate JWT Token
    const token = generateToken(user.id, res);

    res.status(201).json({
        status: "success",
        data: {
            user: { 
                id:user.id,
                name: name,
                email: email
            },
            token
        }
    })
};

const login = async(req, res) => {
    const {email, password} = req.body;

    //check if user email already exists in the table
    const userExists = await prisma.user.findUnique({
        where: {email: email}
    })
    if(!user){
        return res.status(401).json({error: "invalid email or password"})
    }
    //verify password
    const isPasswordValid = await bcript.compare(password, user.password)
    if(!isPasswordValid){
        return res.status(401).json({error: "invalid email or password"})
    }

    //Generate JWT Token
    const token = generateToken(user.id, res);


    res.status(201).json({
        status: "success",
        data: {
            user: { 
                id:user.id,
                email: email
            },
            token
        }
    })
};

const logout = async (req, res) =>{
    res.cookie("jwt", "", {
        httpOnly: true,
        expires: new Date(0)
    })
    res.status(200).json({
        status: "success",
        message: "Logged out successfully"
    });
};


export{register, login, logout}
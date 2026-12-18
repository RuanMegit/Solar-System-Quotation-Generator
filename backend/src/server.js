import express from "express";
import {config} from "dotenv"
import { connectDB, disconnectDB } from "./config/db.js";

//Import routes
import pdfRoutes from "./routes/pdfRoutse.js";
import authRoutes from "./routes/authRoutes.js";

config();
connectDB();


const app = express()

//Body parsing middlware
app.use(express.json());
app.use(express.urlencoded({extended: true}));

//API Routes
app.use("/pdfs", pdfRoutes) //Make req to http://localhost:5001/pdfs/hello
app.use("/auth", authRoutes)

const PORT = 5001;
const server = app.listen(PORT, () =>{
    console.log(`Server running on port ${PORT}`)
});



// HTTP: GET, POST, PUT, DELETE
// http://localhost:5001/hello

//AUTH - signup, signin
//USER - Progile
//PDF - getting all PDFs


//Handle unhanled promise rejections(eg., databade connection errors)
process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection:", err);
    server.close(async () => {
        await disconnectDB();
        process.exit(1);
    })
});

//Handle uncuaght exceptions
process.on("uncaughtException", async (err) => {
    console.error("Uncaught Exception:", err);
    await disconnectDB();
    process.exit(1);
});

//Gracefull shutdown
process.on("SIGTERM", async () => {
    console.error("SIGTERM received, shutting down gracefully");
    server.close(async () => {
        await disconnectDB();
        process.exit(0);
    })
});
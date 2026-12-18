import {prisma} from "../config/db"

const addToPdf = async (req, res) => {
    const pdfItem = await prisma.pdfItem.create({
        data:{
            id,
            companyId,
            quoteReference,
            clientName,
            clientEmail,
            clientPhone, 
            pdfFilename,
            pdfData,
            createdAt
        }
    });

    res.status(201).json({status:"Succesess", data: {pdfItem}})
};

export {addToPdf};
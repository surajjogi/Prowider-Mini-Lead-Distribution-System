import dotenv from 'dotenv'
import mongoose from 'mongoose'
dotenv.config()
const MONGO_URL=process.env.MONGO_URL;
if(!MONGO_URL){
    throw new Error("please definr the mongo uri")

}
type connectionObject={
    isConnect?:number
}

const connection:connectionObject={}

async function dbConnect():Promise<void>{
  if(connection.isConnect){
    console.log("already connect")
    return 
  }
  try{
   const db= await mongoose.connect(MONGO_URL||' ')
connection.isConnect=db.connection.readyState
console.log("sucessfully conneced")

}
  catch(error){
    console.log("Database connection FAilied");
process.exit(1)
  }
}
dbConnect()

export default dbConnect;
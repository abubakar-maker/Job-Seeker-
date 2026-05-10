import mongoose from "mongoose";
const jobSchema = new mongoose.Schema({
    title:{type:String,required:true},
    company:{type:String,required:true},
    location:{type:String,required:true},
    description:{type:String,required:true},
    salary:{type:String,},
    requirement:{String,},
    postBy:{type:mongoose.Schema.Types.ObjectId,ref:'UserAuth',required:true},
    
},{timestamps:true})
export default mongoose.model('Job', jobSchema);